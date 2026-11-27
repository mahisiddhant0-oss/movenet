import type { Offer, OfferStatus } from "../../generated/prisma/client.js";

export type CreateOfferInput = {
  expiresAt: Date;
  matchId: string;
  proposedPricePaise: number;
};

export type UpdateOfferInput = {
  status: "REJECTED" | "WITHDRAWN";
};

export type ListOfferInput = {
  page: number;
  pageSize: number;
  status?: OfferStatus | undefined;
};

export type OfferSummary = Pick<
  Offer,
  | "createdAt"
  | "currency"
  | "expiresAt"
  | "id"
  | "matchId"
  | "proposedPricePaise"
  | "status"
  | "updatedAt"
> & {
  availabilityId: string;
  deliveryLabel: string;
  isMockRoute: boolean;
  loadId: string;
  pickupLabel: string;
  scoreBps: number;
  title: string;
};

export type OfferList = {
  offers: OfferSummary[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
};
