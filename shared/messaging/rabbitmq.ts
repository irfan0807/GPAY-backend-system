import amqp, { Connection, Channel } from 'amqplib';
import { config } from '../config';
import { logger } from '../utils/logger';

export class RabbitMQService {
  private connection: Connection | null = null;
  private channel: Channel | null = null;
  private static instance: RabbitMQService;

  private constructor() {}

  public static getInstance(): RabbitMQService {
    if (!RabbitMQService.instance) {
      RabbitMQService.instance = new RabbitMQService();
    }
    return RabbitMQService.instance;
  }

  public async connect(): Promise<void> {
    try {
      this.connection = await amqp.connect(config.messageBroker.rabbitmq.url);
      this.channel = await this.connection.createChannel();

      // Setup exchanges
      for (const exchange of config.messageBroker.rabbitmq.exchanges) {
        await this.channel.assertExchange(exchange, 'topic', { durable: true });
      }

      // Setup queues
      for (const queue of config.messageBroker.rabbitmq.queues) {
        await this.channel.assertQueue(queue, { durable: true });
      }

      logger.info('RabbitMQ connected successfully');
    } catch (error) {
      logger.error('RabbitMQ connection failed:', error);
      throw error;
    }
  }

  public async publish(exchange: string, routingKey: string, message: any): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ not connected');
    }

    try {
      const messageBuffer = Buffer.from(JSON.stringify(message));
      this.channel.publish(exchange, routingKey, messageBuffer, { persistent: true });
      logger.info(`Message published to ${exchange} with routing key ${routingKey}`);
    } catch (error) {
      logger.error('Failed to publish message:', error);
      throw error;
    }
  }

  public async consume(queue: string, callback: (message: any) => Promise<void>): Promise<void> {
    if (!this.channel) {
      throw new Error('RabbitMQ not connected');
    }

    try {
      await this.channel.consume(queue, async (msg) => {
        if (msg) {
          try {
            const content = JSON.parse(msg.content.toString());
            await callback(content);
            this.channel!.ack(msg);
          } catch (error) {
            logger.error('Error processing message:', error);
            this.channel!.nack(msg, false, false);
          }
        }
      });

      logger.info(`Started consuming messages from queue: ${queue}`);
    } catch (error) {
      logger.error('Failed to consume messages:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.channel) {
        await this.channel.close();
      }
      if (this.connection) {
        await this.connection.close();
      }
      logger.info('RabbitMQ disconnected successfully');
    } catch (error) {
      logger.error('RabbitMQ disconnection failed:', error);
      throw error;
    }
  }
}

export const rabbitmqService = RabbitMQService.getInstance();