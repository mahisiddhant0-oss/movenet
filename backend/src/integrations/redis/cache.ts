import { ensureRedisConnection, redisClient } from "./client.js";

type CacheMetrics = {
  errors: number;
  hits: number;
  invalidations: number;
  misses: number;
  writes: number;
};

const metrics: CacheMetrics = {
  hits: 0,
  misses: 0,
  writes: 0,
  invalidations: 0,
  errors: 0
};

const versionKey = (scope: string): string => `movenet:v1:cache-version:${scope}`;

const recordError = (): void => {
  metrics.errors += 1;
};

export const getCacheMetrics = (): CacheMetrics => ({ ...metrics });

export const getJsonCache = async <T>(key: string): Promise<T | null> => {
  try {
    await ensureRedisConnection();
    const value = await redisClient.get(key);
    if (value === null) {
      metrics.misses += 1;
      return null;
    }
    metrics.hits += 1;
    return JSON.parse(value) as T;
  } catch {
    recordError();
    return null;
  }
};

export const setJsonCache = async (
  key: string,
  value: unknown,
  ttlSeconds: number
): Promise<void> => {
  try {
    await ensureRedisConnection();
    await redisClient.set(key, JSON.stringify(value), { EX: ttlSeconds });
    metrics.writes += 1;
  } catch {
    recordError();
  }
};

export const getCacheVersion = async (scope: string): Promise<string> => {
  try {
    await ensureRedisConnection();
    return (await redisClient.get(versionKey(scope))) ?? "0";
  } catch {
    recordError();
    return "0";
  }
};

// Old versioned keys expire naturally. This avoids unsafe broad scans/deletes while
// making stale matching responses unreachable immediately after a write.
export const invalidateCacheScope = async (scope: string): Promise<void> => {
  try {
    await ensureRedisConnection();
    await redisClient.incr(versionKey(scope));
    metrics.invalidations += 1;
  } catch {
    recordError();
  }
};
