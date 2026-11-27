import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  createOffer,
  listAgencyOffers,
  listShipperOffers,
  updateOfferForAgency,
  updateOfferForShipper
} from "./offer.service.js";
import {
  parseCreateOffer,
  parseListOffers,
  parseOfferId,
  parseUpdateOffer
} from "./offer.schemas.js";

const userId = (request: Request): string => {
  const id = request.auth?.user.id;
  if (!id) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }
  return id;
};

export const createMyOffer = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(201).json({
      success: true,
      data: { offer: await createOffer(userId(request), parseCreateOffer(request.body)) }
    });
  } catch (error) {
    next(error);
  }
};

export const listMySentOffers = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: await listAgencyOffers(userId(request), parseListOffers(request.query))
    });
  } catch (error) {
    next(error);
  }
};

export const listMyReceivedOffers = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: await listShipperOffers(userId(request), parseListOffers(request.query))
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyAgencyOffer = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: {
        offer: await updateOfferForAgency(
          userId(request),
          parseOfferId(request.params),
          parseUpdateOffer(request.body)
        )
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyShipperOffer = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: {
        offer: await updateOfferForShipper(
          userId(request),
          parseOfferId(request.params),
          parseUpdateOffer(request.body)
        )
      }
    });
  } catch (error) {
    next(error);
  }
};
