import type {
  TruckAvailability,
  TruckAvailabilityStatus
} from "../../generated/prisma/client.js";

export type CreateAvailabilityInput = {
  availableFrom: Date;
  availableUntil: Date;
  destinationLabel: string;
  driverId?: string | undefined;
  originLabel: string;
  truckId: string;
};

export type UpdateAvailabilityInput = {
  availableFrom?: Date | undefined;
  availableUntil?: Date | undefined;
  destinationLabel?: string | undefined;
  driverId?: string | null | undefined;
  originLabel?: string | undefined;
  status?: TruckAvailabilityStatus | undefined;
};

export type ListAvailabilityInput = {
  page: number;
  pageSize: number;
  status?: TruckAvailabilityStatus | undefined;
};

export type AvailabilitySummary = Pick<
  TruckAvailability,
  | "availableFrom"
  | "availableUntil"
  | "createdAt"
  | "destinationLabel"
  | "driverId"
  | "id"
  | "originLabel"
  | "status"
  | "truckId"
  | "updatedAt"
>;

export type AvailabilityList = {
  availabilities: AvailabilitySummary[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

export const toAvailabilitySummary = (
  availability: TruckAvailability
): AvailabilitySummary => ({
  id: availability.id,
  truckId: availability.truckId,
  driverId: availability.driverId,
  originLabel: availability.originLabel,
  destinationLabel: availability.destinationLabel,
  availableFrom: availability.availableFrom,
  availableUntil: availability.availableUntil,
  status: availability.status,
  createdAt: availability.createdAt,
  updatedAt: availability.updatedAt
});
