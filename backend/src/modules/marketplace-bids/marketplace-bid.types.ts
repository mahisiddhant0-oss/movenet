import type { MarketplaceBid, MarketplaceBidStatus } from "../../generated/prisma/client.js";

export type CreateMarketplaceBidInput = {
  estimatedDeliveryAt: Date;
  loadId: string;
  message?: string | undefined;
  proposedPickupAt: Date;
  proposedPricePaise: number;
  truckRegistration: string;
  truckType: string;
  driverName: string;
};

export type MarketplaceBidListInput = { page: number; pageSize: number };

export type MarketplaceBidSummary = Pick<
  MarketplaceBid,
  | "createdAt"
  | "driverName"
  | "estimatedDeliveryAt"
  | "id"
  | "loadId"
  | "message"
  | "proposedPickupAt"
  | "proposedPricePaise"
  | "status"
  | "truckRegistration"
  | "truckType"
  | "updatedAt"
> & {
  agencyName: string;
  deliveryLabel: string;
  pickupLabel: string;
  quotedBudgetPaise: number | null;
};

export type MarketplaceBidList = {
  bids: MarketplaceBidSummary[];
  pagination: { page: number; pageSize: number; total: number; totalPages: number };
};

export const toMarketplaceBidSummary = (
  bid: MarketplaceBid & { agency: { businessName: string }; load: { deliveryLabel: string; pickupLabel: string; quotedBudgetPaise: number | null } }
): MarketplaceBidSummary => ({
  id: bid.id,
  loadId: bid.loadId,
  proposedPricePaise: bid.proposedPricePaise,
  truckRegistration: bid.truckRegistration,
  truckType: bid.truckType,
  driverName: bid.driverName,
  proposedPickupAt: bid.proposedPickupAt,
  estimatedDeliveryAt: bid.estimatedDeliveryAt,
  message: bid.message,
  status: bid.status as MarketplaceBidStatus,
  createdAt: bid.createdAt,
  updatedAt: bid.updatedAt,
  agencyName: bid.agency.businessName,
  pickupLabel: bid.load.pickupLabel,
  deliveryLabel: bid.load.deliveryLabel,
  quotedBudgetPaise: bid.load.quotedBudgetPaise
});
