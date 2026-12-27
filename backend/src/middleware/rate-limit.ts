import type { NextFunction, Request, Response } from "express";

import { env } from "../config/env.js";
import { ensureRedisConnection, redisClient } from "../integrations/redis/client.js";
import { AppError } from "../shared/errors/app-error.js";

type RateLimitOptions = {
  bucket: string;
  maxRequests: number;
  windowSeconds: number;
};

const incrementWithExpiryScript = `
  local current = redis.call("INCR", KEYS[1])
  if current == 1 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
  end
  return { current, redis.call("TTL", KEYS[1]) }
`;

const clientSubject = (request: Request): string =>
  request.auth?.user.id ?? request.ip ?? "unknown";

export const createRateLimiter = ({
  bucket,
  maxRequests,
  windowSeconds
}: RateLimitOptions) => {
  return async (request: Request, response: Response, next: NextFunction): Promise<void> => {
    const currentWindow = Math.floor(Date.now() / (windowSeconds * 1_000));
    const key = `movenet:v1:rate:${bucket}:${clientSubject(request)}:${request.method}:${request.path}:${currentWindow}`;

    try {
      await ensureRedisConnection();
      const result = (await redisClient.eval(incrementWithExpiryScript, {
        keys: [key],
        arguments: [String(windowSeconds)]
      })) as [number, number];
      const [count, rawTtl] = result;
      const ttl = Math.max(0, rawTtl);
      const remaining = Math.max(0, maxRequests - count);

      response.setHeader("RateLimit-Limit", String(maxRequests));
      response.setHeader("RateLimit-Remaining", String(remaining));
      response.setHeader("RateLimit-Reset", String(Math.ceil(Date.now() / 1_000) + ttl));

      if (count > maxRequests) {
        response.setHeader("Retry-After", String(Math.max(1, ttl)));
        next(
          new AppError({
            code: "RATE_LIMITED",
            message: "Too many requests. Please wait before trying again.",
            statusCode: 429
          })
        );
        return;
      }
    } catch (error) {
      // Redis is not allowed to turn a healthy marketplace API into an outage. The
      // rate limiter therefore fails open and reports the infrastructure issue server-side.
      console.error({
        event: "rate_limit_unavailable",
        path: request.originalUrl,
        error: error instanceof Error ? error.message : "Unknown Redis error"
      });
    }

    next();
  };
};

export const authRateLimiter = createRateLimiter({
  bucket: "auth",
  maxRequests: env.RATE_LIMIT_AUTH_MAX,
  windowSeconds: env.RATE_LIMIT_AUTH_WINDOW_SECONDS
});

export const apiRateLimiter = createRateLimiter({
  bucket: "api",
  maxRequests: env.RATE_LIMIT_API_MAX,
  windowSeconds: env.RATE_LIMIT_API_WINDOW_SECONDS
});

export const aiRateLimiter = createRateLimiter({
  bucket: "ai",
  maxRequests: env.AI_RATE_LIMIT_MAX,
  windowSeconds: env.AI_RATE_LIMIT_WINDOW_SECONDS
});
