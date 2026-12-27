import { describe, expect, it } from "vitest";

import { AiToolExecutor } from "../src/modules/ai/tools/ai-tool.executor.js";
import { createGetMyLoadsTool } from "../src/modules/ai/tools/get-my-loads.tool.js";

const shipperContext = {
  userId: "shipper-123",
  role: "SHIPPER" as const
};

const agencyContext = {
  userId: "agency-123",
  role: "AGENCY" as const
};

describe("AI business tools", () => {
  it("executes get_my_loads only with the authenticated shipper ID", async () => {
    const calls: Array<{ userId: string; input: unknown }> = [];
    const tool = createGetMyLoadsTool(async (userId, input) => {
      calls.push({ userId, input });
      return {
        loads: [],
        pagination: { page: input.page, pageSize: input.pageSize, total: 0, totalPages: 0 }
      };
    });
    const executor = new AiToolExecutor([tool]);

    const result = await executor.execute(
      "get_my_loads",
      { page: 1, pageSize: 10, status: "open" },
      shipperContext
    );

    expect(calls).toEqual([
      {
        userId: "shipper-123",
        input: { page: 1, pageSize: 10, status: "OPEN" }
      }
    ]);
    expect(result.toolName).toBe("get_my_loads");
  });

  it("rejects agency access to the shipper-owned loads tool", async () => {
    const tool = createGetMyLoadsTool(async () => ({
      loads: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 }
    }));
    const executor = new AiToolExecutor([tool]);

    await expect(
      executor.execute("get_my_loads", {}, agencyContext)
    ).rejects.toMatchObject({
      code: "ACCESS_DENIED",
      statusCode: 403
    });
  });

  it("rejects unknown tools and invalid tool input", async () => {
    const executor = new AiToolExecutor([
      createGetMyLoadsTool(async () => ({
        loads: [],
        pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 }
      }))
    ]);

    await expect(
      executor.execute("delete_all_loads", {}, shipperContext)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 400 });

    await expect(
      executor.execute("get_my_loads", { page: 0 }, shipperContext)
    ).rejects.toMatchObject({ code: "VALIDATION_ERROR", statusCode: 400 });
  });
});
