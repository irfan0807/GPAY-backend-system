import { Router } from 'express';
import { Transaction } from '@shared/database/models/Transaction';
import { logger } from '@shared/utils/logger';
import { authenticateToken } from '@shared/middleware/auth';
import { paymentRateLimiter } from '@shared/middleware/rateLimiter';
import { rabbitmqService } from '@shared/messaging/rabbitmq';

export class PaymentController {
  private router = Router();

  constructor() {
    this.initializeRoutes();
  }

  private initializeRoutes() {
    this.router.post('/process', authenticateToken, paymentRateLimiter, this.processPayment.bind(this));
    this.router.post('/:id/refund', authenticateToken, this.refundPayment.bind(this));
    this.router.get('/:id/status', authenticateToken, this.getPaymentStatus.bind(this));
  }

  public getRouter(): Router {
    return this.router;
  }

  private async processPayment(req: any, res: any) {
    try {
      const { amount, currency, description, paymentMethodId } = req.body;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ error: 'User not authenticated' });
      }

      const transaction = new Transaction({
        transactionId: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type: 'payment',
        amount,
        currency,
        fee: amount * 0.029,
        description,
        metadata: {
          paymentMethodId,
        },
      });

      await transaction.save();

      // Queue for processing
      await rabbitmqService.publish('payment.exchange', 'payment.process', {
        transactionId: transaction.transactionId,
        amount,
        currency,
        paymentMethodId,
        userId,
        createdAt: transaction.createdAt,
      });

      logger.info(`Payment queued for processing: ${transaction.transactionId}`);

      res.status(202).json({
        transaction: transaction.toJSON(),
        message: 'Payment queued for processing',
      });
    } catch (error) {
      logger.error('Payment processing error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async refundPayment(req: any, res: any) {
    try {
      const { id } = req.params;
      const { amount } = req.body;
      const userId = req.user?.id;

      const transaction = await Transaction.findOne({ transactionId: id, userId });
      if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      if (transaction.status !== 'completed') {
        return res.status(400).json({ error: 'Cannot refund non-completed transaction' });
      }

      // Queue refund for processing
      await rabbitmqService.publish('payment.exchange', 'payment.refund', {
        transactionId: id,
        amount: amount || transaction.amount,
        userId,
      });

      logger.info(`Refund queued: ${id}`);

      res.json({ message: 'Refund initiated' });
    } catch (error) {
      logger.error('Refund error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }

  private async getPaymentStatus(req: any, res: any) {
    try {
      const { id } = req.params;
      const userId = req.user?.id;

      const transaction = await Transaction.findOne({ transactionId: id, userId });
      if (!transaction) {
        return res.status(404).json({ error: 'Transaction not found' });
      }

      res.json({
        transactionId: transaction.transactionId,
        status: transaction.status,
        amount: transaction.amount,
        currency: transaction.currency,
        createdAt: transaction.createdAt,
        completedAt: transaction.completedAt,
      });
    } catch (error) {
      logger.error('Payment status error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  }
}