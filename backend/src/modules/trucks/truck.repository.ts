import type { Truck } from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type {
  CreateTruckInput,
  ListTrucksInput,
  UpdateTruckInput
} from "./truck.types.js";

export const truckRepository = {
  create: async (agencyId: string, input: CreateTruckInput): Promise<Truck> =>
    prisma.truck.create({
      data: {
        agencyId,
        registrationNumber: input.registrationNumber,
        bodyType: input.bodyType,
        capacityKg: input.capacityKg
      }
    }),

  findByIdAndAgencyId: async (
    truckId: string,
    agencyId: string
  ): Promise<Truck | null> =>
    prisma.truck.findFirst({
      where: { id: truckId, agencyId }
    }),

  findPageByAgencyId: async (
    agencyId: string,
    input: ListTrucksInput
  ): Promise<{ total: number; trucks: Truck[] }> => {
    const where = {
      agencyId,
      ...(input.status === undefined ? {} : { status: input.status })
    };

    const [trucks, total] = await prisma.$transaction([
      prisma.truck.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.truck.count({ where })
    ]);

    return { trucks, total };
  },

  updateByIdAndAgencyId: async (
    truckId: string,
    agencyId: string,
    input: UpdateTruckInput
  ): Promise<Truck | null> =>
    prisma.$transaction(async (transaction) => {
      const updateResult = await transaction.truck.updateMany({
        where: { id: truckId, agencyId },
        data: {
          ...(input.registrationNumber === undefined
            ? {}
            : { registrationNumber: input.registrationNumber }),
          ...(input.bodyType === undefined ? {} : { bodyType: input.bodyType }),
          ...(input.capacityKg === undefined ? {} : { capacityKg: input.capacityKg }),
          ...(input.status === undefined ? {} : { status: input.status })
        }
      });

      if (updateResult.count !== 1) {
        return null;
      }

      return transaction.truck.findUniqueOrThrow({ where: { id: truckId } });
    })
};
