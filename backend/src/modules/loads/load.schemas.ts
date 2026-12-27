import { z } from "zod";
import type { LoadStatus } from "../../generated/prisma/client.js";
import { AppError } from "../../shared/errors/app-error.js";
import type { CreateLoadInput, ListLoadInput, UpdateLoadInput } from "./load.types.js";

const text = (field: string, maximum: number) => z.string().trim().min(2, `${field} must contain at least 2 characters.`).max(maximum, `${field} is too long.`);
const dateTime = z.string().datetime({ offset: true }).transform((value) => new Date(value));
const coordinate = z.object({ latitude: z.number().finite().min(-90).max(90), longitude: z.number().finite().min(-180).max(180) }).strict();
const optionalCoordinate = coordinate.optional();
const indianPincode = z.string().trim().regex(/^\d{6}$/, "Enter a valid six-digit Indian PIN code.");
const loadFieldsSchema = z.object({
  title: text("Title", 160), cargoDescription: text("Cargo description", 1000),
  cargoCategory: z.enum(["general", "perishable", "liquid", "hazardous", "oversized"]).default("general").transform((value) => value.toUpperCase() as import("../../generated/prisma/client.js").CargoCategory),
  quotedBudgetPaise: z.number().int().positive().max(2_000_000_000).optional(),
  requiredCapacityKg: z.number().int().positive().max(100000),
  pickupLabel: text("Pickup location", 160), pickupCoordinates: optionalCoordinate,
  pickupCity: text("Pickup city", 100), pickupState: text("Pickup state", 100), pickupAddressLine: text("Pickup address", 255),
  pickupPincode: indianPincode,
  deliveryLabel: text("Delivery location", 160), deliveryCoordinates: optionalCoordinate,
  deliveryCity: text("Drop-off city", 100), deliveryState: text("Drop-off state", 100), deliveryAddressLine: text("Drop-off address", 255),
  deliveryPincode: indianPincode,
  pickupWindowStart: dateTime, pickupWindowEnd: dateTime, deliveryWindowStart: dateTime, deliveryWindowEnd: dateTime
}).strict();
const createSchema = loadFieldsSchema.superRefine((value, context) => {
  if (value.pickupWindowEnd <= value.pickupWindowStart) context.addIssue({ code: "custom", path: ["pickupWindowEnd"], message: "Pickup window must end after it starts." });
  if (value.deliveryWindowEnd <= value.deliveryWindowStart) context.addIssue({ code: "custom", path: ["deliveryWindowEnd"], message: "Delivery window must end after it starts." });
  if (value.deliveryWindowStart < value.pickupWindowStart) context.addIssue({ code: "custom", path: ["deliveryWindowStart"], message: "Delivery cannot begin before pickup becomes available." });
});
const updateSchema = loadFieldsSchema.partial().extend({ quotedBudgetPaise: z.number().int().positive().max(2_000_000_000).nullable().optional(), status: z.enum(["cancelled"]).transform(() => "CANCELLED" as LoadStatus).optional() }).strict().refine((value) => Object.keys(value).length > 0, "Provide at least one load field to update.");
const listSchema = z.object({ page: z.coerce.number().int().min(1).max(10000).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20), status: z.enum(["open", "cancelled", "booked"]).transform((value) => value.toUpperCase() as LoadStatus).optional() }).strict();
const idSchema = z.object({ loadId: z.string().uuid() });
const parse = <T>(schema: z.ZodType<T>, value: unknown): T => { const result = schema.safeParse(value); if (result.success) return result.data; const details: Record<string, string[]> = {}; result.error.issues.forEach((issue) => { const key = typeof issue.path[0] === "string" ? issue.path[0] : "form"; (details[key] ??= []).push(issue.message); }); throw new AppError({ code: "VALIDATION_ERROR", message: "Some load fields need your attention.", statusCode: 400, details }); };
export const parseCreateLoad = (value: unknown): CreateLoadInput => parse(createSchema, value);
export const parseUpdateLoad = (value: unknown): UpdateLoadInput => parse(updateSchema, value);
export const parseListLoads = (value: unknown): ListLoadInput => parse(listSchema, value);
export const parseLoadId = (value: unknown): string => parse(idSchema, value).loadId;
