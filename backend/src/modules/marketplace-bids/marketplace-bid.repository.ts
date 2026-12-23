import { prisma } from "../../integrations/prisma/client.js";
import type { CreateMarketplaceBidInput, MarketplaceBidListInput } from "./marketplace-bid.types.js";

const include = { agency: { select: { businessName: true } }, load: { select: { deliveryLabel: true, pickupLabel: true, quotedBudgetPaise: true } } } as const;

export const marketplaceBidRepository = {
  create: (agencyId: string, input: CreateMarketplaceBidInput) => prisma.marketplaceBid.create({ data: { ...input, agencyId, message: input.message ?? "" }, include }),
  findOpenLoad: (loadId: string) => prisma.load.findFirst({ where: { id: loadId, status: "OPEN" }, select: { id: true } }),
  listForAgency: async (agencyId: string, input: MarketplaceBidListInput) => {
    const where = { agencyId };
    const [bids, total] = await prisma.$transaction([prisma.marketplaceBid.findMany({ where, include, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }), prisma.marketplaceBid.count({ where })]);
    return { bids, total };
  },
  listForShipper: async (shipperUserId: string, input: MarketplaceBidListInput) => {
    // A shipper's received-bids queue is actionable work only. Rejected or
    // withdrawn proposals stay in the agency's history, but never resurface
    // in this queue during polling.
    const where = { load: { shipperUserId }, status: "PENDING" as const };
    const [bids, total] = await prisma.$transaction([prisma.marketplaceBid.findMany({ where, include, orderBy: { createdAt: "desc" }, skip: (input.page - 1) * input.pageSize, take: input.pageSize }), prisma.marketplaceBid.count({ where })]);
    return { bids, total };
  },
  rejectForShipper: async (shipperUserId: string, bidId: string) =>
    prisma.marketplaceBid.updateMany({
      where: { id: bidId, status: "PENDING", load: { shipperUserId } },
      data: { status: "REJECTED" }
    })
};
