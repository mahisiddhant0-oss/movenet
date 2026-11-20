import type { NextFunction, Request, Response } from "express";

import { AppError } from "../shared/errors/app-error.js";
import {
  getActiveUser,
  verifyAccessTokenSubject
} from "../modules/auth/auth.service.js";

const getBearerToken = (request: Request): string => {
  const authorizationHeader = request.headers.authorization;

  if (!authorizationHeader) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }

  const [scheme, token, ...rest] = authorizationHeader.split(" ");

  if (scheme !== "Bearer" || !token || rest.length > 0) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }

  return token;
};

export const requireAuthentication = async (
  request: Request,
  _response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const subject = await verifyAccessTokenSubject(getBearerToken(request));
    const user = await getActiveUser(subject);

    request.auth = { user };
    next();
  } catch (error) {
    next(error);
  }
};
