import type { NextFunction, Request, Response } from "express";

import {
  clearRefreshCookie,
  readRefreshToken,
  setRefreshCookie
} from "./auth.cookies.js";
import { parseLoginInput, parseRegistrationInput } from "./auth.schemas.js";
import {
  getActiveUser,
  loginUser,
  logoutUser,
  refreshAuthentication,
  registerUser,
  type AuthenticationResult
} from "./auth.service.js";
import { AppError, isAppError } from "../../shared/errors/app-error.js";

const sendAuthenticationResponse = (
  response: Response,
  statusCode: number,
  authentication: AuthenticationResult
): void => {
  setRefreshCookie(response, authentication.refreshToken);

  response.status(statusCode).json({
    success: true,
    data: {
      accessToken: authentication.accessToken,
      user: authentication.user
    }
  });
};

export const register = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authentication = await registerUser(
      parseRegistrationInput(request.body)
    );

    sendAuthenticationResponse(response, 201, authentication);
  } catch (error) {
    next(error);
  }
};

export const login = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authentication = await loginUser(parseLoginInput(request.body));

    sendAuthenticationResponse(response, 200, authentication);
  } catch (error) {
    next(error);
  }
};

export const refresh = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const refreshToken = readRefreshToken(request);

    if (!refreshToken) {
      throw new AppError({
        code: "INVALID_SESSION",
        message: "Your session is no longer valid. Please sign in again.",
        statusCode: 401
      });
    }

    const authentication = await refreshAuthentication(refreshToken);

    sendAuthenticationResponse(response, 200, authentication);
  } catch (error) {
    if (isAppError(error) && error.code === "INVALID_SESSION") {
      clearRefreshCookie(response);
    }

    next(error);
  }
};

export const logout = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    await logoutUser(readRefreshToken(request));
    clearRefreshCookie(response);
    response.status(204).send();
  } catch (error) {
    next(error);
  }
};

export const me = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authenticatedUser = request.auth?.user;

    if (!authenticatedUser) {
      throw new AppError({
        code: "AUTHENTICATION_REQUIRED",
        message: "A valid access token is required.",
        statusCode: 401
      });
    }

    const user = await getActiveUser(authenticatedUser.id);

    response.status(200).json({
      success: true,
      data: { user }
    });
  } catch (error) {
    next(error);
  }
};
