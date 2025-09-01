import { Kafka, Producer, Consumer, EachMessagePayload } from 'kafkajs';
import { config } from '../config';
import { logger } from '../utils/logger';

export class KafkaService {
  private kafka: Kafka;
  private producer: Producer | null = null;
  private consumer: Consumer | null = null;
  private static instance: KafkaService;

  private constructor() {
    this.kafka = new Kafka({
      clientId: config.messageBroker.kafka.clientId,
      brokers: config.messageBroker.kafka.brokers,
      retry: {
        initialRetryTime: 100,
        retries: 8,
      },
    });
  }

  public static getInstance(): KafkaService {
    if (!KafkaService.instance) {
      KafkaService.instance = new KafkaService();
    }
    return KafkaService.instance;
  }

  public async connectProducer(): Promise<void> {
    try {
      this.producer = this.kafka.producer({
        maxInFlightRequests: 1,
        idempotent: true,
        transactionTimeout: 30000,
      });
      
      await this.producer.connect();
      logger.info('Kafka producer connected successfully');
    } catch (error) {
      logger.error('Kafka producer connection failed:', error);
      throw error;
    }
  }

  public async connectConsumer(groupId?: string): Promise<void> {
    try {
      this.consumer = this.kafka.consumer({
        groupId: groupId || config.messageBroker.kafka.groupId,
        sessionTimeout: 30000,
        heartbeatInterval: 3000,
      });
      
      await this.consumer.connect();
      logger.info('Kafka consumer connected successfully');
    } catch (error) {
      logger.error('Kafka consumer connection failed:', error);
      throw error;
    }
  }

  public async publishEvent(topic: string, message: any, key?: string): Promise<void> {
    if (!this.producer) {
      throw new Error('Kafka producer not connected');
    }

    try {
      await this.producer.send({
        topic,
        messages: [
          {
            key: key || null,
            value: JSON.stringify(message),
            timestamp: Date.now().toString(),
          },
        ],
      });

      logger.info(`Event published to topic: ${topic}`);
    } catch (error) {
      logger.error('Failed to publish event:', error);
      throw error;
    }
  }

  public async subscribe(topic: string, callback: (payload: EachMessagePayload) => Promise<void>): Promise<void> {
    if (!this.consumer) {
      throw new Error('Kafka consumer not connected');
    }

    try {
      await this.consumer.subscribe({ topic, fromBeginning: false });
      
      await this.consumer.run({
        eachMessage: async (payload) => {
          try {
            await callback(payload);
          } catch (error) {
            logger.error('Error processing Kafka message:', error);
            throw error;
          }
        },
      });

      logger.info(`Subscribed to topic: ${topic}`);
    } catch (error) {
      logger.error('Failed to subscribe to topic:', error);
      throw error;
    }
  }

  public async disconnect(): Promise<void> {
    try {
      if (this.producer) {
        await this.producer.disconnect();
      }
      if (this.consumer) {
        await this.consumer.disconnect();
      }
      logger.info('Kafka disconnected successfully');
    } catch (error) {
      logger.error('Kafka disconnection failed:', error);
      throw error;
    }
  }
}

export const kafkaService = KafkaService.getInstance();