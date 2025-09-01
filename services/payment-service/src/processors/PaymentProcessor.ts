import Stripe from 'stripe';
import { Transaction } from '@shared/database/models/Transaction';
import { Wallet } from '@shared/database/models/Wallet';
import { logger } from '@shared/utils/logger';
import { rabbitmqService } from '@shared/messaging/rabbitmq';
import { kafkaService } from '@shared/messaging/kafka';

export class PaymentProcessor {
  private stripe: Stripe;

  constructor() {
    this.stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '', {
      apiVersion: '2023-10-16',
    });
  }

  public async initialize(): Promise<void> {
    // Setup payment event consumers
    await rabbitmqService.consume('payment.processing', this.processPayment.bind(this));
    logger.info('Payment processor initialized');
  }

  public async processPayment(paymentData: any): Promise<void> {
    try {
      const { transactionId, amount, currency, paymentMethodId, userId } = paymentData;

      logger.info(`Processing payment: ${transactionId}`);

      // Update transaction status
      await Transaction.findOneAndUpdate(
        { transactionId },
        { status: 'processing' }
      );

      // Process with Stripe
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency: currency.toLowerCase(),
        payment_method: paymentMethodId,
        confirmation_method: 'automatic',
        confirm: true,
        return_url: 'https://your-app.com/return',
      });

      if (paymentIntent.status === 'succeeded') {
        // Update transaction as completed
        const transaction = await Transaction.findOneAndUpdate(
          { transactionId },
          { 
            status: 'completed',
            completedAt: new Date(),
            'metadata.processingTime': Date.now() - new Date(paymentData.createdAt).getTime(),
          },
          { new: true }
        );

        // Publish success event
        await kafkaService.publishEvent('payment.completed', {
          transactionId,
          userId,
          amount,
          currency,
          timestamp: new Date().toISOString(),
        });

        // Send notification
        await rabbitmqService.publish('notification.exchange', 'payment.success', {
          userId,
          type: 'payment_success',
          data: {
            transactionId,
            amount,
            currency,
          },
        });

        logger.info(`Payment completed successfully: ${transactionId}`);
      } else {
        // Handle failed payment
        await Transaction.findOneAndUpdate(
          { transactionId },
          { 
            status: 'failed',
            'metadata.failureReason': paymentIntent.last_payment_error?.message || 'Unknown error',
          }
        );

        await kafkaService.publishEvent('payment.failed', {
          transactionId,
          userId,
          reason: paymentIntent.last_payment_error?.message || 'Unknown error',
          timestamp: new Date().toISOString(),
        });

        logger.warn(`Payment failed: ${transactionId}`);
      }

    } catch (error) {
      logger.error('Payment processing error:', error);
      
      // Update transaction as failed
      await Transaction.findOneAndUpdate(
        { transactionId: paymentData.transactionId },
        { 
          status: 'failed',
          'metadata.failureReason': error.message,
        }
      );

      throw error;
    }
  }

  public async processRefund(transactionId: string, amount?: number): Promise<void> {
    try {
      const transaction = await Transaction.findOne({ transactionId });
      if (!transaction) {
        throw new Error('Transaction not found');
      }

      const refundAmount = amount || transaction.amount;

      // Process refund with Stripe
      const refund = await this.stripe.refunds.create({
        payment_intent: transaction.metadata.paymentMethodId as string,
        amount: Math.round(refundAmount * 100),
      });

      if (refund.status === 'succeeded') {
        // Create refund transaction
        const refundTransaction = new Transaction({
          transactionId: `ref_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          userId: transaction.userId,
          type: 'refund',
          amount: refundAmount,
          currency: transaction.currency,
          fee: 0,
          description: `Refund for ${transactionId}`,
          metadata: {
            originalTransactionId: transactionId,
          },
          status: 'completed',
          completedAt: new Date(),
        });

        await refundTransaction.save();

        logger.info(`Refund processed: ${refundTransaction.transactionId}`);
      }

    } catch (error) {
      logger.error('Refund processing error:', error);
      throw error;
    }
  }
}