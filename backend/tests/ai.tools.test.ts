import { describe, expect, it } from "vitest";

import { AiToolExecutor } from "../src/modules/ai/tools/ai-tool.executor.js";
import { createGetMyLoadsTool } from "../src/modules/ai/tools/get-my-loads.tool.js";
import type { LoadSummary } from "../src/modules/loads/load.types.js";

const shipperContext = {
  userId: "shipper-123",
  role: "SHIPPER" as const
};

const agencyContext = {
  userId: "agency-123",
  role: "AGENCY" as const
};

describe("AI business tools", () => {
  it("returns only safe load fields to the AI layer", async () => {
  const privateLoad = {
    id: "private-load-id",
    title: "Dehradun to Delhi cargo",
    cargoDescription: "Private cargo instructions",
    cargoCategory: "GENERAL",
    quotedBudgetPaise: 250_000,
    requiredCapacityKg: 2_500,

    pickupLabel: "Private pickup label",
    pickupCity: "Dehradun",
    pickupState: "Uttarakhand",
    pickupAddressLine: "Private pickup address",
    pickupPincode: "248001",
    pickupCoordinates: {
      latitude: 30.3165,
      longitude: 78.0322
    },

    deliveryLabel: "Private delivery label",
    deliveryCity: "Delhi",
    deliveryState: "Delhi",
    deliveryAddressLine: "Private delivery address",
    deliveryPincode: "110001",
    deliveryCoordinates: {
      latitude: 28.6139,
      longitude: 77.2090
    },

    pickupWindowStart: new Date("2027-01-01T08:00:00.000Z"),
    pickupWindowEnd: new Date("2027-01-01T12:00:00.000Z"),
    deliveryWindowStart: new Date("2027-01-02T08:00:00.000Z"),
    deliveryWindowEnd: new Date("2027-01-02T18:00:00.000Z"),

    status: "OPEN",
    createdAt: new Date("2026-12-28T08:00:00.000Z"),
    updatedAt: new Date("2026-12-28T08:00:00.000Z")
  } as unknown as LoadSummary;

  const tool = createGetMyLoadsTool(async () => ({
    loads: [privateLoad],
    pagination: {
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1
    }
  }));

  const executor = new AiToolExecutor([tool]);

  const result = await executor.execute(
    "get_my_loads",
    {
      page: 1,
      pageSize: 20,
      status: "open"
    },
    shipperContext
  );

  const output = result.data as {
    loads: Array<Record<string, unknown>>;
  };

  expect(output.loads[0]).toEqual({
    title: "Dehradun to Delhi cargo",
    cargoCategory: "GENERAL",
    quotedBudgetPaise: 250_000,
    requiredCapacityKg: 2_500,
    pickupCity: "Dehradun",
    pickupState: "Uttarakhand",
    deliveryCity: "Delhi",
    deliveryState: "Delhi",
    pickupWindowStart: privateLoad.pickupWindowStart,
    deliveryWindowEnd: privateLoad.deliveryWindowEnd,
    status: "OPEN"
  });

  expect(JSON.stringify(output)).not.toContain(
    "Private pickup address"
  );

  expect(JSON.stringify(output)).not.toContain(
    "248001"
  );

  expect(JSON.stringify(output)).not.toContain(
    "30.3165"
  );

  expect(JSON.stringify(output)).not.toContain(
    "Private cargo instructions"
  );

  expect(JSON.stringify(output)).not.toContain(
    "private-load-id"
  );
});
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
