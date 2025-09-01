import { Resolver, Query, Mutation, Arg, Ctx, UseMiddleware } from 'type-graphql';
import { Transaction } from '@shared/database/models/Transaction';
import { AuthMiddleware } from '../middleware/AuthMiddleware';
import { logger } from '@shared/utils/logger';

@Resolver()
export class PaymentResolver {
  @Query(() => [Transaction])
  @UseMiddleware(AuthMiddleware)
  async getTransactions(@Ctx() context: any): Promise<Transaction[]> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const transactions = await Transaction.find({ userId })
        .sort({ createdAt: -1 })
        .limit(50);

      return transactions;
    } catch (error) {
      logger.error('Error fetching transactions:', error);
      throw new Error('Failed to fetch transactions');
    }
  }

  @Query(() => Transaction, { nullable: true })
  @UseMiddleware(AuthMiddleware)
  async getTransaction(@Arg('id') id: string, @Ctx() context: any): Promise<Transaction | null> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const transaction = await Transaction.findOne({ _id: id, userId });
      return transaction;
    } catch (error) {
      logger.error('Error fetching transaction:', error);
      throw new Error('Failed to fetch transaction');
    }
  }

  @Mutation(() => Transaction)
  @UseMiddleware(AuthMiddleware)
  async initiatePayment(
    @Arg('amount') amount: number,
    @Arg('currency') currency: string,
    @Arg('description') description: string,
    @Arg('paymentMethodId') paymentMethodId: string,
    @Ctx() context: any
  ): Promise<Transaction> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      // This would typically call the payment service via gRPC
      const transaction = new Transaction({
        transactionId: `txn_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        type: 'payment',
        amount,
        currency,
        fee: amount * 0.029, // 2.9% fee
        description,
        metadata: {
          paymentMethodId,
        },
      });

      await transaction.save();
      
      logger.info(`Payment initiated: ${transaction.transactionId}`);
      return transaction;
    } catch (error) {
      logger.error('Error initiating payment:', error);
      throw new Error('Failed to initiate payment');
    }
  }
}