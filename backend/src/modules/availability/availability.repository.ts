import type { TruckAvailability } from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type {
  CreateAvailabilityInput,
  ListAvailabilityInput,
  UpdateAvailabilityInput
} from "./availability.types.js";

export const availabilityRepository = {
  create: (agencyId: string, input: CreateAvailabilityInput): Promise<TruckAvailability> =>
    prisma.truckAvailability.create({
      data: {
        agencyId,
        truckId: input.truckId,
        originLabel: input.originLabel,
        destinationLabel: input.destinationLabel,
        availableFrom: input.availableFrom,
        availableUntil: input.availableUntil,
        ...(input.driverId === undefined ? {} : { driverId: input.driverId })
      }
    }),
  findByIdAndAgencyId: (id: string, agencyId: string): Promise<TruckAvailability | null> =>
    prisma.truckAvailability.findFirst({ where: { id, agencyId } }),
  findPageByAgencyId: async (agencyId: string, input: ListAvailabilityInput) => {
    const where = { agencyId, ...(input.status === undefined ? {} : { status: input.status }) };
    const [availabilities, total] = await prisma.$transaction([
      prisma.truckAvailability.findMany({
        where,
        orderBy: [{ availableFrom: "asc" }, { id: "asc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.truckAvailability.count({ where })
    ]);
    return { availabilities, total };
  },
  update: async (
    availability: TruckAvailability,
    input: UpdateAvailabilityInput
  ): Promise<TruckAvailability> =>
    prisma.truckAvailability.update({
      where: { id: availability.id },
      data: {
        ...(input.driverId === undefined ? {} : { driverId: input.driverId }),
        ...(input.originLabel === undefined ? {} : { originLabel: input.originLabel }),
        ...(input.destinationLabel === undefined ? {} : { destinationLabel: input.destinationLabel }),
        ...(input.availableFrom === undefined ? {} : { availableFrom: input.availableFrom }),
        ...(input.availableUntil === undefined ? {} : { availableUntil: input.availableUntil }),
        ...(input.status === undefined ? {} : { status: input.status })
      }
    })
};
