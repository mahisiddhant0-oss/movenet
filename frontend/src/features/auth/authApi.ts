import { apiRequest } from "../../lib/api";
import { authenticatedApiRequest } from "../../lib/api";
import type {
  AuthenticationResponse,
  AuthUser,
  LoginRequest,
  RegistrationRequest
} from "./types";

const jsonRequest = (body: object): RequestInit => ({
  body: JSON.stringify(body),
  headers: {
    "Content-Type": "application/json"
  },
  method: "POST"
});

export const registerAccount = (
  request: RegistrationRequest
): Promise<AuthenticationResponse> =>
  apiRequest<AuthenticationResponse>("/auth/register", jsonRequest(request));

export const loginAccount = (
  request: LoginRequest
): Promise<AuthenticationResponse> =>
  apiRequest<AuthenticationResponse>("/auth/login", jsonRequest(request));

let refreshInFlight: Promise<AuthenticationResponse> | null = null;

export const refreshSession = (): Promise<AuthenticationResponse> => {
  if (!refreshInFlight) {
    refreshInFlight = apiRequest<AuthenticationResponse>("/auth/refresh", {
      method: "POST"
    }).finally(() => {
      refreshInFlight = null;
    });
  }

  return refreshInFlight;
};

export const logoutSession = (): Promise<void> =>
  apiRequest<void>("/auth/logout", { method: "POST" });

export const getCurrentUser = (accessToken: string): Promise<{ user: AuthUser }> =>
  apiRequest<{ user: AuthUser }>("/auth/me", {
    headers: {
      Authorization: `Bearer ${accessToken}`
    },
    method: "GET"
  });

export const requestEmailVerification = (accessToken: string): Promise<{ cooldownSeconds: number; emailVerified: boolean }> =>
  authenticatedApiRequest(accessToken, "/auth/email-verification/request", { method: "POST" });

export const verifyEmailVerification = (accessToken: string, code: string): Promise<{ emailVerified: boolean }> =>
  authenticatedApiRequest(accessToken, "/auth/email-verification/verify", {
    body: JSON.stringify({ code }),
    headers: { "Content-Type": "application/json" },
    method: "POST"
  });
