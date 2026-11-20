import { z } from "zod";

import { AppError } from "../../shared/errors/app-error.js";
import type {
  CreateAgencyProfileInput,
  UpdateAgencyProfileInput
} from "./agency.types.js";

const businessNameSchema = z
  .string()
  .trim()
  .min(2, "Business names must contain at least 2 characters.")
  .max(160, "Business names cannot exceed 160 characters.");

const contactPhoneSchema = z
  .string()
  .trim()
  .min(7, "Enter a valid contact phone number.")
  .max(25, "Contact phone numbers cannot exceed 25 characters.")
  .regex(/^[+]?[-().\d\s]+$/, "Enter a valid contact phone number.")
  .refine(
    (value) => (value.match(/\d/g) ?? []).length >= 7,
    "Enter a contact phone number with at least 7 digits."
  );

const descriptionSchema = z
  .string()
  .trim()
  .min(1, "Descriptions cannot be blank.")
  .max(1_000, "Descriptions cannot exceed 1,000 characters.");

const createAgencyProfileSchema = z
  .object({
    businessName: businessNameSchema,
    contactPhone: contactPhoneSchema,
    description: descriptionSchema.optional()
  })
  .strict();

const updateAgencyProfileSchema = z
  .object({
    businessName: businessNameSchema.optional(),
    contactPhone: contactPhoneSchema.optional(),
    description: descriptionSchema.nullable().optional()
  })
  .strict()
  .refine(
    (value) =>
      value.businessName !== undefined ||
      value.contactPhone !== undefined ||
      value.description !== undefined,
    {
      message: "Provide at least one agency profile field to update.",
      path: ["businessName"]
    }
  );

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
    message: "Some agency profile fields need your attention.",
    statusCode: 400
  });
};

export const parseCreateAgencyProfileInput = (
  payload: unknown
): CreateAgencyProfileInput => parseWithSchema(createAgencyProfileSchema, payload);

export const parseUpdateAgencyProfileInput = (
  payload: unknown
): UpdateAgencyProfileInput => parseWithSchema(updateAgencyProfileSchema, payload);
