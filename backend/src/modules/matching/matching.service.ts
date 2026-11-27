import type { Load } from "../../generated/prisma/client.js";
import { env } from "../../config/env.js";
import { getAgencyProfile } from "../agencies/agency.service.js";
import { estimateRoute } from "../../integrations/maps/maps.service.js";
import {
  getCacheVersion,
  getJsonCache,
  invalidateCacheScope,
  setJsonCache
} from "../../integrations/redis/cache.js";
import { AppError } from "../../shared/errors/app-error.js";
import { loadRepository } from "../loads/load.repository.js";
import { evaluateLoadForAvailability } from "./matching.engine.js";
import { matchingRepository, type AvailabilityWithTruck } from "./matching.repository.js";
import type {
  MatchExplanation,
  MatchingRefreshResult,
  MatchRejection,
  MatchSummary,
  MatchableAvailability,
  MatchableLoad
} from "./matching.types.js";

const matchingNotReady = (message: string): AppError =>
  new AppError({ code: "MATCHING_NOT_READY", message, statusCode: 409 });

const notFound = (): AppError =>
  new AppError({ code: "MATCH_NOT_FOUND", message: "Match results were not found.", statusCode: 404 });

const coordinates = (
  latitude: { toString(): string } | null,
  longitude: { toString(): string } | null
) =>
  latitude === null || longitude === null
    ? null
    : { latitude: Number(latitude.toString()), longitude: Number(longitude.toString()) };

const toMatchableAvailability = (
  availability: AvailabilityWithTruck
): MatchableAvailability | null => {
  const originCoordinates = coordinates(
    availability.originLatitude,
    availability.originLongitude
  );
  const destinationCoordinates = coordinates(
    availability.destinationLatitude,
    availability.destinationLongitude
  );

  if (!originCoordinates || !destinationCoordinates) return null;

  return {
    id: availability.id,
    originLabel: availability.originLabel,
    originCoordinates,
    destinationLabel: availability.destinationLabel,
    destinationCoordinates,
    availableFrom: availability.availableFrom,
    availableUntil: availability.availableUntil,
    truck: {
      bodyType: availability.truck.bodyType,
      capacityKg: availability.truck.capacityKg
    }
  };
};

const toMatchableLoad = (load: Load): MatchableLoad | null => {
  const pickupCoordinates = coordinates(load.pickupLatitude, load.pickupLongitude);
  const deliveryCoordinates = coordinates(load.deliveryLatitude, load.deliveryLongitude);

  if (!pickupCoordinates || !deliveryCoordinates) return null;

  return {
    id: load.id,
    title: load.title,
    cargoDescription: load.cargoDescription,
    cargoCategory: load.cargoCategory,
    requiredCapacityKg: load.requiredCapacityKg,
    quotedBudgetPaise: load.quotedBudgetPaise,
    pickupLabel: load.pickupLabel,
    pickupCoordinates,
    deliveryLabel: load.deliveryLabel,
    deliveryCoordinates,
    pickupWindowStart: load.pickupWindowStart,
    pickupWindowEnd: load.pickupWindowEnd,
    deliveryWindowStart: load.deliveryWindowStart,
    deliveryWindowEnd: load.deliveryWindowEnd
  };
};

const toMatchSummary = (match: {
  id: string;
  availabilityId: string;
  loadId: string;
  status: MatchSummary["status"];
  routeCompatibilityBps: number;
  profitabilityBps: number;
  timeCompatibilityBps: number;
  capacityUtilizationBps: number;
  scoreBps: number;
  estimatedDetourMeters: number;
  estimatedDetourSeconds: number;
  estimatedProfitabilityPaise: number | null;
  explanation: unknown;
  mapsProvider: string;
  isMockRoute: boolean;
  updatedAt: Date;
  load: Pick<Load, "title" | "pickupLabel" | "deliveryLabel" | "requiredCapacityKg">;
}): MatchSummary => ({
  id: match.id,
  availabilityId: match.availabilityId,
  loadId: match.loadId,
  status: match.status,
  routeCompatibilityBps: match.routeCompatibilityBps,
  profitabilityBps: match.profitabilityBps,
  timeCompatibilityBps: match.timeCompatibilityBps,
  capacityUtilizationBps: match.capacityUtilizationBps,
  scoreBps: match.scoreBps,
  estimatedDetourMeters: match.estimatedDetourMeters,
  estimatedDetourSeconds: match.estimatedDetourSeconds,
  estimatedProfitabilityPaise: match.estimatedProfitabilityPaise,
  explanation: match.explanation as MatchExplanation,
  mapsProvider: match.mapsProvider,
  isMockRoute: match.isMockRoute,
  updatedAt: match.updatedAt,
  title: match.load.title,
  pickupLabel: match.load.pickupLabel,
  deliveryLabel: match.load.deliveryLabel,
  requiredCapacityKg: match.load.requiredCapacityKg
});

const matchingCacheKey = (kind: "availability" | "load", id: string, version: string): string =>
  `movenet:v1:matches:${kind}:${id}:${version}`;

export const refreshAvailabilityMatches = async (
  ownerUserId: string,
  availabilityId: string
): Promise<MatchingRefreshResult> => {
  const agencyId = (await getAgencyProfile(ownerUserId)).id;
  const availability = await matchingRepository.findAvailabilityWithTruckForAgency(
    availabilityId,
    agencyId
  );

  if (!availability || availability.status !== "PUBLISHED" || availability.truck.status !== "ACTIVE") {
    throw matchingNotReady("A published availability with an active truck is required to refresh matches.");
  }

  const matchableAvailability = toMatchableAvailability(availability);
  if (!matchableAvailability) {
    throw matchingNotReady(
      "Origin and destination coordinates are required before this availability can be matched."
    );
  }

  const candidateIds = await matchingRepository.findOpenSpatialCandidateIds(
    availability,
    env.MATCHING_MAX_PICKUP_DISTANCE_KM,
    env.MATCHING_MAX_DELIVERY_DISTANCE_KM
  );
  const candidateLoads = await matchingRepository.findOpenLoadsByIds(candidateIds);

  await matchingRepository.markActiveMatchesStale(availability.id);

  const rejected: MatchRejection[] = [];
  const eligible = [];

  for (const candidate of candidateLoads) {
    const matchableLoad = toMatchableLoad(candidate);
    if (!matchableLoad) {
      rejected.push({
        loadId: candidate.id,
        title: candidate.title,
        reasons: ["Pickup and delivery coordinates are required for route feasibility."]
      });
      continue;
    }

    const result = await evaluateLoadForAvailability(
      matchableAvailability,
      matchableLoad,
      estimateRoute
    );
    if ("reasons" in result) {
      rejected.push(result);
      continue;
    }
    eligible.push(result);
  }

  for (const evaluated of eligible) {
    await matchingRepository.upsertEvaluatedMatch(availability.id, evaluated);
  }

  await invalidateCacheScope("matches");

  const storedMatches = await matchingRepository.findMatchesForAvailability(
    availability.id,
    agencyId
  );
  const matches = storedMatches.map(toMatchSummary);

  return {
    availabilityId,
    candidateCount: candidateLoads.length,
    containsMockRouteEstimates: matches.some((match) => match.isMockRoute),
    matches,
    rejected
  };
};

export const listAvailabilityMatches = async (
  ownerUserId: string,
  availabilityId: string
): Promise<{ matches: MatchSummary[] }> => {
  const agencyId = (await getAgencyProfile(ownerUserId)).id;
  const availability = await matchingRepository.findAvailabilityWithTruckForAgency(
    availabilityId,
    agencyId
  );
  if (!availability) throw notFound();

  const version = await getCacheVersion("matches");
  const key = matchingCacheKey("availability", availabilityId, version);
  const cached = await getJsonCache<{ matches: MatchSummary[] }>(key);
  if (cached) return cached;

  const result = {
    matches: (
      await matchingRepository.findMatchesForAvailability(availabilityId, agencyId)
    ).map(toMatchSummary)
  };
  await setJsonCache(key, result, env.MATCH_CACHE_TTL_SECONDS);
  return result;
};

export const listLoadMatches = async (
  shipperUserId: string,
  loadId: string
): Promise<{ matches: MatchSummary[] }> => {
  const load = await loadRepository.findByIdAndShipperId(loadId, shipperUserId);
  if (!load) throw notFound();

  const version = await getCacheVersion("matches");
  const key = matchingCacheKey("load", loadId, version);
  const cached = await getJsonCache<{ matches: MatchSummary[] }>(key);
  if (cached) return cached;

  const matches = await matchingRepository.findMatchesForLoad(loadId, shipperUserId);
  const result = {
    matches: matches.map((match) => ({
      id: match.id,
      availabilityId: match.availabilityId,
      loadId: match.loadId,
      status: match.status,
      routeCompatibilityBps: match.routeCompatibilityBps,
      profitabilityBps: match.profitabilityBps,
      timeCompatibilityBps: match.timeCompatibilityBps,
      capacityUtilizationBps: match.capacityUtilizationBps,
      scoreBps: match.scoreBps,
      estimatedDetourMeters: match.estimatedDetourMeters,
      estimatedDetourSeconds: match.estimatedDetourSeconds,
      estimatedProfitabilityPaise: match.estimatedProfitabilityPaise,
      explanation: match.explanation as MatchExplanation,
      mapsProvider: match.mapsProvider,
      isMockRoute: match.isMockRoute,
      updatedAt: match.updatedAt,
      title: load.title,
      pickupLabel: load.pickupLabel,
      deliveryLabel: load.deliveryLabel,
      requiredCapacityKg: load.requiredCapacityKg
    }))
  };
  await setJsonCache(key, result, env.MATCH_CACHE_TTL_SECONDS);
  return result;
};
