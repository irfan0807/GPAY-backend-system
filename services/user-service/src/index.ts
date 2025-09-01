import express from 'express';
import { config } from '@shared/config';
import { mongodb } from '@shared/database/mongodb';
import { logger } from '@shared/utils/logger';
import { rabbitmqService } from '@shared/messaging/rabbitmq';
import { UserController } from './controllers/UserController';
import { GRPCServer } from './grpc/server';

async function startService() {
  try {
    // Connect to database
    await mongodb.connect();
    
    // Connect to message broker
    await rabbitmqService.connect();

    // Setup message consumers
    await rabbitmqService.consume('user.events', async (message) => {
      logger.info('Received user event:', message);
      // Process user events
    });

    const app = express();
    app.use(express.json());

    // REST endpoints
    const userController = new UserController();
    app.use('/users', userController.getRouter());

    // Health check
    app.get('/health', (req, res) => {
      res.json({ status: 'healthy', service: 'user-service' });
    });

    // Start HTTP server
    app.listen(config.service.port, () => {
      logger.info(`User Service running on port ${config.service.port}`);
    });

    // Start gRPC server
    const grpcServer = new GRPCServer();
    await grpcServer.start();

  } catch (error) {
    logger.error('Failed to start User Service:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startService();
}