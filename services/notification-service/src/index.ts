import express from 'express';
import { Server as SocketServer } from 'socket.io';
import { createServer } from 'http';
import { config } from '@shared/config';
import { mongodb } from '@shared/database/mongodb';
import { logger } from '@shared/utils/logger';
import { rabbitmqService } from '@shared/messaging/rabbitmq';
import { NotificationController } from './controllers/NotificationController';
import { WebSocketManager } from './websocket/WebSocketManager';
import { EmailService } from './services/EmailService';
import { PushNotificationService } from './services/PushNotificationService';

async function startService() {
  try {
    // Connect to database
    await mongodb.connect();
    
    // Connect to message broker
    await rabbitmqService.connect();

    const app = express();
    const server = createServer(app);
    
    // Initialize WebSocket
    const io = new SocketServer(server, {
      cors: {
        origin: config.service.corsOrigins,
        methods: ['GET', 'POST'],
      },
    });

    const wsManager = new WebSocketManager(io);
    const emailService = new EmailService();
    const pushService = new PushNotificationService();

    app.use(express.json());

    // REST endpoints
    const notificationController = new NotificationController(wsManager, emailService, pushService);
    app.use('/notifications', notificationController.getRouter());

    // Setup message consumers
    await rabbitmqService.consume('notification.queue', async (message) => {
      logger.info('Received notification event:', message);
      
      const { userId, type, data } = message;
      
      // Send real-time notification
      wsManager.sendToUser(userId, { type, data, timestamp: new Date() });
      
      // Send email notification if applicable
      if (type === 'payment_success' || type === 'payment_failed') {
        await emailService.sendPaymentNotification(userId, type, data);
      }
      
      // Send push notification
      await pushService.sendPushNotification(userId, {
        title: this.getNotificationTitle(type),
        body: this.getNotificationBody(type, data),
        data,
      });
    });

    // Health check
    app.get('/health', (req, res) => {
      res.json({ status: 'healthy', service: 'notification-service' });
    });

    // Start server
    server.listen(config.service.port, () => {
      logger.info(`Notification Service running on port ${config.service.port}`);
    });

  } catch (error) {
    logger.error('Failed to start Notification Service:', error);
    process.exit(1);
  }
}

function getNotificationTitle(type: string): string {
  const titles: Record<string, string> = {
    payment_success: 'Payment Successful',
    payment_failed: 'Payment Failed',
    wallet_low_balance: 'Low Wallet Balance',
    security_alert: 'Security Alert',
  };
  
  return titles[type] || 'Notification';
}

function getNotificationBody(type: string, data: any): string {
  switch (type) {
    case 'payment_success':
      return `Your payment of $${data.amount} was successful.`;
    case 'payment_failed':
      return `Your payment of $${data.amount} failed. Please try again.`;
    case 'wallet_low_balance':
      return `Your wallet balance is low: $${data.balance}`;
    default:
      return 'You have a new notification.';
  }
}

if (require.main === module) {
  startService();
}