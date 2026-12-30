import { z } from "zod";

import { AppError } from "../../../shared/errors/app-error.js";
import {
  listBookings
} from "../../bookings/booking.service.js";
import {
  parseListBookings
} from "../../bookings/booking.schemas.js";
import type {
  BookingList,
  BookingSummary
} from "../../bookings/booking.types.js";
import type { AiUserContext } from "../ai.types.js";
import type { AiTool } from "./ai-tool.types.js";

const getMyBookingsInputSchema = z
  .object({
    page: z.number().int().min(1).max(10_000).default(1),

    pageSize: z.number().int().min(1).max(100).default(20),

    status: z
      .enum([
        "confirmed",
        "in_transit",
        "delivered",
        "cancelled"
      ])
      .nullable()
      .default(null)
  })
  .strict();

type SafeBookingSummary = Pick<
  BookingSummary,
  | "id"
  | "title"
  | "route"
  | "status"
  | "proposedPricePaise"
  | "currency"
  | "availabilityFrom"
  | "createdAt"
  | "updatedAt"
>;

type SafeBookingList = {
  bookings: SafeBookingSummary[];
  pagination: BookingList["pagination"];
};

export type ListMyBookings = (
  userId: string,
  role: AiUserContext["role"],
  input: ReturnType<typeof parseListBookings>
) => Promise<BookingList>;

export const createGetMyBookingsTool = (
  listMyBookings: ListMyBookings = listBookings
): AiTool => ({
  name: "get_my_bookings",

  description:
    "Retrieve bookings belonging to the authenticated shipper or truck agency.",

  allowedRoles: ["SHIPPER", "AGENCY"],

  definition: {
    name: "get_my_bookings",

    description:
      "Retrieve the authenticated user's bookings with optional status filtering.",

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
          enum: [
            "confirmed",
            "in_transit",
            "delivered",
            "cancelled",
            null
          ]
        }
      },

      required: ["page", "pageSize", "status"],

      additionalProperties: false
    }
  },

  inputSchema: getMyBookingsInputSchema,

  execute: async (
    input: unknown,
    context: AiUserContext
  ): Promise<SafeBookingList> => {
    if (
      context.role !== "SHIPPER" &&
      context.role !== "AGENCY"
    ) {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "This role cannot access bookings.",
        statusCode: 403
      });
    }

    const parsedInput = getMyBookingsInputSchema.parse(input);

    const serviceInput = parseListBookings({
      page: parsedInput.page,
      pageSize: parsedInput.pageSize,
      ...(parsedInput.status !== null
        ? { status: parsedInput.status }
        : {})
    });

    const result = await listMyBookings(
      context.userId,
      context.role,
      serviceInput
    );

    return {
      pagination: result.pagination,

      bookings: result.bookings.map((booking) => ({
        id: booking.id,
        title: booking.title,
        route: booking.route,
        status: booking.status,
        proposedPricePaise: booking.proposedPricePaise,
        currency: booking.currency,
        availabilityFrom: booking.availabilityFrom,
        createdAt: booking.createdAt,
        updatedAt: booking.updatedAt
      }))
    };
  }
});

export const getMyBookingsTool =
  createGetMyBookingsTool();
  
