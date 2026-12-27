import type { Load } from "../../generated/prisma/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type { CreateLoadInput, ListLoadInput, UpdateLoadInput } from "./load.types.js";

const dataFor = (input: CreateLoadInput | UpdateLoadInput) => ({
  ...(input.title === undefined ? {} : { title: input.title }),
  ...(input.cargoDescription === undefined ? {} : { cargoDescription: input.cargoDescription }),
  ...(input.cargoCategory === undefined ? {} : { cargoCategory: input.cargoCategory }),
  ...(input.quotedBudgetPaise === undefined ? {} : { quotedBudgetPaise: input.quotedBudgetPaise }),
  ...(input.requiredCapacityKg === undefined ? {} : { requiredCapacityKg: input.requiredCapacityKg }),
  ...(input.pickupLabel === undefined ? {} : { pickupLabel: input.pickupLabel }),
  ...(input.pickupCity === undefined ? {} : { pickupCity: input.pickupCity }),
  ...(input.pickupState === undefined ? {} : { pickupState: input.pickupState }),
  ...(input.pickupAddressLine === undefined ? {} : { pickupAddressLine: input.pickupAddressLine }),
  ...(input.pickupPincode === undefined ? {} : { pickupPincode: input.pickupPincode }),
  ...(input.pickupCoordinates === undefined ? {} : { pickupLatitude: input.pickupCoordinates.latitude, pickupLongitude: input.pickupCoordinates.longitude }),
  ...(input.deliveryLabel === undefined ? {} : { deliveryLabel: input.deliveryLabel }),
  ...(input.deliveryCity === undefined ? {} : { deliveryCity: input.deliveryCity }),
  ...(input.deliveryState === undefined ? {} : { deliveryState: input.deliveryState }),
  ...(input.deliveryAddressLine === undefined ? {} : { deliveryAddressLine: input.deliveryAddressLine }),
  ...(input.deliveryPincode === undefined ? {} : { deliveryPincode: input.deliveryPincode }),
  ...(input.deliveryCoordinates === undefined ? {} : { deliveryLatitude: input.deliveryCoordinates.latitude, deliveryLongitude: input.deliveryCoordinates.longitude }),
  ...(input.pickupWindowStart === undefined ? {} : { pickupWindowStart: input.pickupWindowStart }),
  ...(input.pickupWindowEnd === undefined ? {} : { pickupWindowEnd: input.pickupWindowEnd }),
  ...(input.deliveryWindowStart === undefined ? {} : { deliveryWindowStart: input.deliveryWindowStart }),
  ...(input.deliveryWindowEnd === undefined ? {} : { deliveryWindowEnd: input.deliveryWindowEnd }),
  ...("status" in input && input.status !== undefined ? { status: input.status } : {})
});
export const loadRepository = {
  create: (shipperUserId: string, input: CreateLoadInput): Promise<Load> => prisma.load.create({ data: {
    shipperUserId,
    title: input.title,
    cargoDescription: input.cargoDescription,
    cargoCategory: input.cargoCategory,
    quotedBudgetPaise: input.quotedBudgetPaise ?? null,
    requiredCapacityKg: input.requiredCapacityKg,
    pickupLabel: input.pickupLabel,
    pickupCity: input.pickupCity,
    pickupState: input.pickupState,
    pickupAddressLine: input.pickupAddressLine,
    pickupPincode: input.pickupPincode,
    pickupLatitude: input.pickupCoordinates?.latitude ?? null,
    pickupLongitude: input.pickupCoordinates?.longitude ?? null,
    deliveryLabel: input.deliveryLabel,
    deliveryCity: input.deliveryCity,
    deliveryState: input.deliveryState,
    deliveryAddressLine: input.deliveryAddressLine,
    deliveryPincode: input.deliveryPincode,
    deliveryLatitude: input.deliveryCoordinates?.latitude ?? null,
    deliveryLongitude: input.deliveryCoordinates?.longitude ?? null,
    pickupWindowStart: input.pickupWindowStart,
    pickupWindowEnd: input.pickupWindowEnd,
    deliveryWindowStart: input.deliveryWindowStart,
    deliveryWindowEnd: input.deliveryWindowEnd
  } }),
  findByIdAndShipperId: (id: string, shipperUserId: string): Promise<Load | null> => prisma.load.findFirst({ where: { id, shipperUserId } }),
  findPageByShipperId: async (shipperUserId: string, input: ListLoadInput) => { const where = { shipperUserId, ...(input.status === undefined ? {} : { status: input.status }) }; const [loads, total] = await prisma.$transaction([prisma.load.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "asc" }], skip: (input.page - 1) * input.pageSize, take: input.pageSize }), prisma.load.count({ where })]); return { loads, total }; },
  findOpenMarketplacePage: async (input: ListLoadInput) => {
    const where = { status: "OPEN" as const };
    const [loads, total] = await prisma.$transaction([
      prisma.load.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
        skip: (input.page - 1) * input.pageSize,
        take: input.pageSize
      }),
      prisma.load.count({ where })
    ]);
    return { loads, total };
  },
  update: (load: Load, input: UpdateLoadInput): Promise<Load> => prisma.load.update({ where: { id: load.id }, data: dataFor(input) })
};
