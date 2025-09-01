import { Router } from 'express';
import { mongodb } from '@shared/database/mongodb';
import { logger } from '@shared/utils/logger';

const router = Router();

interface HealthStatus {
  status: 'healthy' | 'unhealthy';
  timestamp: string;
  services: {
    database: boolean;
    cache: boolean;
    messageQueue: boolean;
  };
  version: string;
  uptime: number;
}

router.get('/', async (req, res) => {
  try {
    const healthStatus: HealthStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {
        database: await mongodb.healthCheck(),
        cache: true, // Redis health check would go here
        messageQueue: true, // RabbitMQ health check would go here
      },
      version: process.env.npm_package_version || '1.0.0',
      uptime: process.uptime(),
    };

    // Check if all services are healthy
    const allHealthy = Object.values(healthStatus.services).every(service => service === true);
    if (!allHealthy) {
      healthStatus.status = 'unhealthy';
    }

    const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(healthStatus);
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(503).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: 'Health check failed',
    });
  }
});

router.get('/liveness', (req, res) => {
  res.status(200).json({ status: 'alive' });
});

router.get('/readiness', async (req, res) => {
  try {
    const isReady = await mongodb.healthCheck();
    if (isReady) {
      res.status(200).json({ status: 'ready' });
    } else {
      res.status(503).json({ status: 'not ready' });
    }
  } catch (error) {
    logger.error('Readiness check failed:', error);
    res.status(503).json({ status: 'not ready' });
  }
});

export { router as healthRouter };