import { z } from "zod";

import type { TruckAvailabilityStatus } from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type {
  CreateAvailabilityInput,
  ListAvailabilityInput,
  UpdateAvailabilityInput
} from "./availability.types.js";

const locationLabelSchema = z
  .string()
  .trim()
  .min(2, "Location labels must contain at least 2 characters.")
  .max(160, "Location labels cannot exceed 160 characters.");

const dateTimeSchema = z
  .string()
  .datetime({ offset: true, message: "Use an ISO 8601 date-time with a timezone offset." })
  .transform((value) => new Date(value));
const coordinatesSchema = z.object({ latitude: z.number().finite().min(-90).max(90), longitude: z.number().finite().min(-180).max(180) }).strict();

const statusSchema = z
  .literal("cancelled")
  .transform(() => "CANCELLED" as TruckAvailabilityStatus);

const createAvailabilitySchema = z
  .object({
    truckId: z.string().uuid("Truck ID must be a valid UUID."),
    driverId: z.string().uuid("Driver ID must be a valid UUID.").optional(),
    originLabel: locationLabelSchema,
    originCoordinates: coordinatesSchema.optional(),
    destinationLabel: locationLabelSchema,
    destinationCoordinates: coordinatesSchema.optional(),
    availableFrom: dateTimeSchema,
    availableUntil: dateTimeSchema
  })
  .strict()
  .refine((value) => value.availableUntil.getTime() > value.availableFrom.getTime(), {
    message: "Availability must end after it starts.",
    path: ["availableUntil"]
  });

const updateAvailabilitySchema = z
  .object({
    driverId: z.string().uuid("Driver ID must be a valid UUID.").nullable().optional(),
    originLabel: locationLabelSchema.optional(),
    originCoordinates: coordinatesSchema.optional(),
    destinationLabel: locationLabelSchema.optional(),
    destinationCoordinates: coordinatesSchema.optional(),
    availableFrom: dateTimeSchema.optional(),
    availableUntil: dateTimeSchema.optional(),
    status: statusSchema.optional()
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one availability field to update.",
    path: ["originLabel"]
  });

const listAvailabilitySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: z
      .enum(["published", "cancelled"])
      .transform((value) => value.toUpperCase() as TruckAvailabilityStatus)
      .optional()
  })
  .strict();

const availabilityParamsSchema = z.object({
  availabilityId: z.string().uuid("Availability ID must be a valid UUID.")
});

const parseWithSchema = <T>(schema: z.ZodType<T>, payload: unknown): T => {
  const result = schema.safeParse(payload);

  if (result.success) return result.data;

  const details: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const field = typeof issue.path[0] === "string" ? issue.path[0] : "form";
    (details[field] ??= []).push(issue.message);
  }
  throw new AppError({
    code: "VALIDATION_ERROR",
    details,
    message: "Some availability fields need your attention.",
    statusCode: 400
  });
};

export const parseCreateAvailabilityInput = (payload: unknown): CreateAvailabilityInput =>
  parseWithSchema(createAvailabilitySchema, payload);
export const parseUpdateAvailabilityInput = (payload: unknown): UpdateAvailabilityInput =>
  parseWithSchema(updateAvailabilitySchema, payload);
export const parseListAvailabilityInput = (payload: unknown): ListAvailabilityInput =>
  parseWithSchema(listAvailabilitySchema, payload);
export const parseAvailabilityId = (payload: unknown): string =>
  parseWithSchema(availabilityParamsSchema, payload).availabilityId;
