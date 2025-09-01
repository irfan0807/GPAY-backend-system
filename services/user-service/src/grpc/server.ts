import * as grpc from '@grpc/grpc-js';
import * as protoLoader from '@grpc/proto-loader';
import path from 'path';
import { config } from '@shared/config';
import { logger } from '@shared/utils/logger';
import { UserServiceImpl } from './UserServiceImpl';

export class GRPCServer {
  private server: grpc.Server;

  constructor() {
    this.server = new grpc.Server();
  }

  public async start(): Promise<void> {
    try {
      const PROTO_PATH = path.join(__dirname, '../../../shared/grpc/user.proto');
      
      const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
        keepCase: true,
        longs: String,
        enums: String,
        defaults: true,
        oneofs: true,
      });

      const userProto = grpc.loadPackageDefinition(packageDefinition).user as any;
      
      this.server.addService(userProto.UserService.service, new UserServiceImpl());
      
      const address = `0.0.0.0:${config.service.grpcPort}`;
      
      this.server.bindAsync(address, grpc.ServerCredentials.createInsecure(), (error, port) => {
        if (error) {
          logger.error('gRPC server bind failed:', error);
          return;
        }
        
        this.server.start();
        logger.info(`User Service gRPC server running on ${address}`);
      });

    } catch (error) {
      logger.error('Failed to start gRPC server:', error);
      throw error;
    }
  }

  public async stop(): Promise<void> {
    return new Promise((resolve) => {
      this.server.tryShutdown((error) => {
        if (error) {
          logger.error('gRPC server shutdown error:', error);
        } else {
          logger.info('gRPC server stopped');
        }
        resolve();
      });
    });
  }
}