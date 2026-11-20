import type { Driver } from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type {
  CreateDriverInput,
  ListDriversInput,
  UpdateDriverInput
} from "./driver.types.js";

export const driverRepository = {
  create: async (agencyId: string, input: CreateDriverInput): Promise<Driver> =>
    prisma.driver.create({
      data: {
        agencyId,
        fullName: input.fullName,
        phone: input.phone,
        licenseNumber: input.licenseNumber,
        licenseExpiresAt: input.licenseExpiresAt
      }
    }),

  findByIdAndAgencyId: async (
    driverId: string,
    agencyId: string
  ): Promise<Driver | null> =>
    prisma.driver.findFirst({
      where: { id: driverId, agencyId }
    }),

  findPageByAgencyId: async (
    agencyId: string,
    input: ListDriversInput
  ): Promise<{ drivers: Driver[]; total: number }> => {
    const where = {
      agencyId,
      ...(input.status === undefined ? {} : { status: input.status })
    };

    const [drivers, total] = await prisma.$transaction([
      prisma.driver.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.driver.count({ where })
    ]);

    return { drivers, total };
  },

  updateByIdAndAgencyId: async (
    driverId: string,
    agencyId: string,
    input: UpdateDriverInput
  ): Promise<Driver | null> =>
    prisma.$transaction(async (transaction) => {
      const updateResult = await transaction.driver.updateMany({
        where: { id: driverId, agencyId },
        data: {
          ...(input.fullName === undefined ? {} : { fullName: input.fullName }),
          ...(input.phone === undefined ? {} : { phone: input.phone }),
          ...(input.licenseNumber === undefined
            ? {}
            : { licenseNumber: input.licenseNumber }),
          ...(input.licenseExpiresAt === undefined
            ? {}
            : { licenseExpiresAt: input.licenseExpiresAt }),
          ...(input.status === undefined ? {} : { status: input.status })
        }
      });

      if (updateResult.count !== 1) {
        return null;
      }

      return transaction.driver.findUniqueOrThrow({ where: { id: driverId } });
    })
};
