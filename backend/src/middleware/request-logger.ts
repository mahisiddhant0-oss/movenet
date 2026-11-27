import { randomUUID } from "node:crypto";

import type { NextFunction, Request, Response } from "express";

import { env } from "../config/env.js";

// Logs request metadata only. Bodies, authorization headers, cookies, and query values
// are excluded because they can contain credentials or operationally sensitive data.
export const requestLogger = (request: Request, response: Response, next: NextFunction): void => {
  const requestId = randomUUID();
  const startedAt = performance.now();
  response.setHeader("X-Request-Id", requestId);

  response.on("finish", () => {
    if (env.NODE_ENV === "test") return;
    console.info({
      event: "http_request",
      requestId,
      method: request.method,
      path: request.path,
      statusCode: response.statusCode,
      durationMs: Math.round(performance.now() - startedAt)
    });
  });

  next();
};
