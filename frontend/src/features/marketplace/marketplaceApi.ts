import { ApiError, authenticatedApiRequest } from "../../lib/api";

type Pagination = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type LoadSummary = {
  cargoDescription: string;
  deliveryLabel: string;
  id: string;
  pickupLabel: string;
  requiredCapacityKg: number;
  status: "OPEN" | "CANCELLED" | "BOOKED";
  title: string;
};

type AgencyProfile = {
  businessName: string;
  verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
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
  authenticatedApiRequest(accessToken, "/loads?page=1&pageSize=5");

export const getAgencyOverview = async (accessToken: string): Promise<{
  agency: AgencyProfile | null;
  availabilities: AvailabilitySummary[];
  drivers: DriverSummary[];
  trucks: TruckSummary[];
}> => {
  const [agencyResult, trucksResult, driversResult, availabilityResult] =
    await Promise.allSettled([
      authenticatedApiRequest<{ agency: AgencyProfile }>(accessToken, "/agencies/me"),
      authenticatedApiRequest<PaginatedResponse<"trucks", TruckSummary>>(accessToken, "/trucks?page=1&pageSize=1"),
      authenticatedApiRequest<PaginatedResponse<"drivers", DriverSummary>>(accessToken, "/drivers?page=1&pageSize=1"),
      authenticatedApiRequest<PaginatedResponse<"availabilities", AvailabilitySummary>>(
        accessToken,
        "/availability?page=1&pageSize=5"
      )
    ]);

  const resultOrThrow = <T,>(result: PromiseSettledResult<T>): T => {
    if (result.status === "rejected") {
      throw result.reason;
    }

    return result.value;
  };

  if (
    agencyResult.status === "rejected" &&
    (!(agencyResult.reason instanceof ApiError) ||
      agencyResult.reason.code !== "AGENCY_PROFILE_NOT_FOUND")
  ) {
    throw agencyResult.reason;
  }

  const agency = agencyResult.status === "fulfilled" ? agencyResult.value.agency : null;
  const trucks = resultOrThrow(trucksResult);
  const drivers = resultOrThrow(driversResult);
  const availabilities = resultOrThrow(availabilityResult);

  return {
    agency,
    availabilities: availabilities.availabilities,
    drivers: drivers.drivers,
    trucks: trucks.trucks
  };
};

export const getAdminOverview = (accessToken: string): Promise<AdminOverview> =>
  authenticatedApiRequest(accessToken, "/admin/overview");
