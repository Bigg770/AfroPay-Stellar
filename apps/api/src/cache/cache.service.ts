import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';

type CacheStore = {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode?: string, seconds?: number): Promise<unknown>;
  del(...keys: string[]): Promise<unknown>;
  keys(pattern: string): Promise<string[]>;
};

class InMemoryCacheStore implements CacheStore {
  private readonly values = new Map<string, { value: string; expiresAt: number | null }>();

  async get(key: string): Promise<string | null> {
    const entry = this.values.get(key);
    if (!entry) return null;
    if (entry.expiresAt !== null && Date.now() >= entry.expiresAt) {
      this.values.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, _mode?: string, seconds?: number) {
    this.values.set(key, {
      value,
      expiresAt: seconds ? Date.now() + seconds * 1000 : null,
    });
    return 'OK';
  }

  async del(...keys: string[]) {
    keys.forEach(key => this.values.delete(key));
    return keys.length;
  }

  async keys(pattern: string) {
    const prefix = pattern.endsWith('*') ? pattern.slice(0, -1) : pattern;
    return [...this.values.keys()].filter(key => key.startsWith(prefix));
  }
}

@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);
  private readonly store: CacheStore;

  constructor() {
    const redisUrl = process.env.REDIS_URL;
    this.store = process.env.NODE_ENV === 'test' || !redisUrl
      ? new InMemoryCacheStore()
      : new Redis(redisUrl);
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.store.get(key);
      return value === null ? null : JSON.parse(value) as T;
    } catch (error) {
      this.logger.warn(`Cache read failed for ${key}; using the database`);
      return null;
    }
  }

  async set<T>(key: string, value: T, ttlSeconds = 300): Promise<void> {
    try {
      await this.store.set(key, JSON.stringify(value), 'EX', ttlSeconds);
    } catch {
      this.logger.warn(`Cache write failed for ${key}`);
    }
  }

  async invalidate(key: string): Promise<void> {
    try {
      await this.store.del(key);
    } catch {
      this.logger.warn(`Cache invalidation failed for ${key}`);
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.store.keys(pattern);
      if (keys.length > 0) await this.store.del(...keys);
    } catch {
      this.logger.warn(`Cache invalidation failed for ${pattern}`);
    }
  }
}
