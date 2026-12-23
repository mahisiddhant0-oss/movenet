import { getAgencyProfile } from "../agencies/agency.service.js";
import { AppError } from "../../shared/errors/app-error.js";
import { marketplaceBidRepository } from "./marketplace-bid.repository.js";
import { toMarketplaceBidSummary, type CreateMarketplaceBidInput, type MarketplaceBidList, type MarketplaceBidListInput, type MarketplaceBidSummary } from "./marketplace-bid.types.js";

const listResult = (result: { bids: Parameters<typeof toMarketplaceBidSummary>[0][]; total: number }, input: MarketplaceBidListInput): MarketplaceBidList => ({ bids: result.bids.map(toMarketplaceBidSummary), pagination: { page: input.page, pageSize: input.pageSize, total: result.total, totalPages: Math.ceil(result.total / input.pageSize) } });

export const createMarketplaceBid = async (userId: string, input: CreateMarketplaceBidInput): Promise<MarketplaceBidSummary> => {
  const [agency, load] = await Promise.all([getAgencyProfile(userId), marketplaceBidRepository.findOpenLoad(input.loadId)]);
  if (!load) throw new AppError({ code: "LOAD_NOT_FOUND", message: "This shipment is no longer open for bids.", statusCode: 404 });
  try { return toMarketplaceBidSummary(await marketplaceBidRepository.create(agency.id, input)); }
  catch (error) { throw new AppError({ code: "OFFER_CONFLICT", message: "This truck already has an active bid on this shipment.", statusCode: 409 }); }
};
export const listMarketplaceBidsForAgency = async (userId: string, input: MarketplaceBidListInput): Promise<MarketplaceBidList> => listResult(await marketplaceBidRepository.listForAgency((await getAgencyProfile(userId)).id, input), input);
export const listMarketplaceBidsForShipper = async (userId: string, input: MarketplaceBidListInput): Promise<MarketplaceBidList> => listResult(await marketplaceBidRepository.listForShipper(userId, input), input);

export const rejectMarketplaceBid = async (userId: string, bidId: string): Promise<void> => {
  const result = await marketplaceBidRepository.rejectForShipper(userId, bidId);
  if (result.count === 0) {
    throw new AppError({
      code: "BID_NOT_AVAILABLE",
      message: "This bid is no longer available to reject.",
      statusCode: 409
    });
  }
};
