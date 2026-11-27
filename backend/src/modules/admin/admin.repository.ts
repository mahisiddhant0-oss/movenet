import { prisma } from "../../integrations/prisma/client.js";
import type {
  AgencyListInput,
  AuditLogListInput,
  BookingListInput,
  LoadListInput,
  TruckListInput,
  UserListInput
} from "./admin.types.js";

const page = <T extends { page: number; pageSize: number }>(input: T) => ({
  skip: (input.page - 1) * input.pageSize,
  take: input.pageSize
});

export const adminRepository = {
  listUsers: async (input: UserListInput) => {
    const where = {
      ...(input.role === undefined ? {} : { role: input.role }),
      ...(input.status === undefined ? {} : { status: input.status })
    };
    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        select: { id: true, fullName: true, email: true, role: true, status: true, createdAt: true },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...page(input)
      }),
      prisma.user.count({ where })
    ]);
    return { users, total };
  },

  listAgencies: async (input: AgencyListInput) => {
    const where = input.verificationStatus === undefined ? {} : { verificationStatus: input.verificationStatus };
    const [agencies, total] = await prisma.$transaction([
      prisma.agency.findMany({
        where,
        select: {
          id: true,
          businessName: true,
          contactPhone: true,
          verificationStatus: true,
          createdAt: true,
          owner: { select: { id: true, fullName: true, email: true, status: true } }
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...page(input)
      }),
      prisma.agency.count({ where })
    ]);
    return { agencies, total };
  },

  listLoads: async (input: LoadListInput) => {
    const where = input.status === undefined ? {} : { status: input.status };
    const [loads, total] = await prisma.$transaction([
      prisma.load.findMany({
        where,
        select: {
          id: true, title: true, cargoCategory: true, requiredCapacityKg: true,
          quotedBudgetPaise: true, pickupLabel: true, deliveryLabel: true, status: true,
          createdAt: true, shipper: { select: { id: true, fullName: true, email: true } }
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...page(input)
      }),
      prisma.load.count({ where })
    ]);
    return { loads, total };
  },

  listTrucks: async (input: TruckListInput) => {
    const where = input.status === undefined ? {} : { status: input.status };
    const [trucks, total] = await prisma.$transaction([
      prisma.truck.findMany({
        where,
        select: {
          id: true, registrationNumber: true, bodyType: true, capacityKg: true, status: true,
          createdAt: true, agency: { select: { id: true, businessName: true, verificationStatus: true } }
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...page(input)
      }),
      prisma.truck.count({ where })
    ]);
    return { trucks, total };
  },

  listBookings: async (input: BookingListInput) => {
    const where = input.status === undefined ? {} : { status: input.status };
    const [bookings, total] = await prisma.$transaction([
      prisma.booking.findMany({
        where,
        select: {
          id: true, status: true, createdAt: true, updatedAt: true,
          shipper: { select: { id: true, fullName: true, email: true } },
          agency: { select: { id: true, businessName: true } },
          offer: { select: { proposedPricePaise: true, currency: true, match: { select: { load: { select: { id: true, title: true } } } } } }
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...page(input)
      }),
      prisma.booking.count({ where })
    ]);
    return { bookings, total };
  },

  listAuditLogs: async (input: AuditLogListInput) => {
    const where = input.entityType === undefined ? {} : { entityType: input.entityType };
    const [auditLogs, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
        where,
        select: {
          id: true, action: true, entityType: true, entityId: true, metadata: true, createdAt: true,
          actor: { select: { id: true, fullName: true, email: true } }
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        ...page(input)
      }),
      prisma.auditLog.count({ where })
    ]);
    return { auditLogs, total };
  },

  overview: async () => {
    const [users, agencies, pendingAgencies, openLoads, activeTrucks, bookings, bookingStatuses] = await prisma.$transaction([
      prisma.user.count(),
      prisma.agency.count(),
      prisma.agency.count({ where: { verificationStatus: "PENDING" } }),
      prisma.load.count({ where: { status: "OPEN" } }),
      prisma.truck.count({ where: { status: "ACTIVE" } }),
      prisma.booking.count(),
      prisma.booking.groupBy({ by: ["status"], _count: { _all: true } })
    ]);
    return { users, agencies, pendingAgencies, openLoads, activeTrucks, bookings, bookingStatuses };
  }
};
