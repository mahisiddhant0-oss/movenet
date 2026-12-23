import { z } from "zod";
import { AppError } from "../../shared/errors/app-error.js";
import type { CreateMarketplaceBidInput, MarketplaceBidListInput } from "./marketplace-bid.types.js";

const dateTime = z.string().datetime({ offset: true }).transform((value) => new Date(value));
const createSchema = z.object({
  loadId: z.string().uuid(),
  proposedPricePaise: z.number().int().positive().max(2_000_000_000),
  truckRegistration: z.string().trim().min(3).max(20),
  truckType: z.string().trim().min(2).max(100),
  driverName: z.string().trim().min(2).max(120),
  proposedPickupAt: dateTime,
  estimatedDeliveryAt: dateTime,
  message: z.string().trim().max(1000).optional()
}).strict().refine((value) => value.estimatedDeliveryAt > value.proposedPickupAt, {
  message: "Estimated delivery must be after the proposed pickup time.", path: ["estimatedDeliveryAt"]
});
const listSchema = z.object({ page: z.coerce.number().int().min(1).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(100) }).strict();
const bidIdSchema = z.object({ bidId: z.string().uuid() }).strict();
const parse = <T>(schema: z.ZodType<T>, value: unknown): T => {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  throw new AppError({ code: "VALIDATION_ERROR", message: "Some bid fields need your attention.", statusCode: 400 });
};
export const parseCreateMarketplaceBid = (value: unknown): CreateMarketplaceBidInput => parse(createSchema, value);
export const parseMarketplaceBidList = (value: unknown): MarketplaceBidListInput => parse(listSchema, value);
export const parseMarketplaceBidId = (value: unknown): string => parse(bidIdSchema, value).bidId;
