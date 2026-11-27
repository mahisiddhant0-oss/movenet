import { prisma } from "../../integrations/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import { createNotificationSafely } from "../notifications/notification.service.js";
import { adminRepository } from "./admin.repository.js";
import type {
  AgencyListInput,
  AuditLogListInput,
  BookingListInput,
  LoadListInput,
  PageInput,
  TruckListInput,
  UserListInput
} from "./admin.types.js";

const pagination = (input: PageInput, total: number) => ({
  page: input.page,
  pageSize: input.pageSize,
  total,
  totalPages: Math.ceil(total / input.pageSize)
});

const adminNotFound = (resource: string): AppError =>
  new AppError({ code: "ACCESS_DENIED", message: `${resource} was not found.`, statusCode: 404 });

export const listPlatformUsers = async (input: UserListInput) => {
  const result = await adminRepository.listUsers(input);
  return { users: result.users, pagination: pagination(input, result.total) };
};

export const listPlatformAgencies = async (input: AgencyListInput) => {
  const result = await adminRepository.listAgencies(input);
  return { agencies: result.agencies, pagination: pagination(input, result.total) };
};

export const listPlatformLoads = async (input: LoadListInput) => {
  const result = await adminRepository.listLoads(input);
  return { loads: result.loads, pagination: pagination(input, result.total) };
};

export const listPlatformTrucks = async (input: TruckListInput) => {
  const result = await adminRepository.listTrucks(input);
  return { trucks: result.trucks, pagination: pagination(input, result.total) };
};

export const listPlatformBookings = async (input: BookingListInput) => {
  const result = await adminRepository.listBookings(input);
  return { bookings: result.bookings, pagination: pagination(input, result.total) };
};

export const listPlatformAuditLogs = async (input: AuditLogListInput) => {
  const result = await adminRepository.listAuditLogs(input);
  return { auditLogs: result.auditLogs, pagination: pagination(input, result.total) };
};

export const getPlatformOverview = () => adminRepository.overview();

export const updateUserStatus = async (
  adminUserId: string,
  targetUserId: string,
  status: "ACTIVE" | "SUSPENDED"
) => {
  if (adminUserId === targetUserId) {
    throw new AppError({
      code: "ACCESS_DENIED",
      message: "Administrators cannot change their own account status.",
      statusCode: 403
    });
  }

  const user = await prisma.$transaction(async (transaction) => {
    const existing = await transaction.user.findUnique({
      where: { id: targetUserId },
      select: { id: true, fullName: true, status: true }
    });
    if (!existing) throw adminNotFound("User");
    const updated = await transaction.user.update({
      where: { id: targetUserId },
      data: { status },
      select: { id: true, fullName: true, status: true }
    });
    await transaction.auditLog.create({
      data: {
        actorUserId: adminUserId,
        action: "USER_STATUS_UPDATED",
        entityType: "USER",
        entityId: targetUserId,
        metadata: { from: existing.status, to: status }
      }
    });
    return updated;
  });

  createNotificationSafely({
    userId: user.id,
    type: "ACCOUNT_STATUS_UPDATED",
    title: "Account status updated",
    body: `Your MoveNet account is now ${user.status.toLowerCase()}.`,
    data: { status: user.status }
  });
  return user;
};

export const updateAgencyVerification = async (
  adminUserId: string,
  agencyId: string,
  verificationStatus: "VERIFIED" | "REJECTED"
) => {
  const agency = await prisma.$transaction(async (transaction) => {
    const existing = await transaction.agency.findUnique({
      where: { id: agencyId },
      select: { id: true, businessName: true, verificationStatus: true, ownerUserId: true }
    });
    if (!existing) throw adminNotFound("Agency");
    const updated = await transaction.agency.update({
      where: { id: agencyId },
      data: { verificationStatus },
      select: { id: true, businessName: true, verificationStatus: true, ownerUserId: true }
    });
    await transaction.auditLog.create({
      data: {
        actorUserId: adminUserId,
        action: "AGENCY_VERIFICATION_UPDATED",
        entityType: "AGENCY",
        entityId: agencyId,
        metadata: { from: existing.verificationStatus, to: verificationStatus }
      }
    });
    return updated;
  });

  createNotificationSafely({
    userId: agency.ownerUserId,
    type: "AGENCY_VERIFICATION_UPDATED",
    title: "Agency verification updated",
    body: `${agency.businessName} is now ${agency.verificationStatus.toLowerCase()}.`,
    data: { agencyId: agency.id, verificationStatus: agency.verificationStatus }
  });
  return agency;
};
