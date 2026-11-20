import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  parseCreateAgencyProfileInput,
  parseUpdateAgencyProfileInput
} from "./agency.schemas.js";
import {
  createAgencyProfile,
  getAgencyProfile,
  updateAgencyProfile
} from "./agency.service.js";

const getAuthenticatedUserId = (request: Request): string => {
  const authenticatedUser = request.auth?.user;

  if (!authenticatedUser) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }

  return authenticatedUser.id;
};

export const createMyAgencyProfile = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const agency = await createAgencyProfile(
      getAuthenticatedUserId(request),
      parseCreateAgencyProfileInput(request.body)
    );

    response.status(201).json({ success: true, data: { agency } });
  } catch (error) {
    next(error);
  }
};

export const getMyAgencyProfile = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const agency = await getAgencyProfile(getAuthenticatedUserId(request));

    response.status(200).json({ success: true, data: { agency } });
  } catch (error) {
    next(error);
  }
};

export const updateMyAgencyProfile = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const agency = await updateAgencyProfile(
      getAuthenticatedUserId(request),
      parseUpdateAgencyProfileInput(request.body)
    );

    response.status(200).json({ success: true, data: { agency } });
  } catch (error) {
    next(error);
  }
};
