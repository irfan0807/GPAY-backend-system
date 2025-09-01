import * as grpc from '@grpc/grpc-js';
import { User } from '@shared/database/models/User';
import { logger } from '@shared/utils/logger';

export class UserServiceImpl {
  async GetUser(call: any, callback: grpc.sendUnaryData<any>) {
    try {
      const { user_id } = call.request;
      
      const user = await User.findById(user_id);
      
      if (!user) {
        return callback({
          code: grpc.status.NOT_FOUND,
          message: 'User not found',
        });
      }

      const response = {
        id: user._id.toString(),
        email: user.email,
        phone: user.phone,
        first_name: user.firstName,
        last_name: user.lastName,
        is_verified: user.isVerified,
        is_active: user.isActive,
        created_at: user.createdAt.toISOString(),
        updated_at: user.updatedAt.toISOString(),
      };

      callback(null, response);
    } catch (error) {
      logger.error('gRPC GetUser error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Internal server error',
      });
    }
  }

  async CreateUser(call: any, callback: grpc.sendUnaryData<any>) {
    try {
      const { email, phone, first_name, last_name, password } = call.request;
      
      const user = new User({
        email,
        phone,
        firstName: first_name,
        lastName: last_name,
        password,
      });

      await user.save();

      const response = {
        id: user._id.toString(),
        email: user.email,
        phone: user.phone,
        first_name: user.firstName,
        last_name: user.lastName,
        is_verified: user.isVerified,
        is_active: user.isActive,
        created_at: user.createdAt.toISOString(),
        updated_at: user.updatedAt.toISOString(),
      };

      logger.info(`User created via gRPC: ${user.email}`);
      callback(null, response);
    } catch (error) {
      logger.error('gRPC CreateUser error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Failed to create user',
      });
    }
  }

  async ValidateUser(call: any, callback: grpc.sendUnaryData<any>) {
    try {
      const { user_id } = call.request;
      
      const user = await User.findById(user_id);
      
      const response = {
        valid: !!user && user.isActive && user.isVerified,
        message: user ? 'User is valid' : 'User not found or invalid',
      };

      callback(null, response);
    } catch (error) {
      logger.error('gRPC ValidateUser error:', error);
      callback({
        code: grpc.status.INTERNAL,
        message: 'Validation failed',
      });
    }
  }
}