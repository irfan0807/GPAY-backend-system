import { Server as SocketServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '@shared/config';
import { logger } from '@shared/utils/logger';

export class WebSocketManager {
  private io: SocketServer;
  private userSockets: Map<string, string> = new Map();

  constructor(io: SocketServer) {
    this.io = io;
    this.setupMiddleware();
    this.setupEventHandlers();
  }

  private setupMiddleware() {
    this.io.use((socket, next) => {
      try {
        const token = socket.handshake.auth.token;
        if (!token) {
          return next(new Error('Authentication token required'));
        }

        const decoded = jwt.verify(token, config.security.jwt.secret) as any;
        socket.data.user = decoded;
        next();
      } catch (error) {
        logger.error('WebSocket authentication error:', error);
        next(new Error('Authentication failed'));
      }
    });
  }

  private setupEventHandlers() {
    this.io.on('connection', (socket: Socket) => {
      const userId = socket.data.user?.id;
      if (userId) {
        this.userSockets.set(userId, socket.id);
        socket.join(`user_${userId}`);
        logger.info(`User connected: ${userId}`);
      }

      socket.on('disconnect', () => {
        if (userId) {
          this.userSockets.delete(userId);
          logger.info(`User disconnected: ${userId}`);
        }
      });

      socket.on('subscribe_notifications', () => {
        if (userId) {
          socket.join(`notifications_${userId}`);
          logger.info(`User subscribed to notifications: ${userId}`);
        }
      });
    });
  }

  public sendToUser(userId: string, message: any): void {
    try {
      this.io.to(`user_${userId}`).emit('notification', message);
      logger.info(`Notification sent to user: ${userId}`);
    } catch (error) {
      logger.error('Error sending notification to user:', error);
    }
  }

  public sendToAll(message: any): void {
    try {
      this.io.emit('broadcast', message);
      logger.info('Broadcast notification sent');
    } catch (error) {
      logger.error('Error sending broadcast notification:', error);
    }
  }

  public getUserSocketId(userId: string): string | undefined {
    return this.userSockets.get(userId);
  }

  public getConnectedUsers(): string[] {
    return Array.from(this.userSockets.keys());
  }
}