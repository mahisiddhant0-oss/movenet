import { z } from "zod";

import { AppError } from "../../../shared/errors/app-error.js";
import { listLoads } from "../../loads/load.service.js";
import { parseListLoads } from "../../loads/load.schemas.js";
import type { LoadList , LoadSummary } from "../../loads/load.types.js";
import type { AiUserContext } from "../ai.types.js";
import type { AiTool } from "./ai-tool.types.js";

type SafeLoadSummary = Pick<
  LoadSummary,
  | "title"
  | "cargoCategory"
  | "quotedBudgetPaise"
  | "requiredCapacityKg"
  | "pickupCity"
  | "pickupState"
  | "deliveryCity"
  | "deliveryState"
  | "pickupWindowStart"
  | "deliveryWindowEnd"
  | "status"
>;

type SafeLoadList = {
  loads: SafeLoadSummary[];
  pagination: LoadList["pagination"];
};

const getMyLoadsInputSchema = z
  .object({
    page: z.number().int().min(1).max(10_000).default(1),

    pageSize: z.number().int().min(1).max(100).default(20),

    status: z
      .enum(["open", "cancelled", "booked"])
      .nullable()
      .default(null)
  })
  .strict();

export type ListMyLoads = (
  userId: string,
  input: ReturnType<typeof parseListLoads>
) => Promise<LoadList>;

export const createGetMyLoadsTool = (
  listMyLoads: ListMyLoads = listLoads
): AiTool => ({
  name: "get_my_loads",

  description:
    "Retrieve the authenticated shipper's own loads. Never use this tool for another user.",

  allowedRoles: ["SHIPPER"],

  definition: {
    name: "get_my_loads",

    description:
      "Retrieve the authenticated shipper's own loads.",

    parameters: {
      type: "object",

      properties: {
        page: {
          type: "integer",
          minimum: 1,
          maximum: 10_000
        },

        pageSize: {
          type: "integer",
          minimum: 1,
          maximum: 100
        },

        status: {
          type: ["string", "null"],
          enum: ["open", "cancelled", "booked", null]
        }
      },

      required: ["page", "pageSize", "status"],

      additionalProperties: false
    }
  },

  inputSchema: getMyLoadsInputSchema,

  execute: async (
  input: unknown,
  context: AiUserContext
): Promise<SafeLoadList> => {
    if (context.role !== "SHIPPER") {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "Only shippers can use get_my_loads.",
        statusCode: 403
      });
    }

    const parsedInput = getMyLoadsInputSchema.parse(input);

    const serviceInput = parseListLoads({
      page: parsedInput.page,
      pageSize: parsedInput.pageSize,
      ...(parsedInput.status !== null
        ? { status: parsedInput.status }
        : {})
    });

    const result = await listMyLoads(
  context.userId,
  serviceInput
);

return {
  pagination: result.pagination,

  loads: result.loads.map((load) => ({
    title: load.title,
    cargoCategory: load.cargoCategory,
    quotedBudgetPaise: load.quotedBudgetPaise,
    requiredCapacityKg: load.requiredCapacityKg,
    pickupCity: load.pickupCity,
    pickupState: load.pickupState,
    deliveryCity: load.deliveryCity,
    deliveryState: load.deliveryState,
    pickupWindowStart: load.pickupWindowStart,
    deliveryWindowEnd: load.deliveryWindowEnd,
    status: load.status
  }))
};
  }
});

export const getMyLoadsTool = createGetMyLoadsTool();