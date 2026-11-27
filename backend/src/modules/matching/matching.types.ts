import type {
  CargoCategory,
  Match,
  MatchStatus,
  TruckBodyType
} from "../../generated/prisma/client.js";
import type { Coordinates, RouteEstimate } from "../../integrations/maps/maps.types.js";

export type MatchingCoordinates = Coordinates;

export type MatchableLoad = {
  cargoCategory: CargoCategory;
  cargoDescription: string;
  deliveryCoordinates: MatchingCoordinates;
  deliveryLabel: string;
  deliveryWindowEnd: Date;
  deliveryWindowStart: Date;
  id: string;
  pickupCoordinates: MatchingCoordinates;
  pickupLabel: string;
  pickupWindowEnd: Date;
  pickupWindowStart: Date;
  quotedBudgetPaise: number | null;
  requiredCapacityKg: number;
  title: string;
};

export type MatchableAvailability = {
  availableFrom: Date;
  availableUntil: Date;
  destinationCoordinates: MatchingCoordinates;
  destinationLabel: string;
  id: string;
  originCoordinates: MatchingCoordinates;
  originLabel: string;
  truck: {
    bodyType: TruckBodyType;
    capacityKg: number;
  };
};

export type MatchRejection = {
  loadId: string;
  reasons: string[];
  title: string;
};

export type MatchExplanation = {
  capacityUtilizationBps: number;
  checks: Array<{ name: string; passed: boolean; detail: string }>;
  estimatedDetourMeters: number;
  estimatedDetourSeconds: number;
  estimatedProfitabilityPaise: number | null;
  isMockRoute: boolean;
  mapsProvider: RouteEstimate["provider"];
  profitabilityBps: number;
  routeCompatibilityBps: number;
  scoreBps: number;
  timeCompatibilityBps: number;
  version: 1;
};

export type EvaluatedMatch = {
  explanation: MatchExplanation;
  load: MatchableLoad;
  status: MatchStatus;
};

export type MatchingRefreshResult = {
  availabilityId: string;
  candidateCount: number;
  containsMockRouteEstimates: boolean;
  matches: MatchSummary[];
  rejected: MatchRejection[];
};

export type MatchSummary = Pick<
  Match,
  | "id"
  | "availabilityId"
  | "capacityUtilizationBps"
  | "estimatedDetourMeters"
  | "estimatedDetourSeconds"
  | "estimatedProfitabilityPaise"
  | "isMockRoute"
  | "loadId"
  | "mapsProvider"
  | "profitabilityBps"
  | "routeCompatibilityBps"
  | "scoreBps"
  | "status"
  | "timeCompatibilityBps"
  | "updatedAt"
> & {
  deliveryLabel: string;
  explanation: MatchExplanation;
  pickupLabel: string;
  requiredCapacityKg: number;
  title: string;
};
