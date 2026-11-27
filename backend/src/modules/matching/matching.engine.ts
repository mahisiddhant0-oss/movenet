import { env } from "../../config/env.js";
import type { RouteEstimate } from "../../integrations/maps/maps.types.js";
import type {
  EvaluatedMatch,
  MatchExplanation,
  MatchRejection,
  MatchableAvailability,
  MatchableLoad
} from "./matching.types.js";

type RouteEstimator = (
  origin: MatchableAvailability["originCoordinates"],
  destination: MatchableAvailability["destinationCoordinates"]
) => Promise<RouteEstimate>;

const toBasisPoints = (value: number): number =>
  Math.round(Math.max(0, Math.min(1, value)) * 10_000);

const compatibleCargo = (
  cargoCategory: MatchableLoad["cargoCategory"],
  bodyType: MatchableAvailability["truck"]["bodyType"]
): boolean => {
  if (cargoCategory === "PERISHABLE") return bodyType === "REFRIGERATED";
  if (cargoCategory === "LIQUID") return bodyType === "TANKER";
  if (cargoCategory === "HAZARDOUS") return false;
  if (cargoCategory === "OVERSIZED") return bodyType === "FLATBED";
  return bodyType !== "TANKER";
};

const rejection = (load: MatchableLoad, ...reasons: string[]): MatchRejection => ({
  loadId: load.id,
  title: load.title,
  reasons
});

const weightedScore = (components: {
  capacity: number;
  profitability: number;
  route: number;
  time: number;
}): number => {
  const weighted =
    components.route * env.MATCHING_WEIGHT_ROUTE +
    components.profitability * env.MATCHING_WEIGHT_PROFITABILITY +
    components.time * env.MATCHING_WEIGHT_TIME +
    components.capacity * env.MATCHING_WEIGHT_CAPACITY;

  return Math.round(weighted / env.MATCHING_WEIGHT_TOTAL);
};

export const evaluateLoadForAvailability = async (
  availability: MatchableAvailability,
  load: MatchableLoad,
  estimateRoute: RouteEstimator
): Promise<EvaluatedMatch | MatchRejection> => {
  if (load.requiredCapacityKg > availability.truck.capacityKg) {
    return rejection(
      load,
      `Required capacity (${load.requiredCapacityKg} kg) exceeds truck capacity (${availability.truck.capacityKg} kg).`
    );
  }

  if (!compatibleCargo(load.cargoCategory, availability.truck.bodyType)) {
    return rejection(
      load,
      `${load.cargoCategory.toLowerCase()} cargo is not compatible with the ${availability.truck.bodyType.toLowerCase()} truck body in the current rule set.`
    );
  }

  if (
    availability.availableFrom > load.pickupWindowEnd ||
    availability.availableUntil < load.deliveryWindowStart
  ) {
    return rejection(load, "The availability does not overlap the load's pickup and delivery time windows.");
  }

  const [baseline, originToPickup, pickupToDelivery, deliveryToDestination] =
    await Promise.all([
      estimateRoute(availability.originCoordinates, availability.destinationCoordinates),
      estimateRoute(availability.originCoordinates, load.pickupCoordinates),
      estimateRoute(load.pickupCoordinates, load.deliveryCoordinates),
      estimateRoute(load.deliveryCoordinates, availability.destinationCoordinates)
    ]);

  const pickupArrivalAt = new Date(
    Math.max(availability.availableFrom.getTime(), load.pickupWindowStart.getTime()) +
      originToPickup.durationSeconds * 1_000
  );
  const deliveryArrivalAt = new Date(
    pickupArrivalAt.getTime() + pickupToDelivery.durationSeconds * 1_000
  );

  if (pickupArrivalAt > load.pickupWindowEnd || deliveryArrivalAt > load.deliveryWindowEnd) {
    return rejection(load, "Estimated pickup or delivery arrival falls outside the requested time window.");
  }

  const proposedMeters =
    originToPickup.distanceMeters +
    pickupToDelivery.distanceMeters +
    deliveryToDestination.distanceMeters;
  const proposedSeconds =
    originToPickup.durationSeconds +
    pickupToDelivery.durationSeconds +
    deliveryToDestination.durationSeconds;
  const detourMeters = Math.max(0, proposedMeters - baseline.distanceMeters);
  const detourSeconds = Math.max(0, proposedSeconds - baseline.durationSeconds);
  const detourRatio =
    baseline.distanceMeters === 0 ? Number.POSITIVE_INFINITY : detourMeters / baseline.distanceMeters;

  if (detourRatio > env.MATCHING_MAX_DETOUR_RATIO) {
    return rejection(
      load,
      `Estimated detour ratio (${detourRatio.toFixed(2)}) exceeds the configured limit (${env.MATCHING_MAX_DETOUR_RATIO}).`
    );
  }

  const availabilitySlackMs = Math.max(
    0,
    Math.min(availability.availableUntil.getTime(), load.deliveryWindowEnd.getTime()) -
      deliveryArrivalAt.getTime()
  );
  const availabilitySpanMs = Math.max(
    1,
    availability.availableUntil.getTime() - availability.availableFrom.getTime()
  );
  const routeCompatibilityBps = toBasisPoints(1 - detourRatio / env.MATCHING_MAX_DETOUR_RATIO);
  const timeCompatibilityBps = toBasisPoints(availabilitySlackMs / availabilitySpanMs);
  const capacityUtilizationBps = toBasisPoints(
    load.requiredCapacityKg / availability.truck.capacityKg
  );
  const estimatedOperatingCostPaise = Math.ceil(
    (detourMeters / 1_000) * env.MATCHING_OPERATING_COST_PER_KM_PAISE
  );
  const estimatedProfitabilityPaise =
    load.quotedBudgetPaise === null ? null : load.quotedBudgetPaise - estimatedOperatingCostPaise;
  const profitabilityBps =
    load.quotedBudgetPaise === null
      ? 5_000
      : toBasisPoints(
          (load.quotedBudgetPaise - estimatedOperatingCostPaise) /
            load.quotedBudgetPaise
        );
  const scoreBps = weightedScore({
    route: routeCompatibilityBps,
    profitability: profitabilityBps,
    time: timeCompatibilityBps,
    capacity: capacityUtilizationBps
  });
  const isMockRoute = baseline.isMock || originToPickup.isMock || pickupToDelivery.isMock || deliveryToDestination.isMock;
  const explanation: MatchExplanation = {
    version: 1,
    checks: [
      { name: "capacity", passed: true, detail: "Truck capacity can carry the requested payload." },
      { name: "cargo", passed: true, detail: "Cargo category is compatible with the truck body rule." },
      { name: "time", passed: true, detail: "Estimated pickup and delivery arrive within requested windows." },
      { name: "detour", passed: true, detail: "Estimated detour is within the configured ratio limit." }
    ],
    routeCompatibilityBps,
    profitabilityBps,
    timeCompatibilityBps,
    capacityUtilizationBps,
    scoreBps,
    estimatedDetourMeters: detourMeters,
    estimatedDetourSeconds: detourSeconds,
    estimatedProfitabilityPaise,
    mapsProvider: baseline.provider,
    isMockRoute
  };

  return { load, explanation, status: "ACTIVE" };
};
