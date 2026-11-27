import type {
  AgencyVerificationStatus,
  BookingStatus,
  LoadStatus,
  TruckStatus,
  UserRole,
  UserStatus
} from "../../generated/prisma/client.js";

export type PageInput = { page: number; pageSize: number };
export type UserListInput = PageInput & { role?: UserRole | undefined; status?: UserStatus | undefined };
export type AgencyListInput = PageInput & { verificationStatus?: AgencyVerificationStatus | undefined };
export type LoadListInput = PageInput & { status?: LoadStatus | undefined };
export type TruckListInput = PageInput & { status?: TruckStatus | undefined };
export type BookingListInput = PageInput & { status?: BookingStatus | undefined };
export type AuditLogListInput = PageInput & { entityType?: string | undefined };

export type Pagination = PageInput & { total: number; totalPages: number };
