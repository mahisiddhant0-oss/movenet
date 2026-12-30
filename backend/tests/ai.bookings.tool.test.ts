import { describe, expect, it } from "vitest";

import { AiToolExecutor } from "../src/modules/ai/tools/ai-tool.executor.js";
import {
  createGetMyBookingsTool
} from "../src/modules/ai/tools/get-my-bookings.tool.js";

const shipperContext = {
  userId: "shipper-123",
  role: "SHIPPER" as const
};

const agencyContext = {
  userId: "agency-123",
  role: "AGENCY" as const
};

describe("AI booking tools", () => {
  it("retrieves bookings using the authenticated shipper identity", async () => {
    const calls: Array<{
      userId: string;
      role: string;
      input: unknown;
    }> = [];

    const tool = createGetMyBookingsTool(
      async (userId, role, input) => {
        calls.push({
          userId,
          role,
          input
        });

        return {
          bookings: [
            {
              id: "booking-123",
              title: "Dehradun to Delhi shipment",
              route: "Dehradun to Delhi",
              status: "CONFIRMED",
              proposedPricePaise: 250_000,
              currency: "INR",
              availabilityFrom: new Date(
                "2027-01-01T08:00:00.000Z"
              ),
              createdAt: new Date(
                "2026-12-28T08:00:00.000Z"
              ),
              updatedAt: new Date(
                "2026-12-28T08:00:00.000Z"
              )
            }
          ],
          pagination: {
            page: 1,
            pageSize: 20,
            total: 1,
            totalPages: 1
          }
        };
      }
    );

    const executor = new AiToolExecutor([tool]);

    const result = await executor.execute(
      "get_my_bookings",
      {
        page: 1,
        pageSize: 20,
        status: "confirmed"
      },
      shipperContext
    );

    expect(calls).toEqual([
      {
        userId: "shipper-123",
        role: "SHIPPER",
        input: {
          page: 1,
          pageSize: 20,
          status: "CONFIRMED"
        }
      }
    ]);

    expect(result.toolName).toBe(
      "get_my_bookings"
    );
  });

  it("allows agencies to access their own bookings", async () => {
    const tool = createGetMyBookingsTool(
      async () => ({
        bookings: [],
        pagination: {
          page: 1,
          pageSize: 20,
          total: 0,
          totalPages: 0
        }
      })
    );

    const executor = new AiToolExecutor([tool]);

    const result = await executor.execute(
      "get_my_bookings",
      {
        page: 1,
        pageSize: 20,
        status: null
      },
      agencyContext
    );

    expect(result.toolName).toBe(
      "get_my_bookings"
    );
  });

  it("does not expose internal booking fields", async () => {
    const tool = createGetMyBookingsTool(
      async () => ({
        bookings: [
          {
            id: "private-booking-id",
            offerId: "private-offer-id",
            loadId: "private-load-id",
            availabilityId: "private-availability-id",
            shipperUserId: "private-shipper-id",
            agencyId: "private-agency-id",
            title: "Private shipment",
            route: "Dehradun to Delhi",
            status: "CONFIRMED",
            proposedPricePaise: 250_000,
            currency: "INR",
            availabilityFrom: new Date(
              "2027-01-01T08:00:00.000Z"
            ),
            createdAt: new Date(
              "2026-12-28T08:00:00.000Z"
            ),
            updatedAt: new Date(
              "2026-12-28T08:00:00.000Z"
            ),
            events: [
              {
                id: "private-event-id",
                actorName: "Private actor",
                type: "BOOKING_CONFIRMED",
                createdAt: new Date(),
                details: {
                  private: "information"
                }
              }
            ]
          }
        ],
        pagination: {
          page: 1,
          pageSize: 20,
          total: 1,
          totalPages: 1
        }
      })
    );

    const executor = new AiToolExecutor([tool]);

    const result = await executor.execute(
      "get_my_bookings",
      {
        page: 1,
        pageSize: 20,
        status: null
      },
      shipperContext
    );

    const serialized = JSON.stringify(result.data);

    expect(serialized).toContain("private-booking-id");

    expect(serialized).not.toContain(
      "private-shipper-id"
    );

    expect(serialized).not.toContain(
      "private-event-id"
    );

    expect(serialized).not.toContain(
      "Private actor"
    );
  });
});
