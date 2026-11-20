import { z } from "zod";

import type {
  TruckBodyType,
  TruckStatus
} from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type {
  CreateTruckInput,
  ListTrucksInput,
  UpdateTruckInput
} from "./truck.types.js";

const registrationNumberSchema = z
  .string()
  .trim()
  .min(6, "Registration numbers must contain at least 6 characters.")
  .max(32, "Registration numbers cannot exceed 32 characters before normalization.")
  .transform((value) => value.replace(/[\s-]+/g, "").toUpperCase())
  .refine(
    (value) => /^[A-Z0-9]{6,20}$/.test(value),
    "Enter a valid registration number using letters, numbers, spaces, or hyphens."
  );

const capacityKgSchema = z
  .number()
  .int("Capacity must be a whole number of kilograms.")
  .min(1, "Capacity must be greater than zero.")
  .max(100_000, "Capacity cannot exceed 100,000 kilograms.");

const truckBodyTypeSchema = z
  .enum(["open_body", "container", "flatbed", "tanker", "refrigerated", "other"])
  .transform((value) => value.toUpperCase() as TruckBodyType);

const truckStatusSchema = z
  .enum(["active", "inactive", "maintenance", "retired"])
  .transform((value) => value.toUpperCase() as TruckStatus);

const createTruckSchema = z
  .object({
    registrationNumber: registrationNumberSchema,
    bodyType: truckBodyTypeSchema,
    capacityKg: capacityKgSchema
  })
  .strict();

const updateTruckSchema = z
  .object({
    registrationNumber: registrationNumberSchema.optional(),
    bodyType: truckBodyTypeSchema.optional(),
    capacityKg: capacityKgSchema.optional(),
    status: truckStatusSchema.optional()
  })
  .strict()
  .refine(
    (value) =>
      value.registrationNumber !== undefined ||
      value.bodyType !== undefined ||
      value.capacityKg !== undefined ||
      value.status !== undefined,
    {
      message: "Provide at least one truck field to update.",
      path: ["registrationNumber"]
    }
  );

const listTrucksSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: truckStatusSchema.optional()
  })
  .strict();

const truckParamsSchema = z
  .object({
    truckId: z.string().uuid("Truck ID must be a valid UUID.")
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
    message: "Some truck fields need your attention.",
    statusCode: 400
  });
};

export const parseCreateTruckInput = (payload: unknown): CreateTruckInput =>
  parseWithSchema(createTruckSchema, payload);

export const parseListTrucksInput = (payload: unknown): ListTrucksInput =>
  parseWithSchema(listTrucksSchema, payload);

export const parseTruckId = (payload: unknown): string =>
  parseWithSchema(truckParamsSchema, payload).truckId;

export const parseUpdateTruckInput = (payload: unknown): UpdateTruckInput =>
  parseWithSchema(updateTruckSchema, payload);
