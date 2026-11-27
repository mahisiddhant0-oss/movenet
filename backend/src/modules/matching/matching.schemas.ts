import { z } from "zod";

import { AppError } from "../../shared/errors/app-error.js";

const idSchema = z.object({ availabilityId: z.string().uuid() }).strict();
const loadIdSchema = z.object({ loadId: z.string().uuid() }).strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;

  throw new AppError({
    code: "VALIDATION_ERROR",
    message: "The matching resource identifier is invalid.",
    statusCode: 400
  });
};

export const parseAvailabilityId = (value: unknown): string =>
  parse(idSchema, value).availabilityId;

export const parseLoadId = (value: unknown): string =>
  parse(loadIdSchema, value).loadId;
