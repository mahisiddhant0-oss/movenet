import type { Agency } from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type {
  CreateAgencyProfileInput,
  UpdateAgencyProfileInput
} from "./agency.types.js";

export const agencyRepository = {
  create: async (
    ownerUserId: string,
    input: CreateAgencyProfileInput
  ): Promise<Agency> =>
    prisma.agency.create({
      data: {
        ownerUserId,
        businessName: input.businessName,
        contactPhone: input.contactPhone,
        ...(input.description === undefined
          ? {}
          : { description: input.description })
      }
    }),

  findByOwnerUserId: async (ownerUserId: string): Promise<Agency | null> =>
    prisma.agency.findUnique({ where: { ownerUserId } }),

  updateByOwnerUserId: async (
    ownerUserId: string,
    input: UpdateAgencyProfileInput
  ): Promise<Agency> =>
    prisma.agency.update({
      where: { ownerUserId },
      data: {
        ...(input.businessName === undefined
          ? {}
          : { businessName: input.businessName }),
        ...(input.contactPhone === undefined
          ? {}
          : { contactPhone: input.contactPhone }),
        ...(input.description === undefined
          ? {}
          : { description: input.description })
      }
    })
};
