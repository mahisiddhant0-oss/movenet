import { createHash } from "node:crypto";

import {
  Prisma,
  type UserRole
} from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import { invalidateCacheScope } from "../../integrations/redis/cache.js";
import { getAgencyProfile } from "../agencies/agency.service.js";
import { createNotificationSafely } from "../notifications/notification.service.js";
import { hasPrismaErrorCode } from "../../shared/database/prisma-errors.js";
import { AppError } from "../../shared/errors/app-error.js";
import { bookingRepository } from "./booking.repository.js";
import {
  eventTypeForStatus,
  type BookingList,
  type BookingSummary,
  type ListBookingInput,
  type UpdateBookingStatusInput
} from "./booking.types.js";

const bookingRelations = {
  offer: { include: { match: { include: { load: true, availability: true } } } },
  events: { include: { actor: true }, orderBy: { createdAt: "asc" as const } }
};

type BookingWithRelations = Prisma.BookingGetPayload<{
  include: typeof bookingRelations;
}>;

const bookingNotFound = (): AppError =>
  new AppError({ code: "BOOKING_NOT_FOUND", message: "Booking not found.", statusCode: 404 });
const bookingConflict = (message: string): AppError =>
  new AppError({ code: "BOOKING_CONFLICT", message, statusCode: 409 });
const idempotencyConflict = (): AppError =>
  new AppError({
    code: "IDEMPOTENCY_KEY_CONFLICT",
    message: "This Idempotency-Key was already used for a different booking request.",
    statusCode: 409
  });

const toDetails = (value: Prisma.JsonValue | null): Record<string, unknown> | null =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const toBookingSummary = (booking: BookingWithRelations): BookingSummary => ({
  id: booking.id,
  offerId: booking.offerId,
  loadId: booking.loadId,
  availabilityId: booking.availabilityId,
  shipperUserId: booking.shipperUserId,
  agencyId: booking.agencyId,
  status: booking.status,
  createdAt: booking.createdAt,
  updatedAt: booking.updatedAt,
  title: booking.offer.match.load.title,
  route: `${booking.offer.match.availability.originLabel} to ${booking.offer.match.availability.destinationLabel}`,
  availabilityFrom: booking.offer.match.availability.availableFrom,
  proposedPricePaise: booking.offer.proposedPricePaise,
  currency: booking.offer.currency,
  events: booking.events.map((event) => ({
    id: event.id,
    type: event.type,
    createdAt: event.createdAt,
    actorName: event.actor.fullName,
    details: toDetails(event.details)
  }))
});

const requestFingerprint = (offerId: string): string =>
  createHash("sha256").update(`accept-offer:${offerId}`).digest("hex");

const isBookingParticipant = (booking: BookingWithRelations, userId: string, agencyId?: string): boolean =>
  booking.shipperUserId === userId || booking.agencyId === agencyId;

const mapTransactionFailure = async (
  error: unknown,
  shipperUserId: string,
  idempotencyKey: string,
  fingerprint: string
): Promise<{ booking: BookingSummary; replayed: boolean } | never> => {
  if (hasPrismaErrorCode(error, "P2002")) {
    const replay = await prisma.booking.findUnique({
      where: { shipperUserId_idempotencyKey: { shipperUserId, idempotencyKey } },
      include: bookingRelations
    });
    if (replay) {
      if (replay.requestFingerprint !== fingerprint) throw idempotencyConflict();
      return { booking: toBookingSummary(replay), replayed: true };
    }
    throw bookingConflict("This load or truck availability was booked by another request.");
  }
  if (hasPrismaErrorCode(error, "P2034")) {
    throw bookingConflict("A competing booking request changed this availability. Please refresh and try again.");
  }
  throw error;
};

export const acceptOffer = async (
  shipperUserId: string,
  offerId: string,
  idempotencyKey: string
): Promise<{ booking: BookingSummary; replayed: boolean }> => {
  const fingerprint = requestFingerprint(offerId);

  let result: { booking: BookingSummary; replayed: boolean };

  try {
    result = await prisma.$transaction(
      async (transaction) => {
        const replay = await transaction.booking.findUnique({
          where: { shipperUserId_idempotencyKey: { shipperUserId, idempotencyKey } },
          include: bookingRelations
        });
        if (replay) {
          if (replay.requestFingerprint !== fingerprint) throw idempotencyConflict();
          return { booking: toBookingSummary(replay), replayed: true };
        }

        const offer = await transaction.offer.findFirst({
          where: { id: offerId, match: { load: { shipperUserId } } },
          include: { match: { include: { load: true, availability: true } } }
        });
        if (!offer) throw bookingNotFound();
        if (offer.expiresAt <= new Date()) {
          await transaction.offer.updateMany({
            where: { id: offer.id, status: "PENDING" },
            data: { status: "EXPIRED" }
          });
          throw bookingConflict("This offer has expired.");
        }
        if (offer.status !== "PENDING") {
          throw bookingConflict("Only a pending offer can be accepted.");
        }
        if (offer.match.status !== "OFFERED") {
          throw bookingConflict("The selected match is no longer available for booking.");
        }

        const loadTransition = await transaction.load.updateMany({
          where: { id: offer.match.loadId, status: "OPEN" },
          data: { status: "BOOKED" }
        });
        if (loadTransition.count !== 1) {
          throw bookingConflict("This load is no longer open for booking.");
        }

        const availabilityTransition = await transaction.truckAvailability.updateMany({
          where: { id: offer.match.availabilityId, status: "PUBLISHED" },
          data: { status: "BOOKED" }
        });
        if (availabilityTransition.count !== 1) {
          throw bookingConflict("This truck availability is no longer open for booking.");
        }

        const offerTransition = await transaction.offer.updateMany({
          where: { id: offer.id, status: "PENDING" },
          data: { status: "ACCEPTED" }
        });
        if (offerTransition.count !== 1) {
          throw bookingConflict("This offer was changed by another request.");
        }

        const booking = await transaction.booking.create({
          data: {
            offerId: offer.id,
            loadId: offer.match.loadId,
            availabilityId: offer.match.availabilityId,
            shipperUserId,
            agencyId: offer.agencyId,
            idempotencyKey,
            requestFingerprint: fingerprint
          },
          include: bookingRelations
        });
        await transaction.shipmentEvent.create({
          data: {
            bookingId: booking.id,
            actorUserId: shipperUserId,
            type: "BOOKING_CONFIRMED",
            details: { offerId: offer.id }
          }
        });
        await transaction.offer.updateMany({
          where: {
            id: { not: offer.id },
            status: "PENDING",
            match: { loadId: offer.match.loadId }
          },
          data: { status: "REJECTED" }
        });
        await transaction.match.update({
          where: { id: offer.matchId },
          data: { status: "BOOKED" }
        });

        const completedBooking = await transaction.booking.findUnique({
          where: { id: booking.id },
          include: bookingRelations
        });
        if (!completedBooking) throw bookingConflict("Booking could not be retrieved after confirmation.");

        return { booking: toBookingSummary(completedBooking), replayed: false };
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
    );
  } catch (error) {
    result = await mapTransactionFailure(error, shipperUserId, idempotencyKey, fingerprint);
  }

  if (!result.replayed) {
    await invalidateCacheScope("matches");
    const agency = await prisma.agency.findUnique({
      where: { id: result.booking.agencyId },
      select: { ownerUserId: true }
    });
    if (agency) {
      createNotificationSafely({
        userId: agency.ownerUserId,
        type: "BOOKING_CONFIRMED",
        title: "Offer accepted and booking confirmed",
        body: `${result.booking.title} is now confirmed for your agency.`,
        data: { bookingId: result.booking.id, offerId: result.booking.offerId }
      });
    }
    createNotificationSafely({
      userId: result.booking.shipperUserId,
      type: "BOOKING_CONFIRMED",
      title: "Booking confirmed",
      body: `Your shipment ${result.booking.title} has been booked.`,
      data: { bookingId: result.booking.id, offerId: result.booking.offerId }
    });
  }
  return result;
};

export const listBookings = async (
  userId: string,
  role: UserRole,
  input: ListBookingInput
): Promise<BookingList> => {
  const result =
    role === "AGENCY"
      ? await bookingRepository.findPageForAgency((await getAgencyProfile(userId)).id, input)
      : await bookingRepository.findPageForShipper(userId, input);

  return {
    bookings: result.bookings.map(toBookingSummary),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total: result.total,
      totalPages: Math.ceil(result.total / input.pageSize)
    }
  };
};

export const getBooking = async (
  userId: string,
  role: UserRole,
  bookingId: string
): Promise<BookingSummary> => {
  const booking =
    role === "AGENCY"
      ? await bookingRepository.findByIdForAgency(
          bookingId,
          (await getAgencyProfile(userId)).id
        )
      : await bookingRepository.findByIdForShipper(bookingId, userId);
  if (!booking) throw bookingNotFound();
  return toBookingSummary(booking);
};

export const updateBookingStatus = async (
  userId: string,
  role: UserRole,
  bookingId: string,
  input: UpdateBookingStatusInput
): Promise<BookingSummary> => {
  const agencyId = role === "AGENCY" ? (await getAgencyProfile(userId)).id : undefined;

  const result = await prisma.$transaction(
    async (transaction) => {
      const booking = await transaction.booking.findFirst({
        where: {
          id: bookingId,
          OR: [
            { shipperUserId: userId },
            ...(agencyId === undefined ? [] : [{ agencyId }])
          ]
        },
        include: bookingRelations
      });
      if (!booking || !isBookingParticipant(booking, userId, agencyId)) throw bookingNotFound();

      if (input.status === "IN_TRANSIT") {
        if (role !== "AGENCY" || booking.status !== "CONFIRMED") {
          throw bookingConflict("Only the assigned agency can start a confirmed booking.");
        }
      } else if (input.status === "DELIVERED") {
        if (role !== "AGENCY" || booking.status !== "IN_TRANSIT") {
          throw bookingConflict("Only the assigned agency can deliver an in-transit booking.");
        }
      } else if (input.status === "CANCELLED") {
        if (booking.status !== "CONFIRMED") {
          throw bookingConflict("Only a confirmed booking can be cancelled.");
        }
        if (booking.offer.match.availability.availableFrom <= new Date()) {
          throw bookingConflict("A booking cannot be cancelled after its availability has begun.");
        }
      }

      const updated = await transaction.booking.update({
        where: { id: booking.id },
        data: { status: input.status },
        include: bookingRelations
      });
      await transaction.shipmentEvent.create({
        data: {
          bookingId: booking.id,
          actorUserId: userId,
          type: eventTypeForStatus[input.status]
        }
      });

      if (input.status === "CANCELLED") {
        await transaction.load.update({
          where: { id: booking.loadId },
          data: { status: "OPEN" }
        });
        await transaction.truckAvailability.update({
          where: { id: booking.availabilityId },
          data: { status: "PUBLISHED" }
        });
        await transaction.offer.update({
          where: { id: booking.offerId },
          data: { status: "WITHDRAWN" }
        });
        await transaction.match.update({
          where: { id: booking.offer.matchId },
          data: { status: "ACTIVE" }
        });
      }

      const complete = await transaction.booking.findUnique({
        where: { id: updated.id },
        include: bookingRelations
      });
      if (!complete) throw bookingConflict("Booking could not be retrieved after the update.");
      return toBookingSummary(complete);
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
  );
  await invalidateCacheScope("matches");
  if (role === "AGENCY") {
    createNotificationSafely({
      userId: result.shipperUserId,
      type: "BOOKING_STATUS_CHANGED",
      title: "Shipment status updated",
      body: `${result.title} is now ${result.status.toLowerCase().replace("_", " ")}.`,
      data: { bookingId: result.id, status: result.status }
    });
  } else {
    const agency = await prisma.agency.findUnique({
      where: { id: result.agencyId },
      select: { ownerUserId: true }
    });
    if (agency) {
      createNotificationSafely({
        userId: agency.ownerUserId,
        type: "BOOKING_STATUS_CHANGED",
        title: "Booking status updated",
        body: `${result.title} is now ${result.status.toLowerCase().replace("_", " ")}.`,
        data: { bookingId: result.id, status: result.status }
      });
    }
  }
  return result;
};
