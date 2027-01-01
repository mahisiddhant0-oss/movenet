import { z } from "zod";

import { AppError } from "../../../shared/errors/app-error.js";
import { listShipperOffers } from "../../offers/offer.service.js";
import { parseListOffers } from "../../offers/offer.schemas.js";
import type {
  OfferList,
  OfferSummary
} from "../../offers/offer.types.js";
import type { AiUserContext } from "../ai.types.js";
import type { AiTool } from "./ai-tool.types.js";

const inputSchema = z.object({
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
  status: z
    .enum(["pending", "accepted", "rejected", "withdrawn", "expired"])
    .nullable()
    .default(null)
}).strict();

type SafeOffer = Pick<
  OfferSummary,
  | "title"
  | "pickupLabel"
  | "deliveryLabel"
  | "proposedPricePaise"
  | "currency"
  | "status"
  | "expiresAt"
  | "createdAt"
  | "scoreBps"
>;

type SafeOfferList = {
  offers: SafeOffer[];
  pagination: OfferList["pagination"];
};

export type ListMyReceivedOffers = (
  userId: string,
  input: ReturnType<typeof parseListOffers>
) => Promise<OfferList>;

export const createGetMyReceivedOffersTool = (
  listOffers: ListMyReceivedOffers = listShipperOffers
): AiTool => ({
  name: "get_my_received_offers",
  description:
    "Retrieve offers received by the authenticated shipper for their own loads.",
  allowedRoles: ["SHIPPER"],
  definition: {
    name: "get_my_received_offers",
    description:
      "Retrieve the authenticated shipper's received freight offers.",
    parameters: {
      type: "object",
      properties: {
        page: { type: "integer", minimum: 1, maximum: 10_000 },
        pageSize: { type: "integer", minimum: 1, maximum: 100 },
        status: {
          type: ["string", "null"],
          enum: ["pending", "accepted", "rejected", "withdrawn", "expired", null]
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
  ): Promise<SafeOfferList> => {
    if (context.role !== "SHIPPER") {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "Only shippers can use get_my_received_offers.",
        statusCode: 403
      });
    }

    const parsed = inputSchema.parse(input);
    const serviceInput = parseListOffers({
      page: parsed.page,
      pageSize: parsed.pageSize,
      ...(parsed.status !== null ? { status: parsed.status } : {})
    });
    const result = await listOffers(context.userId, serviceInput);

    return {
      pagination: result.pagination,
      offers: result.offers.map((offer) => ({
        title: offer.title,
        pickupLabel: offer.pickupLabel,
        deliveryLabel: offer.deliveryLabel,
        proposedPricePaise: offer.proposedPricePaise,
        currency: offer.currency,
        status: offer.status,
        expiresAt: offer.expiresAt,
        createdAt: offer.createdAt,
        scoreBps: offer.scoreBps
      }))
    };
  }
});

export const getMyReceivedOffersTool = createGetMyReceivedOffersTool();
