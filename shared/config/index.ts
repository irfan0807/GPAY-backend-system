import dotenv from 'dotenv';

dotenv.config();

export interface DatabaseConfig {
  uri: string;
  options: {
    maxPoolSize: number;
    minPoolSize: number;
    maxIdleTimeMS: number;
    serverSelectionTimeoutMS: number;
    heartbeatFrequencyMS: number;
  };
}

export interface RedisConfig {
  url: string;
  options: {
    maxRetriesPerRequest: number;
    retryDelayOnFailover: number;
    connectTimeout: number;
    lazyConnect: boolean;
  };
}

export interface MessageBrokerConfig {
  rabbitmq: {
    url: string;
    exchanges: string[];
    queues: string[];
  };
  kafka: {
    brokers: string[];
    clientId: string;
    groupId: string;
  };
}

export interface SecurityConfig {
  jwt: {
    secret: string;
    expiresIn: string;
    refreshExpiresIn: string;
  };
  oauth: {
    clientId: string;
    clientSecret: string;
    redirectUri: string;
  };
  encryption: {
    algorithm: string;
    secretKey: string;
  };
}

export interface ServiceConfig {
  port: number;
  grpcPort?: number;
  environment: string;
  logLevel: string;
  corsOrigins: string[];
  rateLimiting: {
    windowMs: number;
    max: number;
  };
}

class Config {
  public readonly database: DatabaseConfig;
  public readonly redis: RedisConfig;
  public readonly messageBroker: MessageBrokerConfig;
  public readonly security: SecurityConfig;
  public readonly service: ServiceConfig;

  constructor() {
    this.database = {
      uri: process.env.MONGODB_URI || 'mongodb://localhost:27017/payment_system',
      options: {
        maxPoolSize: parseInt(process.env.DB_MAX_POOL_SIZE || '100'),
        minPoolSize: parseInt(process.env.DB_MIN_POOL_SIZE || '5'),
        maxIdleTimeMS: parseInt(process.env.DB_MAX_IDLE_TIME_MS || '30000'),
        serverSelectionTimeoutMS: parseInt(process.env.DB_SERVER_SELECTION_TIMEOUT_MS || '5000'),
        heartbeatFrequencyMS: parseInt(process.env.DB_HEARTBEAT_FREQUENCY_MS || '10000'),
      },
    };

    this.redis = {
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      options: {
        maxRetriesPerRequest: parseInt(process.env.REDIS_MAX_RETRIES || '3'),
        retryDelayOnFailover: parseInt(process.env.REDIS_RETRY_DELAY || '100'),
        connectTimeout: parseInt(process.env.REDIS_CONNECT_TIMEOUT || '10000'),
        lazyConnect: true,
      },
    };

    this.messageBroker = {
      rabbitmq: {
        url: process.env.RABBITMQ_URL || 'amqp://localhost:5672',
        exchanges: ['payment.exchange', 'notification.exchange', 'analytics.exchange'],
        queues: ['payment.queue', 'notification.queue', 'analytics.queue'],
      },
      kafka: {
        brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
        clientId: process.env.KAFKA_CLIENT_ID || 'payment-system',
        groupId: process.env.KAFKA_GROUP_ID || 'payment-system-group',
      },
    };

    this.security = {
      jwt: {
        secret: process.env.JWT_SECRET || 'your-super-secret-jwt-key',
        expiresIn: process.env.JWT_EXPIRES_IN || '1h',
        refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
      },
      oauth: {
        clientId: process.env.OAUTH_CLIENT_ID || '',
        clientSecret: process.env.OAUTH_CLIENT_SECRET || '',
        redirectUri: process.env.OAUTH_REDIRECT_URI || 'http://localhost:3000/auth/callback',
      },
      encryption: {
        algorithm: 'aes-256-gcm',
        secretKey: process.env.ENCRYPTION_SECRET || 'your-32-character-encryption-key!',
      },
    };

    this.service = {
      port: parseInt(process.env.PORT || '3000'),
      grpcPort: parseInt(process.env.GRPC_PORT || '50051'),
      environment: process.env.NODE_ENV || 'development',
      logLevel: process.env.LOG_LEVEL || 'info',
      corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:3000').split(','),
      rateLimiting: {
        windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'), // 15 minutes
        max: parseInt(process.env.RATE_LIMIT_MAX || '100'),
      },
    };
  }

  public validateRequiredEnvVars(): void {
    const required = [
      'MONGODB_URI',
      'REDIS_URL',
      'RABBITMQ_URL',
      'JWT_SECRET',
    ];

    const missing = required.filter(envVar => !process.env[envVar]);
    
    if (missing.length > 0) {
      throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
    }
  }
}

export const config = new Config();