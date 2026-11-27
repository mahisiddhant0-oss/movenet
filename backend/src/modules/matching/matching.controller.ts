import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  listAvailabilityMatches,
  listLoadMatches,
  refreshAvailabilityMatches
} from "./matching.service.js";
import { parseAvailabilityId, parseLoadId } from "./matching.schemas.js";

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

export const refreshMyAvailabilityMatches = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: await refreshAvailabilityMatches(
        userId(request),
        parseAvailabilityId(request.params)
      )
    });
  } catch (error) {
    next(error);
  }
};

export const getMyAvailabilityMatches = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: await listAvailabilityMatches(userId(request), parseAvailabilityId(request.params))
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLoadMatches = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: await listLoadMatches(userId(request), parseLoadId(request.params))
    });
  } catch (error) {
    next(error);
  }
};
