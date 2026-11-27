import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  acceptOffer,
  getBooking,
  listBookings,
  updateBookingStatus
} from "./booking.service.js";
import {
  parseBookingId,
  parseIdempotencyKey,
  parseListBookings,
  parseOfferId,
  parseUpdateBookingStatus
} from "./booking.schemas.js";

const authenticatedUser = (request: Request) => {
  const user = request.auth?.user;
  if (!user) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }
  return user;
};

export const acceptMyOffer = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await acceptOffer(
      authenticatedUser(request).id,
      parseOfferId(request.params),
      parseIdempotencyKey(request.headers["idempotency-key"])
    );
    response.status(result.replayed ? 200 : 201).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const listMyBookings = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = authenticatedUser(request);
    response.status(200).json({
      success: true,
      data: await listBookings(user.id, user.role, parseListBookings(request.query))
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBooking = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = authenticatedUser(request);
    response.status(200).json({
      success: true,
      data: {
        booking: await getBooking(user.id, user.role, parseBookingId(request.params))
      }
    });
  } catch (error) {
    next(error);
  }
};

export const updateMyBooking = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = authenticatedUser(request);
    response.status(200).json({
      success: true,
      data: {
        booking: await updateBookingStatus(
          user.id,
          user.role,
          parseBookingId(request.params),
          parseUpdateBookingStatus(request.body)
        )
      }
    });
  } catch (error) {
    next(error);
  }
};
