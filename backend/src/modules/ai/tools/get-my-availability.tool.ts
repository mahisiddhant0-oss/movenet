import { z } from "zod";

import { AppError } from "../../../shared/errors/app-error.js";
import { listAvailability } from "../../availability/availability.service.js";
import { parseListAvailabilityInput } from "../../availability/availability.schemas.js";
import type {
  AvailabilityList,
  AvailabilitySummary
} from "../../availability/availability.types.js";
import type { AiUserContext } from "../ai.types.js";
import type { AiTool } from "./ai-tool.types.js";

const inputSchema = z.object({
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  status: z.enum(["published", "cancelled"]).nullable().default(null)
}).strict();

type SafeAvailability = Pick<
  AvailabilitySummary,
  | "originLabel"
  | "destinationLabel"
  | "availableFrom"
  | "availableUntil"
  | "status"
>;

type SafeAvailabilityList = {
  availabilities: SafeAvailability[];
  pagination: AvailabilityList["pagination"];
};

export type ListMyAvailability = (
  userId: string,
  input: ReturnType<typeof parseListAvailabilityInput>
) => Promise<AvailabilityList>;

export const createGetMyAvailabilityTool = (
  listMyAvailability: ListMyAvailability = listAvailability
): AiTool => ({
  name: "get_my_availability",
  description:
    "Retrieve the authenticated truck agency's own published availability windows.",
  allowedRoles: ["AGENCY"],
  definition: {
    name: "get_my_availability",
    description:
      "Retrieve the authenticated agency's truck availability routes and time windows.",
    parameters: {
      type: "object",
      properties: {
        page: { type: "integer", minimum: 1, maximum: 10_000 },
        pageSize: { type: "integer", minimum: 1, maximum: 100 },
        status: {
          type: ["string", "null"],
          enum: ["published", "cancelled", null]
        }
      },
      required: ["page", "pageSize", "status"],
      additionalProperties: false
    }
  },
  inputSchema,
  execute: async (
    input: unknown,
    context: AiUserContext
  ): Promise<SafeAvailabilityList> => {
    if (context.role !== "AGENCY") {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "Only truck agencies can use get_my_availability.",
        statusCode: 403
      });
    }

    const parsed = inputSchema.parse(input);
    const serviceInput = parseListAvailabilityInput({
      page: parsed.page,
      pageSize: parsed.pageSize,
      ...(parsed.status !== null ? { status: parsed.status } : {})
    });
    const result = await listMyAvailability(context.userId, serviceInput);

    return {
      pagination: result.pagination,
      availabilities: result.availabilities.map((availability) => ({
        originLabel: availability.originLabel,
        destinationLabel: availability.destinationLabel,
        availableFrom: availability.availableFrom,
        availableUntil: availability.availableUntil,
        status: availability.status
      }))
    };
  }
});

export const getMyAvailabilityTool = createGetMyAvailabilityTool();
