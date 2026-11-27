import { prisma } from "../../integrations/prisma/client.js";
import type { CreateOfferInput, ListOfferInput } from "./offer.types.js";

export const offerRepository = {
  expirePastPendingOffers: (): Promise<{ count: number }> =>
    prisma.offer.updateMany({
      where: { status: "PENDING", expiresAt: { lte: new Date() } },
      data: { status: "EXPIRED" }
    }),

  findMatchForAgency: (matchId: string, agencyId: string) =>
    prisma.match.findFirst({
      where: { id: matchId, availability: { agencyId } },
      include: { load: true, availability: true }
    }),

  create: (agencyId: string, input: CreateOfferInput) =>
    prisma.$transaction(async (transaction) => {
      const offer = await transaction.offer.create({
        data: {
          matchId: input.matchId,
          agencyId,
          proposedPricePaise: input.proposedPricePaise,
          expiresAt: input.expiresAt
        },
        include: { match: { include: { load: true, availability: true } } }
      });
      await transaction.match.update({
        where: { id: input.matchId },
        data: { status: "OFFERED" }
      });
      return offer;
    }),

  findByIdForAgency: (offerId: string, agencyId: string) =>
    prisma.offer.findFirst({
      where: { id: offerId, agencyId },
      include: { match: { include: { load: true, availability: true } } }
    }),

  findByIdForShipper: (offerId: string, shipperUserId: string) =>
    prisma.offer.findFirst({
      where: { id: offerId, match: { load: { shipperUserId } } },
      include: { match: { include: { load: true, availability: true } } }
    }),

  updateStatus: (offerId: string, status: "REJECTED" | "WITHDRAWN") =>
    prisma.$transaction(async (transaction) => {
      const offer = await transaction.offer.update({
        where: { id: offerId },
        data: { status },
        include: { match: { include: { load: true, availability: true } } }
      });
      await transaction.match.update({
        where: { id: offer.matchId },
        data: { status: "ACTIVE" }
      });
      return offer;
    }),

  findPageForAgency: async (agencyId: string, input: ListOfferInput) => {
    const where = { agencyId, ...(input.status === undefined ? {} : { status: input.status }) };
    const [offers, total] = await prisma.$transaction([
      prisma.offer.findMany({
        where,
        include: { match: { include: { load: true, availability: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.offer.count({ where })
    ]);
    return { offers, total };
  },

  findPageForShipper: async (shipperUserId: string, input: ListOfferInput) => {
    const where = {
      match: { load: { shipperUserId } },
      ...(input.status === undefined ? {} : { status: input.status })
    };
    const [offers, total] = await prisma.$transaction([
      prisma.offer.findMany({
        where,
        include: { match: { include: { load: true, availability: true } } },
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.offer.count({ where })
    ]);
    return { offers, total };
  }
};
