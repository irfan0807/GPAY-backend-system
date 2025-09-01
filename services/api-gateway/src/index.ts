import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import { ApolloServer } from 'apollo-server-express';
import { buildSchema } from 'type-graphql';
import { config } from '@shared/config';
import { logger } from '@shared/utils/logger';
import { mongodb } from '@shared/database/mongodb';
import { generalRateLimiter } from '@shared/middleware/rateLimiter';
import { UserResolver } from './resolvers/UserResolver';
import { PaymentResolver } from './resolvers/PaymentResolver';
import { WalletResolver } from './resolvers/WalletResolver';
import { healthRouter } from './routes/health';
import { authRouter } from './routes/auth';
import { paymentRouter } from './routes/payment';
import { walletRouter } from './routes/wallet';
import { errorHandler } from './middleware/errorHandler';

async function startServer() {
  try {
    // Connect to database
    await mongodb.connect();

    const app = express();

    // Security middleware
    app.use(helmet({
      contentSecurityPolicy: false,
    }));
    app.use(cors({
      origin: config.service.corsOrigins,
      credentials: true,
    }));
    app.use(compression());
    app.use(morgan('combined'));
    app.use(express.json({ limit: '10mb' }));
    app.use(express.urlencoded({ extended: true }));

    // Rate limiting
    app.use(generalRateLimiter);

    // REST API routes
    app.use('/health', healthRouter);
    app.use('/api/v1/auth', authRouter);
    app.use('/api/v1/payments', paymentRouter);
    app.use('/api/v1/wallets', walletRouter);

    // GraphQL setup
    const schema = await buildSchema({
      resolvers: [UserResolver, PaymentResolver, WalletResolver],
      validate: false,
    });

    const apolloServer = new ApolloServer({
      schema,
      context: ({ req }) => ({ req }),
      introspection: config.service.environment !== 'production',
      playground: config.service.environment !== 'production',
    });

    await apolloServer.start();
    apolloServer.applyMiddleware({ app, path: '/graphql' });

    // Error handling middleware
    app.use(errorHandler);

    // Start server
    app.listen(config.service.port, () => {
      logger.info(`API Gateway running on port ${config.service.port}`);
      logger.info(`GraphQL endpoint: http://localhost:${config.service.port}${apolloServer.graphqlPath}`);
    });

  } catch (error) {
    logger.error('Failed to start API Gateway:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}