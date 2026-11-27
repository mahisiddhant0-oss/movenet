import { z } from "zod";

import type { OfferStatus } from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { CreateOfferInput, ListOfferInput, UpdateOfferInput } from "./offer.types.js";

const dateTime = z.string().datetime({ offset: true }).transform((value) => new Date(value));
const offerIdSchema = z.object({ offerId: z.string().uuid() }).strict();
const createSchema = z
  .object({
    matchId: z.string().uuid(),
    proposedPricePaise: z.number().int().positive().max(2_000_000_000),
    expiresAt: dateTime
  })
  .strict()
  .superRefine((value, context) => {
    if (value.expiresAt.getTime() <= Date.now()) {
      context.addIssue({
        code: "custom",
        path: ["expiresAt"],
        message: "Offer expiry must be in the future."
      });
    }
  });
const updateSchema = z
  .object({
    status: z.enum(["rejected", "withdrawn"]).transform((value) =>
      value.toUpperCase() as UpdateOfferInput["status"]
    )
  })
  .strict();
const listSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: z
      .enum(["pending", "accepted", "rejected", "withdrawn", "expired"])
      .transform((value) => value.toUpperCase() as OfferStatus)
      .optional()
  })
  .strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  const details: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = typeof issue.path[0] === "string" ? issue.path[0] : "form";
    (details[key] ??= []).push(issue.message);
  }
  throw new AppError({
    code: "VALIDATION_ERROR",
    message: "Some offer fields need your attention.",
    statusCode: 400,
    details
  });
};

export const parseCreateOffer = (value: unknown): CreateOfferInput =>
  parse(createSchema, value);
export const parseUpdateOffer = (value: unknown): UpdateOfferInput =>
  parse(updateSchema, value);
export const parseListOffers = (value: unknown): ListOfferInput =>
  parse(listSchema, value);
export const parseOfferId = (value: unknown): string => parse(offerIdSchema, value).offerId;
