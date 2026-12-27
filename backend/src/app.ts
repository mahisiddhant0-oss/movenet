import express, {
  type ErrorRequestHandler,
  type Request,
  type Response
} from "express";
import cors from "cors";

import { env } from "./config/env.js";
import { checkPostgresConnection } from "./integrations/postgres/client.js";
import { checkRedisConnection } from "./integrations/redis/client.js";
import { getCacheMetrics } from "./integrations/redis/cache.js";
import { agencyRouter } from "./modules/agencies/agency.routes.js";
import { availabilityRouter } from "./modules/availability/availability.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { driverRouter } from "./modules/drivers/driver.routes.js";
import { loadRouter, marketplaceLoadRouter } from "./modules/loads/load.routes.js";
import { geospatialRouter } from "./modules/geospatial/geospatial.routes.js";
import { matchingRouter } from "./modules/matching/matching.routes.js";
import { marketplaceBidRouter } from "./modules/marketplace-bids/marketplace-bid.routes.js";
import { offerRouter } from "./modules/offers/offer.routes.js";
import { bookingRouter } from "./modules/bookings/booking.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { notificationRouter } from "./modules/notifications/notification.routes.js";
import { truckRouter } from "./modules/trucks/truck.routes.js";
import { aiRouter } from "./modules/ai/ai.routes.js";
import { isAppError } from "./shared/errors/app-error.js";
import { requestLogger } from "./middleware/request-logger.js";

export const createApp = () => {
  const app = express();

  app.disable("x-powered-by");
  app.use(
    cors({
      origin: (origin, callback) => {
        const isSameOriginRequest = origin === undefined;
        const isTrustedBrowserOrigin = origin === env.FRONTEND_ORIGIN;

        callback(null, isSameOriginRequest || isTrustedBrowserOrigin);
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH"],
      allowedHeaders: ["Authorization", "Content-Type", "Idempotency-Key"]
    })
  );
  app.use(requestLogger);
  app.use(express.json({ limit: "1mb" }));

  app.get(
    "/api/v1/health",
    (_request: Request, response: Response): void => {
      response.status(200).json({
        success: true,
        data: {
          service: "movenet-api",
          status: "ok",
          environment: env.NODE_ENV,
          timestamp: new Date().toISOString()
        }
      });
    }
  );

  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/agencies", agencyRouter);
  app.use("/api/v1/availability", availabilityRouter);
  app.use("/api/v1/drivers", driverRouter);
  app.use("/api/v1/loads", loadRouter);
  app.use("/api/v1/marketplace", marketplaceLoadRouter);
  app.use("/api/v1/marketplace-bids", marketplaceBidRouter);
  app.use("/api/v1/matching", matchingRouter);
  app.use("/api/v1/offers", offerRouter);
  app.use("/api/v1/bookings", bookingRouter);
  app.use("/api/v1/notifications", notificationRouter);
  app.use("/api/v1/admin", adminRouter);
  app.use("/api/v1/geospatial", geospatialRouter);
  app.use("/api/v1/trucks", truckRouter);
  app.use("/api/v1/ai", aiRouter);

  app.get(
    "/api/v1/health/dependencies",
    async (_request: Request, response: Response): Promise<void> => {
      const [postgresResult, redisResult] = await Promise.allSettled([
        checkPostgresConnection(),
        checkRedisConnection()
      ]);

      const postgres =
        postgresResult.status === "fulfilled"
          ? {
              status: "ok",
              databaseName: postgresResult.value.databaseName,
              postgisVersion: postgresResult.value.postgisVersion
            }
          : {
              status: "unavailable"
            };

      const redis =
        redisResult.status === "fulfilled"
          ? {
              status: "ok",
              response: redisResult.value
            }
          : {
              status: "unavailable"
            };

      const isHealthy =
        postgresResult.status === "fulfilled" &&
        redisResult.status === "fulfilled";

      response.status(isHealthy ? 200 : 503).json({
        success: isHealthy,
        data: {
          postgres,
          redis,
          timestamp: new Date().toISOString()
        }
      });
    }
  );

  app.get(
    "/api/v1/health/cache",
    (_request: Request, response: Response): void => {
      response.status(200).json({
        success: true,
        data: {
          metrics: getCacheMetrics(),
          note: "Process-local cache metrics reset when the API process restarts."
        }
      });
    }
  );

  app.use((request: Request, response: Response): void => {
    response.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND",
        message: `Route ${request.method} ${request.originalUrl} was not found.`
      }
    });
  });

  const errorHandler: ErrorRequestHandler = (
    error,
    request,
    response,
    _next
  ) => {
    if (isAppError(error)) {
      response.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {})
        }
      });
      return;
    }

    if (typeof error === "object" && error !== null && "type" in error && error.type === "entity.too.large") {
      response.status(413).json({
        success: false,
        error: { code: "PAYLOAD_TOO_LARGE", message: "Request payload exceeds the 1 MB limit." }
      });
      return;
    }

    if (error instanceof SyntaxError && "body" in error) {
      response.status(400).json({
        success: false,
        error: { code: "MALFORMED_JSON", message: "Request body must contain valid JSON." }
      });
      return;
    }

    console.error({
      event: "unhandled_error",
      method: request.method,
      path: request.originalUrl,
      error: error instanceof Error ? error.message : "Unknown error"
    });

    response.status(500).json({
      success: false,
      error: {
        code: "INTERNAL_SERVER_ERROR",
        message: "An unexpected error occurred."
      }
    });
  };

  app.use(errorHandler);

  return app;
};
