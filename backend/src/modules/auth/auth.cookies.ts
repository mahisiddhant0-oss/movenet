import { parseCookie } from "cookie";
import type { Request, Response } from "express";

import { env } from "../../config/env.js";

const refreshCookieName = "movenet_refresh_token";
const refreshCookieMaxAge =
  env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1_000;

const refreshCookieOptions = {
  httpOnly: true,
  maxAge: refreshCookieMaxAge,
  path: "/api/v1/auth",
  sameSite: "lax" as const,
  secure: env.AUTH_COOKIE_SECURE
};

export const readRefreshToken = (request: Request): string | null => {
  const cookieHeader = request.headers.cookie;

  if (!cookieHeader) {
    return null;
  }

  return parseCookie(cookieHeader)[refreshCookieName] ?? null;
};

export const setRefreshCookie = (
  response: Response,
  refreshToken: string
): void => {
  response.cookie(refreshCookieName, refreshToken, refreshCookieOptions);
};

export const clearRefreshCookie = (response: Response): void => {
  response.clearCookie(refreshCookieName, {
    httpOnly: true,
    path: "/api/v1/auth",
    sameSite: "lax",
    secure: env.AUTH_COOKIE_SECURE
  });
};
