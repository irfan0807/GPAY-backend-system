import { Resolver, Query, Mutation, Arg, Ctx, UseMiddleware } from 'type-graphql';
import { Wallet } from '@shared/database/models/Wallet';
import { AuthMiddleware } from '../middleware/AuthMiddleware';
import { logger } from '@shared/utils/logger';

@Resolver()
export class WalletResolver {
  @Query(() => Wallet, { nullable: true })
  @UseMiddleware(AuthMiddleware)
  async getWallet(@Ctx() context: any): Promise<Wallet | null> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const wallet = await Wallet.findOne({ userId });
      return wallet;
    } catch (error) {
      logger.error('Error fetching wallet:', error);
      throw new Error('Failed to fetch wallet');
    }
  }

  @Mutation(() => Wallet)
  @UseMiddleware(AuthMiddleware)
  async createWallet(@Arg('currency') currency: string, @Ctx() context: any): Promise<Wallet> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      // Check if wallet already exists
      const existingWallet = await Wallet.findOne({ userId });
      if (existingWallet) {
        throw new Error('Wallet already exists for this user');
      }

      const wallet = new Wallet({
        userId,
        currency,
        balance: 0,
      });

      await wallet.save();
      
      logger.info(`Wallet created for user: ${userId}`);
      return wallet;
    } catch (error) {
      logger.error('Error creating wallet:', error);
      throw new Error('Failed to create wallet');
    }
  }

  @Mutation(() => Wallet)
  @UseMiddleware(AuthMiddleware)
  async addFunds(
    @Arg('amount') amount: number,
    @Arg('paymentMethodId') paymentMethodId: string,
    @Ctx() context: any
  ): Promise<Wallet> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const wallet = await Wallet.findOne({ userId });
      if (!wallet) {
        throw new Error('Wallet not found');
      }

      // This would typically integrate with payment service
      wallet.balance += amount;
      await wallet.save();
      
      logger.info(`Funds added to wallet: ${userId}, amount: ${amount}`);
      return wallet;
    } catch (error) {
      logger.error('Error adding funds:', error);
      throw new Error('Failed to add funds');
    }
  }
}