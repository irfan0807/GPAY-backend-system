import { MiddlewareFn } from 'type-graphql';
import { AuthRequest } from '@shared/middleware/auth';
import { logger } from '@shared/utils/logger';

export const AuthMiddleware: MiddlewareFn<{ req: AuthRequest }> = async ({ context }, next) => {
  try {
    const authHeader = context.req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error('Authorization header missing or invalid');
    }

    // Token validation would be done here
    // For now, we'll simulate a validated user
    context.req.user = {
      id: 'user123',
      email: 'user@example.com',
      role: 'user',
    };

    return next();
  } catch (error) {
    logger.error('Authentication middleware error:', error);
    throw error;
  }
};