import { z } from "zod";

import type { BookingStatus } from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { ListBookingInput, UpdateBookingStatusInput } from "./booking.types.js";

const idSchema = z.object({ bookingId: z.string().uuid() }).strict();
const offerIdSchema = z.object({ offerId: z.string().uuid() }).strict();
const updateSchema = z
  .object({
    status: z.enum(["in_transit", "delivered", "cancelled"]).transform((value) =>
      value.toUpperCase() as UpdateBookingStatusInput["status"]
    )
  })
  .strict();
const listSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    status: z
      .enum(["confirmed", "in_transit", "delivered", "cancelled"])
      .transform((value) => value.toUpperCase() as BookingStatus)
      .optional()
  })
  .strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError({
    code: "VALIDATION_ERROR",
    message: "The booking request is invalid.",
    statusCode: 400
  });
};

export const parseBookingId = (value: unknown): string => parse(idSchema, value).bookingId;
export const parseOfferId = (value: unknown): string => parse(offerIdSchema, value).offerId;
export const parseUpdateBookingStatus = (value: unknown): UpdateBookingStatusInput =>
  parse(updateSchema, value);
export const parseListBookings = (value: unknown): ListBookingInput =>
  parse(listSchema, value);

export const parseIdempotencyKey = (value: string | string[] | undefined): string => {
  if (typeof value !== "string" || value.trim().length < 8 || value.trim().length > 128) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Idempotency-Key must be between 8 and 128 characters.",
      statusCode: 400
    });
  }
  return value.trim();
};
