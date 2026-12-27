import { createHash } from "node:crypto";
import { env } from "../../config/env.js";
import { getJsonCache, setJsonCache } from "../redis/cache.js";
import { googleMapsAdapter } from "./google-maps.adapter.js";
import { mockMapsAdapter } from "./mock-maps.adapter.js";
import { openStreetMapAdapter } from "./openstreetmap.adapter.js";
import type { Coordinates, GeocodedLocation, MapsAdapter, RouteEstimate } from "./maps.types.js";

const adapter = (): MapsAdapter =>
  env.MAPS_PROVIDER === "google" ? googleMapsAdapter : env.MAPS_PROVIDER === "openstreetmap" ? openStreetMapAdapter : mockMapsAdapter;

const cacheKey = (kind: string, value: unknown): string =>
  `movenet:maps:${kind}:${createHash("sha256")
    .update(JSON.stringify(value))
    .digest("hex")}`;

const cached = async <T>(key: string, operation: () => Promise<T>): Promise<T> => {
  const existing = await getJsonCache<T>(key);
  if (existing !== null) return existing;

  const result = await operation();
  await setJsonCache(key, result, env.ROUTING_CACHE_TTL_SECONDS);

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
