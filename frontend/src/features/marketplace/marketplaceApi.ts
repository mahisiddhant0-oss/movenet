import { ApiError, authenticatedApiRequest } from "../../lib/api";

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type LoadSummary = {
  cargoCategory: "GENERAL" | "PERISHABLE" | "LIQUID" | "HAZARDOUS" | "OVERSIZED";
  cargoDescription: string;
  createdAt: string;
  deliveryLabel: string;
  deliveryAddressLine: string | null;
  deliveryCity: string | null;
  deliveryCoordinates: { latitude: number; longitude: number } | null;
  deliveryPincode: string | null;
  deliveryState: string | null;
  deliveryWindowEnd: string;
  deliveryWindowStart: string;
  id: string;
  pickupLabel: string;
  pickupAddressLine: string | null;
  pickupCity: string | null;
  pickupCoordinates: { latitude: number; longitude: number } | null;
  pickupPincode: string | null;
  pickupState: string | null;
  pickupWindowEnd: string;
  pickupWindowStart: string;
  quotedBudgetPaise: number | null;
  requiredCapacityKg: number;
  status: "OPEN" | "CANCELLED" | "BOOKED";
  title: string;
  updatedAt: string;
};

export type CreateLoadRequest = {
  cargoCategory: "general" | "perishable" | "liquid" | "hazardous" | "oversized";
  cargoDescription: string;
  deliveryLabel: string;
  deliveryAddressLine: string;
  deliveryCity: string;
  deliveryCoordinates: { latitude: number; longitude: number };
  deliveryPincode: string;
  deliveryState: string;
  deliveryWindowEnd: string;
  deliveryWindowStart: string;
  pickupLabel: string;
  pickupAddressLine: string;
  pickupCity: string;
  pickupCoordinates: { latitude: number; longitude: number };
  pickupPincode: string;
  pickupState: string;
  pickupWindowEnd: string;
  pickupWindowStart: string;
  quotedBudgetPaise: number;
  requiredCapacityKg: number;
  title: string;
};

export type MarketplaceBidSummary = {
  agencyName: string;
  createdAt: string;
  deliveryLabel: string;
  driverName: string;
  estimatedDeliveryAt: string;
  id: string;
  loadId: string;
  message: string;
  pickupLabel: string;
  proposedPickupAt: string;
  proposedPricePaise: number;
  quotedBudgetPaise: number | null;
  status: "PENDING" | "WITHDRAWN" | "REJECTED" | "ACCEPTED";
  truckRegistration: string;
  truckType: string;
  updatedAt: string;
};

export type CreateMarketplaceBidRequest = {
  driverName: string;
  estimatedDeliveryAt: string;
  loadId: string;
  message?: string;
  proposedPickupAt: string;
  proposedPricePaise: number;
  truckRegistration: string;
  truckType: string;
};

export type GeocodedLocation = {
  coordinates: { latitude: number; longitude: number };
  isMock: boolean;
  label: string;
  provider: "google" | "openstreetmap" | "mock";
};

export type RouteEstimate = {
  distanceMeters: number;
  durationSeconds: number;
  geometry: Array<{ latitude: number; longitude: number }>;
  isMock: boolean;
  provider: "google" | "openstreetmap" | "mock";
};

export type AgencyProfile = {
  businessName: string;
  contactPhone: string;
  description: string | null;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
};

export type CreateAgencyProfileRequest = {
  businessName: string;
  contactPhone: string;
  description?: string;
};

export type TruckSummary = {
  id: string;
  registrationNumber: string;
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE" | "RETIRED";
};

export type DriverSummary = {
  id: string;
  status: "ACTIVE" | "INACTIVE";
};

export type AvailabilitySummary = {
  availableFrom: string;
  availableUntil: string;
  destinationLabel: string;
  id: string;
  originLabel: string;
  status: "PUBLISHED" | "CANCELLED";
};

export type AdminOverview = {
  users: number;
  agencies: number;
  pendingAgencies: number;
  openLoads: number;
  activeTrucks: number;
  bookings: number;
  bookingStatuses: Array<{ status: string; _count: { _all: number } }>;
};

type PaginatedResponse<TKey extends string, TItem> = {
  pagination: Pagination;
} & Record<TKey, TItem[]>;

export const getMyLoads = (accessToken: string): Promise<{
  loads: LoadSummary[];
  pagination: Pagination;
}> =>
  authenticatedApiRequest(accessToken, "/loads?page=1&pageSize=100");

export const getMarketplaceLoads = (accessToken: string): Promise<{
  loads: LoadSummary[];
  pagination: Pagination;
}> => authenticatedApiRequest(accessToken, "/marketplace/loads?page=1&pageSize=100");

export const createLoad = (
  accessToken: string,
  request: CreateLoadRequest
): Promise<{ load: LoadSummary }> =>
  authenticatedApiRequest(accessToken, "/loads", {
    body: JSON.stringify(request),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

export const createMarketplaceBid = (accessToken: string, request: CreateMarketplaceBidRequest): Promise<{ bid: MarketplaceBidSummary }> =>
  authenticatedApiRequest(accessToken, "/marketplace-bids", {
    body: JSON.stringify(request),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

export const getMyMarketplaceBids = (accessToken: string): Promise<{ bids: MarketplaceBidSummary[]; pagination: Pagination }> =>
  authenticatedApiRequest(accessToken, "/marketplace-bids/sent?page=1&pageSize=100");

export const getReceivedMarketplaceBids = (accessToken: string): Promise<{ bids: MarketplaceBidSummary[]; pagination: Pagination }> =>
  authenticatedApiRequest(accessToken, "/marketplace-bids/received?page=1&pageSize=100");

export const geocodeLocation = (accessToken: string, label: string): Promise<{ location: GeocodedLocation }> =>
  authenticatedApiRequest(accessToken, "/geospatial/geocode", {
    body: JSON.stringify({ label }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

export const getDrivingRoute = (accessToken: string, origin: { latitude: number; longitude: number }, destination: { latitude: number; longitude: number }): Promise<{ route: RouteEstimate }> =>
  authenticatedApiRequest(accessToken, "/geospatial/route-estimate", {
    body: JSON.stringify({ origin, destination }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

export const rejectMarketplaceBid = (accessToken: string, bidId: string): Promise<void> =>
  authenticatedApiRequest(accessToken, `/marketplace-bids/${bidId}/reject`, { method: "PATCH" });

export const getAgencyOverview = async (accessToken: string): Promise<{
  agency: AgencyProfile | null;
  availabilities: AvailabilitySummary[];
  drivers: DriverSummary[];
  trucks: TruckSummary[];
}> => {
  let agency: AgencyProfile | null = null;

  try {
    agency = (await authenticatedApiRequest<{ agency: AgencyProfile }>(
      accessToken,
      "/agencies/me"
    )).agency;
  } catch (error) {
    if (!(error instanceof ApiError) || error.code !== "AGENCY_PROFILE_NOT_FOUND") {
      throw error;
    }

    // Fleet resources are scoped to an agency profile, so do not request them
    // until this prerequisite exists. This gives new agency users a clean setup flow.
    return { agency: null, availabilities: [], drivers: [], trucks: [] };
  }

  const [trucks, drivers, availabilities] = await Promise.all([
    authenticatedApiRequest<PaginatedResponse<"trucks", TruckSummary>>(accessToken, "/trucks?page=1&pageSize=1"),
    authenticatedApiRequest<PaginatedResponse<"drivers", DriverSummary>>(accessToken, "/drivers?page=1&pageSize=1"),
    authenticatedApiRequest<PaginatedResponse<"availabilities", AvailabilitySummary>>(
      accessToken,
      "/availability?page=1&pageSize=5"
    )
  ]);

  return {
    agency,
    availabilities: availabilities.availabilities,
    drivers: drivers.drivers,
    trucks: trucks.trucks
  };
};

export const createAgencyProfile = (
  accessToken: string,
  request: CreateAgencyProfileRequest
): Promise<{ agency: AgencyProfile }> =>
  authenticatedApiRequest<{ agency: AgencyProfile }>(accessToken, "/agencies", {
    body: JSON.stringify(request),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });

export const getAdminOverview = (accessToken: string): Promise<AdminOverview> =>
  authenticatedApiRequest(accessToken, "/admin/overview");
