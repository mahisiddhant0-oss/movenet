import { z } from "zod";

import { AppError } from "../../shared/errors/app-error.js";
import type { ListNotificationInput } from "./notification.types.js";

const idSchema = z.object({ notificationId: z.string().uuid() }).strict();
const listSchema = z
  .object({
    page: z.coerce.number().int().min(1).max(10_000).default(1),
    pageSize: z.coerce.number().int().min(1).max(100).default(20),
    unreadOnly: z
      .enum(["true", "false"])
      .transform((value) => value === "true")
      .optional()
  })
  .strict();

const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError({
    code: "VALIDATION_ERROR",
    message: "The notification request is invalid.",
    statusCode: 400
  });
};

export const parseNotificationId = (value: unknown): string => parse(idSchema, value).notificationId;
export const parseListNotifications = (value: unknown): ListNotificationInput =>
  parse(listSchema, value);
