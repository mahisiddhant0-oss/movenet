import type {
  Booking,
  BookingStatus,
  ShipmentEvent,
  ShipmentEventType
} from "../../generated/prisma/client.js";

export type ListBookingInput = {
  page: number;
  pageSize: number;
  status?: BookingStatus | undefined;
};

export type UpdateBookingStatusInput = {
  status: "CANCELLED" | "DELIVERED" | "IN_TRANSIT";
};

export type ShipmentEventSummary = Pick<ShipmentEvent, "createdAt" | "id" | "type"> & {
  actorName: string;
  details: Record<string, unknown> | null;
};

export type BookingSummary = Pick<
  Booking,
  | "agencyId"
  | "availabilityId"
  | "createdAt"
  | "id"
  | "loadId"
  | "offerId"
  | "shipperUserId"
  | "status"
  | "updatedAt"
> & {
  availabilityFrom: Date;
  currency: string;
  events: ShipmentEventSummary[];
  proposedPricePaise: number;
  route: string;
  title: string;
};

export type BookingList = {
  bookings: BookingSummary[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};

export const eventTypeForStatus: Record<
  UpdateBookingStatusInput["status"] | "CONFIRMED",
  ShipmentEventType
> = {
  CONFIRMED: "BOOKING_CONFIRMED",
  IN_TRANSIT: "IN_TRANSIT",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED"
};
