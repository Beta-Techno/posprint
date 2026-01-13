/**
 * Idempotency store - Redis-backed with in-memory fallback
 */

import Redis from 'ioredis';

class IdempotencyStore {
  constructor(config = {}) {
    this.ttl = config.ttl || 300; // 5 minutes default
    this.useRedis = config.redisUrl && config.redisUrl !== 'memory';

    if (this.useRedis) {
      this.redis = new Redis(config.redisUrl, {
        retryStrategy: (times) => {
          const delay = Math.min(times * 50, 2000);
          return delay;
        },
        maxRetriesPerRequest: 3
      });

      this.redis.on('error', (err) => {
        console.error('[Redis] Error:', err.message);
      });

      this.redis.on('connect', () => {
        console.log('[Redis] Connected');
      });

      console.log(`[Idempotency] Using Redis at ${config.redisUrl}`);
    } else {
      this.memory = new Map();
      console.log('[Idempotency] Using in-memory store (not suitable for multi-instance)');
    }
  }

  async get(key) {
    if (this.useRedis) {
      const data = await this.redis.get(key);
      return data ? JSON.parse(data) : null;
    } else {
      return this.memory.get(key) || null;
    }
  }

  async set(key, value) {
    if (this.useRedis) {
      await this.redis.setex(key, this.ttl, JSON.stringify(value));
    } else {
      this.memory.set(key, value);
      setTimeout(() => this.memory.delete(key), this.ttl * 1000);
    }
  }

  async has(key) {
    if (this.useRedis) {
      const exists = await this.redis.exists(key);
      return exists === 1;
    } else {
      return this.memory.has(key);
    }
  }

  async delete(key) {
    if (this.useRedis) {
      await this.redis.del(key);
    } else {
      this.memory.delete(key);
    }
  }

  async close() {
    if (this.useRedis) {
      await this.redis.quit();
    }
  }
}

export default IdempotencyStore;
