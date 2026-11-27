import { Prisma } from "../../generated/prisma/client.js";
import { env } from "../../config/env.js";
import { getAgencyProfile } from "../agencies/agency.service.js";
import { invalidateCacheScope } from "../../integrations/redis/cache.js";
import { createNotificationSafely } from "../notifications/notification.service.js";
import {
  isPrismaUniqueConstraintViolation
} from "../../shared/database/prisma-errors.js";
import { AppError } from "../../shared/errors/app-error.js";
import { offerRepository } from "./offer.repository.js";
import type {
  CreateOfferInput,
  ListOfferInput,
  OfferList,
  OfferSummary,
  UpdateOfferInput
} from "./offer.types.js";

type OfferWithMatch = Prisma.OfferGetPayload<{
  include: { match: { include: { load: true; availability: true } } };
}>;

const offerNotFound = (): AppError =>
  new AppError({ code: "OFFER_NOT_FOUND", message: "Offer not found.", statusCode: 404 });
const offerConflict = (message: string): AppError =>
  new AppError({ code: "OFFER_CONFLICT", message, statusCode: 409 });

const offerMatchConstraint = new Set(["offers_match_agency_unique"]);

const toOfferSummary = (offer: OfferWithMatch): OfferSummary => ({
  id: offer.id,
  matchId: offer.matchId,
  proposedPricePaise: offer.proposedPricePaise,
  currency: offer.currency,
  expiresAt: offer.expiresAt,
  status: offer.status,
  createdAt: offer.createdAt,
  updatedAt: offer.updatedAt,
  loadId: offer.match.loadId,
  availabilityId: offer.match.availabilityId,
  title: offer.match.load.title,
  pickupLabel: offer.match.load.pickupLabel,
  deliveryLabel: offer.match.load.deliveryLabel,
  scoreBps: offer.match.scoreBps,
  isMockRoute: offer.match.isMockRoute
});

const expirePastOffers = async (): Promise<void> => {
  await offerRepository.expirePastPendingOffers();
};

export const createOffer = async (
  ownerUserId: string,
  input: CreateOfferInput
): Promise<OfferSummary> => {
  const agencyId = (await getAgencyProfile(ownerUserId)).id;
  const match = await offerRepository.findMatchForAgency(input.matchId, agencyId);

  if (!match) throw offerNotFound();
  if (match.status !== "ACTIVE" || match.load.status !== "OPEN" || match.availability.status !== "PUBLISHED") {
    throw offerConflict("Only an active match with open load and published availability can receive an offer.");
  }
  if (match.isMockRoute && env.NODE_ENV === "production") {
    throw offerConflict("An offer cannot be created from a development mock route estimate in production.");
  }

  try {
    const offer = await offerRepository.create(agencyId, input);
    await invalidateCacheScope("matches");
    createNotificationSafely({
      userId: offer.match.load.shipperUserId,
      type: "OFFER_RECEIVED",
      title: "New transport offer received",
      body: `A transport agency sent an offer for ${offer.match.load.title}.`,
      data: { offerId: offer.id, loadId: offer.match.loadId }
    });
    return toOfferSummary(offer);
  } catch (error) {
    if (isPrismaUniqueConstraintViolation(error, offerMatchConstraint)) {
      throw offerConflict("This agency has already created an offer for the selected match.");
    }
    throw error;
  }
};

export const updateOfferForAgency = async (
  ownerUserId: string,
  offerId: string,
  input: UpdateOfferInput
): Promise<OfferSummary> => {
  if (input.status !== "WITHDRAWN") {
    throw new AppError({
      code: "ACCESS_DENIED",
      message: "Agencies can only withdraw their own offers.",
      statusCode: 403
    });
  }

  const agencyId = (await getAgencyProfile(ownerUserId)).id;
  const offer = await offerRepository.findByIdForAgency(offerId, agencyId);
  if (!offer) throw offerNotFound();
  if (offer.status !== "PENDING") throw offerConflict("Only pending offers can be withdrawn.");

  const updated = await offerRepository.updateStatus(offerId, input.status);
  await invalidateCacheScope("matches");
  createNotificationSafely({
    userId: updated.match.load.shipperUserId,
    type: "OFFER_STATUS_CHANGED",
    title: "Transport offer withdrawn",
    body: `An offer for ${updated.match.load.title} was withdrawn by the transport agency.`,
    data: { offerId: updated.id, loadId: updated.match.loadId }
  });
  return toOfferSummary(updated);
};

export const updateOfferForShipper = async (
  shipperUserId: string,
  offerId: string,
  input: UpdateOfferInput
): Promise<OfferSummary> => {
  if (input.status !== "REJECTED") {
    throw new AppError({
      code: "ACCESS_DENIED",
      message: "Shippers can only reject offers through this endpoint.",
      statusCode: 403
    });
  }

  const offer = await offerRepository.findByIdForShipper(offerId, shipperUserId);
  if (!offer) throw offerNotFound();
  if (offer.status !== "PENDING") throw offerConflict("Only pending offers can be rejected.");

  const updated = await offerRepository.updateStatus(offerId, input.status);
  await invalidateCacheScope("matches");
  return toOfferSummary(updated);
};

export const listAgencyOffers = async (
  ownerUserId: string,
  input: ListOfferInput
): Promise<OfferList> => {
  await expirePastOffers();
  const agencyId = (await getAgencyProfile(ownerUserId)).id;
  const { offers, total } = await offerRepository.findPageForAgency(agencyId, input);
  return {
    offers: offers.map(toOfferSummary),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total,
      totalPages: Math.ceil(total / input.pageSize)
    }
  };
};

export const listShipperOffers = async (
  shipperUserId: string,
  input: ListOfferInput
): Promise<OfferList> => {
  await expirePastOffers();
  const { offers, total } = await offerRepository.findPageForShipper(shipperUserId, input);
  return {
    offers: offers.map(toOfferSummary),
    pagination: {
      page: input.page,
      pageSize: input.pageSize,
      total,
      totalPages: Math.ceil(total / input.pageSize)
    }
  };
};
