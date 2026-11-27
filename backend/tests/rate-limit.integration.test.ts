import { randomUUID } from "node:crypto";

import express, { type ErrorRequestHandler, type Request, type Response } from "express";
import request from "supertest";
import { afterAll, describe, expect, it } from "vitest";

import { disconnectRedis } from "../src/integrations/redis/client.js";
import { createRateLimiter } from "../src/middleware/rate-limit.js";
import { isAppError } from "../src/shared/errors/app-error.js";

const createRateLimitedApp = () => {
  const app = express();
  app.get(
    "/limited",
    createRateLimiter({
      bucket: `test-${randomUUID()}`,
      maxRequests: 2,
      windowSeconds: 60
    }),
    (_request: Request, response: Response): void => {
      response.status(200).json({ success: true });
    }
  );

  const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    if (isAppError(error)) {
      response.status(error.statusCode).json({
        success: false,
        error: { code: error.code, message: error.message }
      });
      return;
    }

    response.status(500).json({ success: false });
  };

  app.use(errorHandler);
  return app;
};

describe("Redis-backed API rate limiting", () => {
  it("allows requests within the window and rejects the next one with rate-limit headers", async () => {
    const app = createRateLimitedApp();

    const first = await request(app).get("/limited").expect(200);
    const second = await request(app).get("/limited").expect(200);
    const limited = await request(app).get("/limited").expect(429);

    expect(first.headers["ratelimit-limit"]).toBe("2");
    expect(second.headers["ratelimit-remaining"]).toBe("0");
    expect(limited.headers["retry-after"]).toBeDefined();
    expect(limited.body.error.code).toBe("RATE_LIMITED");
  });
});

afterAll(async () => disconnectRedis());
