import { describe, expect, it } from "vitest";

import { AiToolExecutor } from "../src/modules/ai/tools/ai-tool.executor.js";
import { createGetMyAvailabilityTool } from "../src/modules/ai/tools/get-my-availability.tool.js";
import { createGetMyReceivedOffersTool } from "../src/modules/ai/tools/get-my-received-offers.tool.js";

const shipperContext = { userId: "shipper-123", role: "SHIPPER" as const };
const agencyContext = { userId: "agency-123", role: "AGENCY" as const };

describe("additional AI business tools", () => {
  it("returns safe shipper offer fields and preserves ownership service input", async () => {
    const calls: Array<{ userId: string; input: unknown }> = [];
    const tool = createGetMyReceivedOffersTool(async (userId, input) => {
      calls.push({ userId, input });
      return {
        offers: [{
          id: "offer-id",
          matchId: "match-id",
          proposedPricePaise: 175_000,
          currency: "INR",
          expiresAt: new Date("2027-01-05T00:00:00.000Z"),
          status: "PENDING",
          createdAt: new Date("2027-01-01T00:00:00.000Z"),
          updatedAt: new Date("2027-01-01T00:00:00.000Z"),
          loadId: "load-id",
          availabilityId: "availability-id",
          title: "Dehradun to Delhi cargo",
          pickupLabel: "Dehradun",
          deliveryLabel: "Delhi",
          scoreBps: 8500,
          isMockRoute: false
        }],
        pagination: { page: input.page, pageSize: input.pageSize, total: 1, totalPages: 1 }
      };
    });
    const result = await new AiToolExecutor([tool]).execute(
      "get_my_received_offers",
      { page: 1, pageSize: 10, status: "pending" },
      shipperContext
    );

    expect(calls[0]).toEqual({
      userId: "shipper-123",
      input: { page: 1, pageSize: 10, status: "PENDING" }
    });
    expect(result.data).toEqual({
      offers: [{
        title: "Dehradun to Delhi cargo",
        pickupLabel: "Dehradun",
        deliveryLabel: "Delhi",
        proposedPricePaise: 175_000,
        currency: "INR",
        status: "PENDING",
        expiresAt: new Date("2027-01-05T00:00:00.000Z"),
        createdAt: new Date("2027-01-01T00:00:00.000Z"),
        scoreBps: 8500
      }],
      pagination: { page: 1, pageSize: 10, total: 1, totalPages: 1 }
    });
  });

  it("rejects agency access to received shipper offers", async () => {
    const tool = createGetMyReceivedOffersTool(async () => ({
      offers: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 }
    }));

    await expect(
      new AiToolExecutor([tool]).execute(
        "get_my_received_offers",
        {},
        agencyContext
      )
    ).rejects.toMatchObject({ code: "ACCESS_DENIED", statusCode: 403 });
  });

  it("returns agency availability without coordinates or internal IDs", async () => {
    const tool = createGetMyAvailabilityTool(async (userId, input) => {
      expect(userId).toBe("agency-123");
      expect(input.status).toBe("PUBLISHED");
      return {
        availabilities: [{
          id: "availability-id",
          truckId: "truck-id",
          driverId: "driver-id",
          originLabel: "Dehradun",
          originCoordinates: { latitude: 30.3165, longitude: 78.0322 },
          destinationLabel: "Delhi",
          destinationCoordinates: { latitude: 28.6139, longitude: 77.2090 },
          availableFrom: new Date("2027-01-02T08:00:00.000Z"),
          availableUntil: new Date("2027-01-03T18:00:00.000Z"),
          status: "PUBLISHED",
          createdAt: new Date("2027-01-01T00:00:00.000Z"),
          updatedAt: new Date("2027-01-01T00:00:00.000Z")
        }],
        pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 }
      };
    });
    const result = await new AiToolExecutor([tool]).execute(
      "get_my_availability",
      { page: 1, pageSize: 20, status: "published" },
      agencyContext
    );
    const serialized = JSON.stringify(result.data);

    expect(serialized).not.toContain("30.3165");
    expect(serialized).not.toContain("truck-id");
    expect(result.data).toMatchObject({
      availabilities: [{
        originLabel: "Dehradun",
        destinationLabel: "Delhi",
        status: "PUBLISHED"
      }]
    });
  });
});
