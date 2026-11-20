import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import { parseAvailabilityId, parseCreateAvailabilityInput, parseListAvailabilityInput, parseUpdateAvailabilityInput } from "./availability.schemas.js";
import { createAvailability, getAvailability, listAvailability, updateAvailability } from "./availability.service.js";

const userId = (request: Request): string => {
  const id = request.auth?.user.id;
  if (!id) throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "A valid access token is required.", statusCode: 401 });
  return id;
};

export const createMyAvailability = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try { response.status(201).json({ success: true, data: { availability: await createAvailability(userId(request), parseCreateAvailabilityInput(request.body)) } }); } catch (error) { next(error); }
};
export const getMyAvailability = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try { response.status(200).json({ success: true, data: { availability: await getAvailability(userId(request), parseAvailabilityId(request.params)) } }); } catch (error) { next(error); }
};
export const listMyAvailability = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try { response.status(200).json({ success: true, data: await listAvailability(userId(request), parseListAvailabilityInput(request.query)) }); } catch (error) { next(error); }
};
export const updateMyAvailability = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try { response.status(200).json({ success: true, data: { availability: await updateAvailability(userId(request), parseAvailabilityId(request.params), parseUpdateAvailabilityInput(request.body)) } }); } catch (error) { next(error); }
};
