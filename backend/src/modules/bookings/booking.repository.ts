import { prisma } from "../../integrations/prisma/client.js";
import type { ListBookingInput } from "./booking.types.js";

const bookingInclude = {
  offer: { include: { match: { include: { load: true, availability: true } } } },
  events: { include: { actor: true }, orderBy: { createdAt: "asc" as const } }
};

export const bookingRepository = {
  findPageForShipper: async (shipperUserId: string, input: ListBookingInput) => {
    const where = {
      shipperUserId,
      ...(input.status === undefined ? {} : { status: input.status })
    };
    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: bookingInclude,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.booking.count({ where })
    ]);
    return { bookings, total };
  },

  findPageForAgency: async (agencyId: string, input: ListBookingInput) => {
    const where = {
      agencyId,
      ...(input.status === undefined ? {} : { status: input.status })
    };
    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        include: bookingInclude,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.booking.count({ where })
    ]);
    return { bookings, total };
  },

  findByIdForShipper: (bookingId: string, shipperUserId: string) =>
    prisma.booking.findFirst({
      where: { id: bookingId, shipperUserId },
      include: bookingInclude
    }),

  findByIdForAgency: (bookingId: string, agencyId: string) =>
    prisma.booking.findFirst({
      where: { id: bookingId, agencyId },
      include: bookingInclude
    })
};
