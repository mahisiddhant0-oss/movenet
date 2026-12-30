import { z } from "zod";

import { AppError } from "../../../shared/errors/app-error.js";
import { getBooking } from "../../bookings/booking.service.js";
import { parseBookingId } from "../../bookings/booking.schemas.js";
import type { BookingSummary } from "../../bookings/booking.types.js";
import type { AiUserContext } from "../ai.types.js";
import type { AiTool } from "./ai-tool.types.js";

const getMyBookingDetailsInputSchema = z
  .object({
    bookingId: z.string().uuid()
  })
  .strict();

type SafeBookingDetails = {
  bookingId: BookingSummary["id"];
  title: BookingSummary["title"];
  route: BookingSummary["route"];
  status: BookingSummary["status"];
  proposedPricePaise: BookingSummary["proposedPricePaise"];
  currency: BookingSummary["currency"];
  availabilityFrom: BookingSummary["availabilityFrom"];
  createdAt: BookingSummary["createdAt"];
  updatedAt: BookingSummary["updatedAt"];
  events: Array<{
    type: BookingSummary["events"][number]["type"];
    createdAt: BookingSummary["events"][number]["createdAt"];
  }>;
};

export type GetMyBooking = (
  userId: string,
  role: AiUserContext["role"],
  bookingId: string
) => Promise<BookingSummary>;

export const createGetMyBookingDetailsTool = (
  getMyBooking: GetMyBooking = getBooking
): AiTool => ({
  name: "get_my_booking_details",

  description:
    "Retrieve details of one booking belonging to the authenticated shipper or truck agency.",

  allowedRoles: ["SHIPPER", "AGENCY"],

  definition: {
    name: "get_my_booking_details",

    description:
      "Retrieve details of one booking owned by or assigned to the authenticated user.",

    parameters: {
      type: "object",
      properties: {
        bookingId: {
          type: "string",
          format: "uuid",
          description: "The booking ID returned by get_my_bookings."
        }
      },
      required: ["bookingId"],
      additionalProperties: false
    }
  },

  inputSchema: getMyBookingDetailsInputSchema,

  execute: async (
    input: unknown,
    context: AiUserContext
  ): Promise<SafeBookingDetails> => {
    const parsedInput = getMyBookingDetailsInputSchema.parse(input);

    if (
      context.role !== "SHIPPER" &&
      context.role !== "AGENCY"
    ) {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "This role cannot access booking details.",
        statusCode: 403
      });
    }

    const booking = await getMyBooking(
      context.userId,
      context.role,
      parseBookingId({ bookingId: parsedInput.bookingId })
    );

    return {
      bookingId: booking.id,
      title: booking.title,
      route: booking.route,
      status: booking.status,
      proposedPricePaise: booking.proposedPricePaise,
      currency: booking.currency,
      availabilityFrom: booking.availabilityFrom,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt,
      events: booking.events.map((event) => ({
        type: event.type,
        createdAt: event.createdAt
      }))
    };
  }
});

export const getMyBookingDetailsTool =
  createGetMyBookingDetailsTool();
