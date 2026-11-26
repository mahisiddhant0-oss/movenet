import { z } from "zod";
import { AppError } from "../../shared/errors/app-error.js";
import type { Coordinates } from "../../integrations/maps/maps.types.js";

const coordinates = z.object({ latitude: z.number().finite().min(-90).max(90), longitude: z.number().finite().min(-180).max(180) }).strict();
const parse = <T>(schema: z.ZodType<T>, value: unknown): T => { const result = schema.safeParse(value); if (result.success) return result.data; throw new AppError({ code: "VALIDATION_ERROR", message: "Geospatial request data is invalid.", statusCode: 400 }); };
export const parseGeocode = (value: unknown): { label: string } => parse(z.object({ label: z.string().trim().min(2).max(160) }).strict(), value);
export const parseRoute = (value: unknown): { origin: Coordinates; destination: Coordinates } => parse(z.object({ origin: coordinates, destination: coordinates }).strict(), value);
export const parseNearby = (value: unknown): Coordinates & { radiusKm: number; limit: number } => parse(z.object({ latitude: z.coerce.number().min(-90).max(90), longitude: z.coerce.number().min(-180).max(180), radiusKm: z.coerce.number().positive().max(500).default(50), limit: z.coerce.number().int().min(1).max(100).default(25) }).strict(), value);
