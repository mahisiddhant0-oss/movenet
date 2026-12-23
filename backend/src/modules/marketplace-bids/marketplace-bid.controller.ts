import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/errors/app-error.js";
import { parseCreateMarketplaceBid, parseMarketplaceBidId, parseMarketplaceBidList } from "./marketplace-bid.schemas.js";
import { createMarketplaceBid, listMarketplaceBidsForAgency, listMarketplaceBidsForShipper, rejectMarketplaceBid } from "./marketplace-bid.service.js";

const userId = (request: Request): string => {
  if (!request.auth?.user.id) throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "A valid access token is required.", statusCode: 401 });
  return request.auth.user.id;
};
export const createMyMarketplaceBid = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(201).json({ success: true, data: { bid: await createMarketplaceBid(userId(request), parseCreateMarketplaceBid(request.body)) } }); } catch (error) { next(error); } };
export const listMyMarketplaceBids = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(200).json({ success: true, data: await listMarketplaceBidsForAgency(userId(request), parseMarketplaceBidList(request.query)) }); } catch (error) { next(error); } };
export const listReceivedMarketplaceBids = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(200).json({ success: true, data: await listMarketplaceBidsForShipper(userId(request), parseMarketplaceBidList(request.query)) }); } catch (error) { next(error); } };
export const rejectMyReceivedMarketplaceBid = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { await rejectMarketplaceBid(userId(request), parseMarketplaceBidId(request.params)); response.status(204).send(); } catch (error) { next(error); } };
