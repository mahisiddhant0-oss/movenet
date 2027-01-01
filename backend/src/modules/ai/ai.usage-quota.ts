import {
  ensureRedisConnection,
  redisClient
} from "../../integrations/redis/client.js";

export interface AiUsageQuota {
  consumeRequest(userId: string): Promise<void>;
}

export class RedisAiUsageQuota implements AiUsageQuota {
  constructor(
    private readonly dailyLimit = 100,
    private readonly windowSeconds = 86_400
  ) {}

  async consumeRequest(userId: string): Promise<void> {
    await ensureRedisConnection();

    const key = `movenet:v1:ai:quota:${userId}:${Math.floor(Date.now() / 86_400_000)}`;
    const count = await redisClient.incr(key);

    if (count === 1) {
      await redisClient.expire(key, this.windowSeconds);
    }

    if (count > this.dailyLimit) {
      throw new Error("Daily AI usage quota exceeded.");
    }
  }
}
