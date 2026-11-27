import { randomUUID } from "node:crypto";

import { afterAll, describe, expect, it } from "vitest";

import {
  getCacheMetrics,
  getCacheVersion,
  getJsonCache,
  invalidateCacheScope,
  setJsonCache
} from "../src/integrations/redis/cache.js";
import { disconnectRedis, ensureRedisConnection, redisClient } from "../src/integrations/redis/client.js";

describe("Redis cache integration", () => {
  it("caches JSON values and invalidates a versioned scope without broad deletes", async () => {
    const id = randomUUID();
    const cacheKey = `movenet:test:cache:${id}`;
    const scope = `test:${id}`;
    const before = getCacheMetrics();

    expect(await getJsonCache<{ value: string }>(cacheKey)).toBeNull();
    await setJsonCache(cacheKey, { value: "cached" }, 60);
    expect(await getJsonCache<{ value: string }>(cacheKey)).toEqual({ value: "cached" });

    const versionBefore = await getCacheVersion(scope);
    await invalidateCacheScope(scope);
    const versionAfter = await getCacheVersion(scope);
    const after = getCacheMetrics();

    expect(Number(versionAfter)).toBe(Number(versionBefore) + 1);
    expect(after.misses).toBeGreaterThan(before.misses);
    expect(after.hits).toBeGreaterThan(before.hits);
    expect(after.writes).toBeGreaterThan(before.writes);
    expect(after.invalidations).toBeGreaterThan(before.invalidations);
  });

  it("fails safely when cached content cannot be decoded", async () => {
    const cacheKey = `movenet:test:invalid-json:${randomUUID()}`;
    const before = getCacheMetrics();

    await ensureRedisConnection();
    await redisClient.set(cacheKey, "not-json", { EX: 60 });

    await expect(getJsonCache(cacheKey)).resolves.toBeNull();
    expect(getCacheMetrics().errors).toBeGreaterThan(before.errors);
  });
});

afterAll(async () => disconnectRedis());
