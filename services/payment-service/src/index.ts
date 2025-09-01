import express from 'express';
import { config } from '@shared/config';
import { mongodb } from '@shared/database/mongodb';
import { logger } from '@shared/utils/logger';
import { rabbitmqService } from '@shared/messaging/rabbitmq';
import { kafkaService } from '@shared/messaging/kafka';
import { PaymentController } from './controllers/PaymentController';
import { PaymentProcessor } from './processors/PaymentProcessor';
import { GRPCServer } from './grpc/server';

async function startService() {
  try {
    // Connect to database
    await mongodb.connect();
    
    // Connect to message brokers
    await rabbitmqService.connect();
    await kafkaService.connectProducer();
    await kafkaService.connectConsumer('payment-service-group');

    // Setup event streaming
    await kafkaService.subscribe('payment.events', async (payload) => {
      logger.info('Received payment event:', payload);
      // Process payment events
    });

    // Initialize payment processor
    const paymentProcessor = new PaymentProcessor();
    await paymentProcessor.initialize();

    const app = express();
    app.use(express.json());

    // REST endpoints
    const paymentController = new PaymentController();
    app.use('/payments', paymentController.getRouter());

    // Health check
    app.get('/health', (req, res) => {
      res.json({ status: 'healthy', service: 'payment-service' });
    });

    // Start HTTP server
    app.listen(config.service.port, () => {
      logger.info(`Payment Service running on port ${config.service.port}`);
    });

    // Start gRPC server
    const grpcServer = new GRPCServer();
    await grpcServer.start();

  } catch (error) {
    logger.error('Failed to start Payment Service:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startService();
}