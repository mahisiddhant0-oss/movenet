import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  parseCreateDriverInput,
  parseDriverId,
  parseListDriversInput,
  parseUpdateDriverInput
} from "./driver.schemas.js";
import {
  createDriver,
  getDriver,
  listDrivers,
  updateDriver
} from "./driver.service.js";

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

export const createMyDriver = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const driver = await createDriver(
      getAuthenticatedUserId(request),
      parseCreateDriverInput(request.body)
    );

    response.status(201).json({ success: true, data: { driver } });
  } catch (error) {
    next(error);
  }
};

export const getMyDriver = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const driver = await getDriver(
      getAuthenticatedUserId(request),
      parseDriverId(request.params)
    );

    response.status(200).json({ success: true, data: { driver } });
  } catch (error) {
    next(error);
  }
};

export const listMyDrivers = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await listDrivers(
      getAuthenticatedUserId(request),
      parseListDriversInput(request.query)
    );

    response.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const updateMyDriver = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const driver = await updateDriver(
      getAuthenticatedUserId(request),
      parseDriverId(request.params),
      parseUpdateDriverInput(request.body)
    );

    response.status(200).json({ success: true, data: { driver } });
  } catch (error) {
    next(error);
  }
};
