import type {
  TruckAvailability,
  TruckAvailabilityStatus
} from "../../generated/prisma/client.js";

export type CreateAvailabilityInput = {
  availableFrom: Date;
  availableUntil: Date;
  destinationLabel: string;
  destinationCoordinates?: { latitude: number; longitude: number } | undefined;
  driverId?: string | undefined;
  originLabel: string;
  originCoordinates?: { latitude: number; longitude: number } | undefined;
  truckId: string;
};

export type UpdateAvailabilityInput = {
  availableFrom?: Date | undefined;
  availableUntil?: Date | undefined;
  destinationLabel?: string | undefined;
  destinationCoordinates?: { latitude: number; longitude: number } | undefined;
  driverId?: string | null | undefined;
  originLabel?: string | undefined;
  originCoordinates?: { latitude: number; longitude: number } | undefined;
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
> & {
  originCoordinates: { latitude: number; longitude: number } | null;
  destinationCoordinates: { latitude: number; longitude: number } | null;
};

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
  originCoordinates: availability.originLatitude === null || availability.originLongitude === null ? null : { latitude: Number(availability.originLatitude.toString()), longitude: Number(availability.originLongitude.toString()) },
  destinationLabel: availability.destinationLabel,
  destinationCoordinates: availability.destinationLatitude === null || availability.destinationLongitude === null ? null : { latitude: Number(availability.destinationLatitude.toString()), longitude: Number(availability.destinationLongitude.toString()) },
  availableFrom: availability.availableFrom,
  availableUntil: availability.availableUntil,
  status: availability.status,
  createdAt: availability.createdAt,
  updatedAt: availability.updatedAt
});
