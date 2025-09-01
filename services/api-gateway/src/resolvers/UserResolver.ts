import { Resolver, Query, Mutation, Arg, Ctx, UseMiddleware } from 'type-graphql';
import { User } from '@shared/database/models/User';
import { AuthMiddleware } from '../middleware/AuthMiddleware';
import { logger } from '@shared/utils/logger';

@Resolver()
export class UserResolver {
  @Query(() => String)
  hello(): string {
    return 'Hello from User Resolver!';
  }

  @Query(() => User, { nullable: true })
  @UseMiddleware(AuthMiddleware)
  async getUser(@Arg('id') id: string, @Ctx() context: any): Promise<User | null> {
    try {
      const user = await User.findById(id);
      return user;
    } catch (error) {
      logger.error('Error fetching user:', error);
      throw new Error('Failed to fetch user');
    }
  }

  @Query(() => User, { nullable: true })
  @UseMiddleware(AuthMiddleware)
  async getCurrentUser(@Ctx() context: any): Promise<User | null> {
    try {
      const userId = context.req.user?.id;
      if (!userId) {
        throw new Error('User not authenticated');
      }

      const user = await User.findById(userId);
      return user;
    } catch (error) {
      logger.error('Error fetching current user:', error);
      throw new Error('Failed to fetch current user');
    }
  }

  @Mutation(() => User)
  @UseMiddleware(AuthMiddleware)
  async updateUser(
    @Arg('id') id: string,
    @Arg('firstName', { nullable: true }) firstName?: string,
    @Arg('lastName', { nullable: true }) lastName?: string,
    @Ctx() context: any
  ): Promise<User> {
    try {
      const updateData: any = {};
      if (firstName) updateData.firstName = firstName;
      if (lastName) updateData.lastName = lastName;

      const user = await User.findByIdAndUpdate(id, updateData, { new: true });
      if (!user) {
        throw new Error('User not found');
      }

      return user;
    } catch (error) {
      logger.error('Error updating user:', error);
      throw new Error('Failed to update user');
    }
  }
}