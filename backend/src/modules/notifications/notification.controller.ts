import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead
} from "./notification.service.js";
import { parseListNotifications, parseNotificationId } from "./notification.schemas.js";

const userId = (request: Request): string => {
  const user = request.auth?.user;
  if (!user) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }
  return user.id;
};

export const listMyNotifications = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: await listNotifications(userId(request), parseListNotifications(request.query))
    });
  } catch (error) {
    next(error);
  }
};

export const readMyNotification = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    await markNotificationRead(userId(request), parseNotificationId(request.params));
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const readAllMyNotifications = async (request: Request, response: Response, next: NextFunction): Promise<void> => {
  try {
    response.status(200).json({
      success: true,
      data: { updated: await markAllNotificationsRead(userId(request)) }
    });
  } catch (error) {
    next(error);
  }
};
