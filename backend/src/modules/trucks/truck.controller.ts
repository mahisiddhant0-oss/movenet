import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  parseCreateTruckInput,
  parseListTrucksInput,
  parseTruckId,
  parseUpdateTruckInput
} from "./truck.schemas.js";
import {
  createTruck,
  getTruck,
  listTrucks,
  updateTruck
} from "./truck.service.js";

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

export const createMyTruck = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const truck = await createTruck(
      getAuthenticatedUserId(request),
      parseCreateTruckInput(request.body)
    );

    response.status(201).json({ success: true, data: { truck } });
  } catch (error) {
    next(error);
  }
};

export const getMyTruck = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const truck = await getTruck(
      getAuthenticatedUserId(request),
      parseTruckId(request.params)
    );

    response.status(200).json({ success: true, data: { truck } });
  } catch (error) {
    next(error);
  }
};

export const listMyTrucks = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const result = await listTrucks(
      getAuthenticatedUserId(request),
      parseListTrucksInput(request.query)
    );

    response.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const updateMyTruck = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const truck = await updateTruck(
      getAuthenticatedUserId(request),
      parseTruckId(request.params),
      parseUpdateTruckInput(request.body)
    );

    response.status(200).json({ success: true, data: { truck } });
  } catch (error) {
    next(error);
  }
};
