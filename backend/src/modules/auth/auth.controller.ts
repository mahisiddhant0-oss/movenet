import type { NextFunction, Request, Response } from "express";

import {
  clearRefreshCookie,
  readRefreshToken,
  setRefreshCookie
} from "./auth.cookies.js";
import { parseEmailVerificationInput, parseLoginInput, parseRegistrationInput } from "./auth.schemas.js";
import {
  authenticateWithGoogleOAuth,
  authenticateWithMicrosoftOAuth,
  createGoogleAuthorizationUrl,
  createMicrosoftAuthorizationUrl,
  getActiveUser,
  loginUser,
  logoutUser,
  refreshAuthentication,
  registerUser,
  requestEmailVerification,
  verifyEmailVerificationCode,
  type AuthenticationResult
} from "./auth.service.js";
import { AppError, isAppError } from "../../shared/errors/app-error.js";
import { env } from "../../config/env.js";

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

export const requestVerificationEmail = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = request.auth?.user.id;
    if (!userId) throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "A valid access token is required.", statusCode: 401 });
    const result = await requestEmailVerification(userId);
    response.status(200).json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

export const verifyVerificationEmail = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userId = request.auth?.user.id;
    if (!userId) throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "A valid access token is required.", statusCode: 401 });
    await verifyEmailVerificationCode(userId, parseEmailVerificationInput(request.body).code);
    response.status(200).json({ success: true, data: { emailVerified: true } });
  } catch (error) {
    next(error);
  }
};

export const beginGoogleOAuth = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const role = request.query.role === "agency" ? "agency" : "shipper";
    response.redirect(302, await createGoogleAuthorizationUrl(role));
  } catch (error) {
    next(error);
  }
};

export const completeGoogleOAuth = async (
  request: Request,
  response: Response
): Promise<void> => {
  const callbackUrl = new URL("/auth/oauth/callback", env.FRONTEND_ORIGIN);
  const code = typeof request.query.code === "string" ? request.query.code : "";
  const state = typeof request.query.state === "string" ? request.query.state : "";

  try {
    if (!code || !state) {
      throw new AppError({ code: "OAUTH_CALLBACK_INVALID", message: "Google did not return a valid sign-in response.", statusCode: 400 });
    }
    const authentication = await authenticateWithGoogleOAuth(code, state);
    setRefreshCookie(response, authentication.refreshToken);
    response.redirect(302, callbackUrl.toString());
  } catch {
    callbackUrl.searchParams.set("error", "google_sign_in_failed");
    response.redirect(302, callbackUrl.toString());
  }
};

export const beginMicrosoftOAuth = async (
  request: Request,
  response: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const role = request.query.role === "agency" ? "agency" : "shipper";
    response.redirect(302, await createMicrosoftAuthorizationUrl(role));
  } catch (error) {
    next(error);
  }
};

export const completeMicrosoftOAuth = async (
  request: Request,
  response: Response
): Promise<void> => {
  const callbackUrl = new URL("/auth/oauth/callback", env.FRONTEND_ORIGIN);
  const code = typeof request.query.code === "string" ? request.query.code : "";
  const state = typeof request.query.state === "string" ? request.query.state : "";

  try {
    if (!code || !state) {
      throw new AppError({ code: "OAUTH_CALLBACK_INVALID", message: "Microsoft did not return a valid sign-in response.", statusCode: 400 });
    }
    const authentication = await authenticateWithMicrosoftOAuth(code, state);
    setRefreshCookie(response, authentication.refreshToken);
    response.redirect(302, callbackUrl.toString());
  } catch {
    callbackUrl.searchParams.set("error", "microsoft_sign_in_failed");
    response.redirect(302, callbackUrl.toString());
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
