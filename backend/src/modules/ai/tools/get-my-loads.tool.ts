import { z } from "zod";

import { AppError } from "../../../shared/errors/app-error.js";
import { listLoads } from "../../loads/load.service.js";
import { parseListLoads } from "../../loads/load.schemas.js";
import type { LoadList } from "../../loads/load.types.js";
import type { AiUserContext } from "../ai.types.js";
import type { AiTool } from "./ai-tool.types.js";

const getMyLoadsInputSchema = z
  .object({
    page: z.number().int().min(1).max(10_000).default(1),
    pageSize: z.number().int().min(1).max(100).default(20),
    status: z.enum(["open", "cancelled", "booked"]).optional()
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
  inputSchema: getMyLoadsInputSchema,
  execute: async (input: unknown, context: AiUserContext): Promise<LoadList> => {
    if (context.role !== "SHIPPER") {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "Only shippers can use get_my_loads.",
        statusCode: 403
      });
    }

    return listMyLoads(context.userId, parseListLoads(input));
  }
});

export const getMyLoadsTool = createGetMyLoadsTool();
