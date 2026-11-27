import { Prisma, type Load, type TruckAvailability } from "../../generated/prisma/client.js";
import { postgresPool } from "../../integrations/postgres/client.js";
import { prisma } from "../../integrations/prisma/client.js";
import type { EvaluatedMatch } from "./matching.types.js";

export type AvailabilityWithTruck = Prisma.TruckAvailabilityGetPayload<
  { include: { truck: true } }
>;

type CandidateIdRow = { id: string };

export const matchingRepository = {
  findAvailabilityWithTruckForAgency: (
    availabilityId: string,
    agencyId: string
  ): Promise<AvailabilityWithTruck | null> =>
    prisma.truckAvailability.findFirst({
      where: { id: availabilityId, agencyId },
      include: { truck: true }
    }),

  findOpenSpatialCandidateIds: async (
    availability: TruckAvailability,
    pickupDistanceKm: number,
    deliveryDistanceKm: number
  ): Promise<string[]> => {
    if (
      availability.originLatitude === null ||
      availability.originLongitude === null ||
      availability.destinationLatitude === null ||
      availability.destinationLongitude === null
    ) {
      return [];
    }

    const result = await postgresPool.query<CandidateIdRow>(
      `SELECT id
       FROM loads
       WHERE status = 'OPEN'
         AND pickup_geography IS NOT NULL
         AND delivery_geography IS NOT NULL
         AND ST_DWithin(
           pickup_geography,
           ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
           $3
         )
         AND ST_DWithin(
           delivery_geography,
           ST_SetSRID(ST_MakePoint($4, $5), 4326)::geography,
           $6
         )
       ORDER BY pickup_geography <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography
       LIMIT 100`,
      [
        Number(availability.originLongitude),
        Number(availability.originLatitude),
        pickupDistanceKm * 1_000,
        Number(availability.destinationLongitude),
        Number(availability.destinationLatitude),
        deliveryDistanceKm * 1_000
      ]
    );

    return result.rows.map((row) => row.id);
  },

  findOpenLoadsByIds: (ids: string[]): Promise<Load[]> =>
    ids.length === 0
      ? Promise.resolve([])
      : prisma.load.findMany({
          where: { id: { in: ids }, status: "OPEN" }
        }),

  markActiveMatchesStale: (availabilityId: string): Promise<Prisma.BatchPayload> =>
    prisma.match.updateMany({
      where: { availabilityId, status: "ACTIVE" },
      data: { status: "STALE" }
    }),

  upsertEvaluatedMatch: (
    availabilityId: string,
    evaluated: EvaluatedMatch
  ) => {
    const { explanation, load, status } = evaluated;
    const data = {
      status,
      routeCompatibilityBps: explanation.routeCompatibilityBps,
      profitabilityBps: explanation.profitabilityBps,
      timeCompatibilityBps: explanation.timeCompatibilityBps,
      capacityUtilizationBps: explanation.capacityUtilizationBps,
      scoreBps: explanation.scoreBps,
      estimatedDetourMeters: explanation.estimatedDetourMeters,
      estimatedDetourSeconds: explanation.estimatedDetourSeconds,
      estimatedProfitabilityPaise: explanation.estimatedProfitabilityPaise,
      explanation: explanation as Prisma.InputJsonValue,
      mapsProvider: explanation.mapsProvider,
      isMockRoute: explanation.isMockRoute
    };

    return prisma.match.upsert({
      where: {
        loadId_availabilityId: {
          loadId: load.id,
          availabilityId
        }
      },
      create: { loadId: load.id, availabilityId, ...data },
      update: data
    });
  },

  findMatchesForAvailability: (availabilityId: string, agencyId: string) =>
    prisma.match.findMany({
      where: {
        availabilityId,
        availability: { agencyId },
        status: { in: ["ACTIVE", "OFFERED", "BOOKED"] }
      },
      include: { load: true },
      orderBy: [{ scoreBps: "desc" }, { updatedAt: "desc" }]
    }),

  findMatchesForLoad: (loadId: string, shipperUserId: string) =>
    prisma.match.findMany({
      where: {
        loadId,
        load: { shipperUserId },
        status: { in: ["ACTIVE", "OFFERED", "BOOKED"] }
      },
      include: {
        availability: {
          include: { truck: true }
        }
      },
      orderBy: [{ scoreBps: "desc" }, { updatedAt: "desc" }]
    })
};
