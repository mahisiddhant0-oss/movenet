import { describe, expect, it } from "vitest";

import { AiToolExecutor } from "../src/modules/ai/tools/ai-tool.executor.js";
import { createGetMyBookingDetailsTool } from "../src/modules/ai/tools/get-my-booking-details.tool.js";

const shipperContext = {
  userId: "shipper-123",
  role: "SHIPPER" as const
};

describe("AI booking details tool", () => {
  it("uses the authenticated user and returns a safe booking summary", async () => {
    const calls: Array<{ userId: string; role: string; bookingId: string }> = [];
    const tool = createGetMyBookingDetailsTool(async (userId, role, bookingId) => {
      calls.push({ userId, role, bookingId });
      return {
        id: bookingId,
        offerId: "private-offer-id",
        loadId: "private-load-id",
        availabilityId: "private-availability-id",
        shipperUserId: "private-shipper-id",
        agencyId: "private-agency-id",
        title: "Dehradun to Delhi shipment",
        route: "Dehradun to Delhi",
        status: "CONFIRMED",
        proposedPricePaise: 250_000,
        currency: "INR",
        availabilityFrom: new Date("2027-01-01T08:00:00.000Z"),
        createdAt: new Date("2026-12-28T08:00:00.000Z"),
        updatedAt: new Date("2026-12-28T08:00:00.000Z"),
        events: [{
          id: "private-event-id",
          actorName: "Private actor",
          type: "BOOKING_CONFIRMED",
          createdAt: new Date("2026-12-28T08:00:00.000Z"),
          details: { private: "information" }
        }]
      };
    });

    const result = await new AiToolExecutor([tool]).execute(
      "get_my_booking_details",
      { bookingId: "11111111-1111-4111-8111-111111111111" },
      shipperContext
    );

    expect(calls).toEqual([{
      userId: "shipper-123",
      role: "SHIPPER",
      bookingId: "11111111-1111-4111-8111-111111111111"
    }]);
    expect(result.data).toMatchObject({
      bookingId: "11111111-1111-4111-8111-111111111111",
      title: "Dehradun to Delhi shipment",
      status: "CONFIRMED",
      events: [{ type: "BOOKING_CONFIRMED" }]
    });
    expect(JSON.stringify(result.data)).not.toContain("Private actor");
    expect(JSON.stringify(result.data)).not.toContain("private-shipper-id");
  });

  it("rejects an invalid booking ID before calling the service", async () => {
    const getMyBooking = async () => {
      throw new Error("The service should not be called.");
    };
    const tool = createGetMyBookingDetailsTool(getMyBooking);

    await expect(
      new AiToolExecutor([tool]).execute(
        "get_my_booking_details",
        { bookingId: "invalid-id" },
        shipperContext
      )
    ).rejects.toMatchObject({
      code: "VALIDATION_ERROR",
      statusCode: 400
    });
  });
});
