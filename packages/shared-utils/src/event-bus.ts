import Redis from 'ioredis';
import { createLogger } from './logger';

const logger = createLogger('event-bus');

export interface Event<T = unknown> {
  type: string;
  payload: T;
  service: string;
  timestamp: string;
}

export class EventBus {
  private publisher: Redis | null;
  private subscriber: Redis | null;
  private enabled: boolean;

  constructor(redisUrl: string = process.env.REDIS_URL || 'redis://127.0.0.1:6379') {
    this.enabled = process.env.EVENT_BUS_ENABLED !== 'false';
    this.publisher = null;
    this.subscriber = null;

    if (!this.enabled) {
      logger.info('Event bus disabled for this runtime');
      return;
    }

    this.publisher = new Redis(redisUrl);
    this.subscriber = new Redis(redisUrl);

    this.publisher.on('error', (err) => logger.error({ err }, 'Redis Publisher Error'));
    this.subscriber.on('error', (err) => logger.error({ err }, 'Redis Subscriber Error'));
  }

  async publish<T>(type: string, payload: T, serviceName: string) {
    if (!this.enabled || !this.publisher) {
      logger.info({ type, serviceName }, 'Skipped event publish because event bus is disabled');
      return;
    }

    const event: Event<T> = {
      type,
      payload,
      service: serviceName,
      timestamp: new Date().toISOString(),
    };

    try {
      await this.publisher.publish(type, JSON.stringify(event));
      logger.info({ type, serviceName }, 'Event published');
    } catch (err) {
      logger.error({ err, type, serviceName }, 'Failed to publish event');
      throw err;
    }
  }

  async subscribe<T>(type: string, handler: (event: Event<T>) => void) {
    if (!this.enabled || !this.subscriber) {
      logger.info({ type }, 'Skipped event subscription because event bus is disabled');
      return;
    }

    await this.subscriber.subscribe(type);
    
    this.subscriber.on('message', (channel, message) => {
      if (channel === type) {
        try {
          const event: Event<T> = JSON.parse(message);
          handler(event);
        } catch (err) {
          logger.error({ err, type }, 'Failed to process event message');
        }
      }
    });

    logger.info({ type }, 'Subscribed to event');
  }

  async disconnect() {
    if (this.publisher) {
      await this.publisher.quit();
    }

    if (this.subscriber) {
      await this.subscriber.quit();
    }
  }
}
