import { z } from "zod";

import { AppError } from "../../shared/errors/app-error.js";
import type {
  AgencyListInput, AuditLogListInput, BookingListInput, LoadListInput, TruckListInput, UserListInput
} from "./admin.types.js";

const pagination = {
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20)
};
const idSchema = z.object({ userId: z.string().uuid() }).strict();
const agencyIdSchema = z.object({ agencyId: z.string().uuid() }).strict();
const userListSchema = z.object({ ...pagination, role: z.enum(["shipper", "agency", "admin"]).transform((value) => value.toUpperCase() as UserListInput["role"]).optional(), status: z.enum(["active", "suspended"]).transform((value) => value.toUpperCase() as UserListInput["status"]).optional() }).strict();
const agencyListSchema = z.object({ ...pagination, verificationStatus: z.enum(["pending", "verified", "rejected"]).transform((value) => value.toUpperCase() as AgencyListInput["verificationStatus"]).optional() }).strict();
const loadListSchema = z.object({ ...pagination, status: z.enum(["open", "booked", "cancelled"]).transform((value) => value.toUpperCase() as LoadListInput["status"]).optional() }).strict();
const truckListSchema = z.object({ ...pagination, status: z.enum(["active", "inactive", "maintenance", "retired"]).transform((value) => value.toUpperCase() as TruckListInput["status"]).optional() }).strict();
const bookingListSchema = z.object({ ...pagination, status: z.enum(["confirmed", "in_transit", "delivered", "cancelled"]).transform((value) => value.toUpperCase() as BookingListInput["status"]).optional() }).strict();
const auditListSchema = z.object({ ...pagination, entityType: z.string().trim().min(1).max(80).optional() }).strict();
const statusSchema = z.object({ status: z.enum(["active", "suspended"]).transform((value) => value.toUpperCase() as "ACTIVE" | "SUSPENDED") }).strict();
const verificationSchema = z.object({ verificationStatus: z.enum(["verified", "rejected"]).transform((value) => value.toUpperCase() as "VERIFIED" | "REJECTED") }).strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError({ code: "VALIDATION_ERROR", message: "The administration request is invalid.", statusCode: 400 });
};

export const parseUserId = (value: unknown): string => parse(idSchema, value).userId;
export const parseAgencyId = (value: unknown): string => parse(agencyIdSchema, value).agencyId;
export const parseUserList = (value: unknown): UserListInput => parse(userListSchema, value);
export const parseAgencyList = (value: unknown): AgencyListInput => parse(agencyListSchema, value);
export const parseLoadList = (value: unknown): LoadListInput => parse(loadListSchema, value);
export const parseTruckList = (value: unknown): TruckListInput => parse(truckListSchema, value);
export const parseBookingList = (value: unknown): BookingListInput => parse(bookingListSchema, value);
export const parseAuditLogList = (value: unknown): AuditLogListInput => parse(auditListSchema, value);
export const parseUserStatus = (value: unknown): "ACTIVE" | "SUSPENDED" => parse(statusSchema, value).status;
export const parseAgencyVerification = (value: unknown): "VERIFIED" | "REJECTED" => parse(verificationSchema, value).verificationStatus;
