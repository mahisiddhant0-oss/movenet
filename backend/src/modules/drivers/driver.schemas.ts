import { z } from "zod";

import type { DriverStatus } from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type {
  CreateDriverInput,
  ListDriversInput,
  UpdateDriverInput
} from "./driver.types.js";

const fullNameSchema = z
  .string()
  .trim()
  .min(2, "Driver names must contain at least 2 characters.")
  .max(120, "Driver names cannot exceed 120 characters.");

const phoneSchema = z
  .string()
  .trim()
  .min(7, "Enter a valid driver phone number.")
  .max(25, "Driver phone numbers cannot exceed 25 characters.")
  .regex(/^[+]?[-().\d\s]+$/, "Enter a valid driver phone number.")
  .refine(
    (value) => (value.match(/\d/g) ?? []).length >= 7,
    "Enter a driver phone number with at least 7 digits."
  );

const licenseNumberSchema = z
  .string()
  .trim()
  .min(6, "Licence numbers must contain at least 6 characters.")
  .max(64, "Licence numbers cannot exceed 64 characters before normalization.")
  .transform((value) => value.replace(/[\s-]+/g, "").toUpperCase())
  .refine(
    (value) => /^[A-Z0-9]{6,40}$/.test(value),
    "Enter a valid licence number using letters, numbers, spaces, or hyphens."
  );

const startOfTodayUtc = (): Date => {
  const now = new Date();

  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
};

const licenseExpirySchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Use the YYYY-MM-DD date format.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);

    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value);
  }, "Enter a real calendar date.")
  .transform((value) => new Date(`${value}T00:00:00.000Z`))
  .refine(
    (value) => value.getTime() >= startOfTodayUtc().getTime(),
    "Driver licences must not be expired."
  );

const driverStatusSchema = z
  .enum(["active", "inactive"])
  .transform((value) => value.toUpperCase() as DriverStatus);

const createDriverSchema = z
  .object({
    fullName: fullNameSchema,
    phone: phoneSchema,
    licenseNumber: licenseNumberSchema,
    licenseExpiresAt: licenseExpirySchema
  })
  .strict();

const updateDriverSchema = z
  .object({
    fullName: fullNameSchema.optional(),
    phone: phoneSchema.optional(),
    licenseNumber: licenseNumberSchema.optional(),
    licenseExpiresAt: licenseExpirySchema.optional(),
    status: driverStatusSchema.optional()
  })
  .strict()
  .refine(
    (value) =>
      value.fullName !== undefined ||
      value.phone !== undefined ||
      value.licenseNumber !== undefined ||
      value.licenseExpiresAt !== undefined ||
      value.status !== undefined,
    {
      message: "Provide at least one driver field to update.",
      path: ["fullName"]
    }
  );

const listDriversSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: driverStatusSchema.optional()
  })
  .strict();

const driverParamsSchema = z
  .object({
    driverId: z.string().uuid("Driver ID must be a valid UUID.")
  })
  .strict();

const parseWithSchema = <T>(schema: z.ZodType<T>, payload: unknown): T => {
  const result = schema.safeParse(payload);

  if (result.success) {
    return result.data;
  }

  const details: Record<string, string[]> = {};

  for (const issue of result.error.issues) {
    const firstPathSegment = issue.path[0];
    const field = typeof firstPathSegment === "string" ? firstPathSegment : "form";
    const messages = details[field] ?? [];

    messages.push(issue.message);
    details[field] = messages;
  }

  throw new AppError({
    code: "VALIDATION_ERROR",
    details,
    message: "Some driver fields need your attention.",
    statusCode: 400
  });
};

export const parseCreateDriverInput = (payload: unknown): CreateDriverInput =>
  parseWithSchema(createDriverSchema, payload);

export const parseListDriversInput = (payload: unknown): ListDriversInput =>
  parseWithSchema(listDriversSchema, payload);

export const parseDriverId = (payload: unknown): string =>
  parseWithSchema(driverParamsSchema, payload).driverId;

export const parseUpdateDriverInput = (payload: unknown): UpdateDriverInput =>
  parseWithSchema(updateDriverSchema, payload);
