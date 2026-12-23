import { z } from "zod";

import { AppError } from "../../shared/errors/app-error.js";
import type { LoginInput, RegisterInput } from "./auth.types.js";

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Enter a valid email address.")
  .max(320, "Email addresses cannot exceed 320 characters.")
  .refine((value) => z.email().safeParse(value).success, {
    message: "Enter a valid email address."
  });

const passwordSchema = z
  .string()
  .min(12, "Use at least 12 characters for your password.")
  .max(128, "Passwords cannot exceed 128 characters.");

const registrationSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Enter a name with at least 2 characters.")
    .max(120, "Names cannot exceed 120 characters."),
  email: emailSchema,
  password: passwordSchema,
  role: z.enum(["shipper", "agency"])
});

const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Enter your password.").max(128)
});

const emailVerificationSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit verification code.")
});

const parseWithSchema = <T>(schema: z.ZodType<T>, payload: unknown): T => {
  const result = schema.safeParse(payload);

  if (result.success) {
    return result.data;
  }

  const details: Record<string, string[]> = {};

  for (const issue of result.error.issues) {
    const field = issue.path[0];

    if (typeof field !== "string") {
      continue;
    }

    const messages = details[field] ?? [];
    messages.push(issue.message);
    details[field] = messages;
  }

  throw new AppError({
    code: "VALIDATION_ERROR",
    details,
    message: "Some fields need your attention.",
    statusCode: 400
  });
};

export const parseLoginInput = (payload: unknown): LoginInput =>
  parseWithSchema(loginSchema, payload);

export const parseRegistrationInput = (payload: unknown): RegisterInput =>
  parseWithSchema(registrationSchema, payload);

export const parseEmailVerificationInput = (payload: unknown): { code: string } =>
  parseWithSchema(emailVerificationSchema, payload);
