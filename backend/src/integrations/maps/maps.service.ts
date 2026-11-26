import { createHash } from "node:crypto";
import { env } from "../../config/env.js";
import { ensureRedisConnection, redisClient } from "../redis/client.js";
import { googleMapsAdapter } from "./google-maps.adapter.js";
import { mockMapsAdapter } from "./mock-maps.adapter.js";
import type { Coordinates, GeocodedLocation, MapsAdapter, RouteEstimate } from "./maps.types.js";

const adapter = (): MapsAdapter =>
  env.MAPS_PROVIDER === "google" ? googleMapsAdapter : mockMapsAdapter;

const cacheKey = (kind: string, value: unknown): string =>
  `movenet:maps:${kind}:${createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex")}`;

const cached = async <T>(key: string, operation: () => Promise<T>): Promise<T> => {
  try {
    await ensureRedisConnection();
    const existing = await redisClient.get(key);
    if (existing) {
      return JSON.parse(existing) as T;
    }
  } catch {
    // Redis is an optimization only. A cache outage must not block routing.
  }

  const result = await operation();

  try {
    await ensureRedisConnection();
    await redisClient.set(key, JSON.stringify(result), {
      EX: env.ROUTING_CACHE_TTL_SECONDS
    });
  } catch {
    // The provider response remains useful even if it cannot be cached.
  }

  return result;
};

export const geocodeLocation = (label: string): Promise<GeocodedLocation> =>
  cached(
    cacheKey("geocode", { provider: env.MAPS_PROVIDER, label: label.toLowerCase() }),
    () => adapter().geocode(label)
  );

export const estimateRoute = (
  origin: Coordinates,
  destination: Coordinates
): Promise<RouteEstimate> =>
  cached(
    cacheKey("route", { provider: env.MAPS_PROVIDER, origin, destination }),
    () => adapter().estimateRoute(origin, destination)
  );
