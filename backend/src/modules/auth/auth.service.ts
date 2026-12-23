import argon2 from "argon2";
import { createHash, randomBytes, randomInt, randomUUID } from "node:crypto";
import { createRemoteJWKSet, SignJWT, jwtVerify } from "jose";

import { UserStatus } from "../../generated/prisma/client.js";
import { env } from "../../config/env.js";
import { AppError } from "../../shared/errors/app-error.js";
import { authRepository } from "./auth.repository.js";
import {
  mapRegistrationRole,
  toAuthenticatedUser,
  type AuthenticatedUser,
  type LoginInput,
  type RegisterInput,
  type UserIdentity
} from "./auth.types.js";

const passwordHashOptions = {
  type: argon2.argon2id,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
  hashLength: 32
} as const;
const emailCodeTtlMs = 10 * 60 * 1_000;
const emailCodeResendCooldownMs = 90 * 1_000;
const maxEmailCodeAttempts = 5;

const invalidPasswordHashPromise = argon2.hash(
  "movenet-invalid-password-placeholder",
  passwordHashOptions
);
const signingKey = new TextEncoder().encode(env.JWT_ACCESS_TOKEN_SECRET);
const googleJwks = createRemoteJWKSet(new URL("https://www.googleapis.com/oauth2/v3/certs"));
const microsoftJwks = createRemoteJWKSet(new URL("https://login.microsoftonline.com/common/discovery/v2.0/keys"));

type GoogleIdTokenClaims = {
  email?: unknown;
  email_verified?: unknown;
  name?: unknown;
  sub?: unknown;
};

type MicrosoftIdTokenClaims = {
  email?: unknown;
  name?: unknown;
  oid?: unknown;
  preferred_username?: unknown;
  sub?: unknown;
  tid?: unknown;
};

export type AuthenticationResult = {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
};

const getGoogleOAuthConfig = () => {
  if (!env.GOOGLE_OAUTH_CLIENT_ID || !env.GOOGLE_OAUTH_CLIENT_SECRET || !env.GOOGLE_OAUTH_REDIRECT_URI) {
    throw new AppError({
      code: "OAUTH_NOT_CONFIGURED",
      message: "Google sign-in is not configured yet.",
      statusCode: 503
    });
  }

  return {
    clientId: env.GOOGLE_OAUTH_CLIENT_ID,
    clientSecret: env.GOOGLE_OAUTH_CLIENT_SECRET,
    redirectUri: env.GOOGLE_OAUTH_REDIRECT_URI
  };
};

const getMicrosoftOAuthConfig = () => {
  if (!env.MICROSOFT_OAUTH_CLIENT_ID || !env.MICROSOFT_OAUTH_CLIENT_SECRET || !env.MICROSOFT_OAUTH_REDIRECT_URI) {
    throw new AppError({
      code: "OAUTH_NOT_CONFIGURED",
      message: "Microsoft sign-in is not configured yet.",
      statusCode: 503
    });
  }

  return {
    clientId: env.MICROSOFT_OAUTH_CLIENT_ID,
    clientSecret: env.MICROSOFT_OAUTH_CLIENT_SECRET,
    redirectUri: env.MICROSOFT_OAUTH_REDIRECT_URI
  };
};

const getBrevoConfig = () => {
  if (!env.BREVO_API_KEY || !env.BREVO_SENDER_EMAIL || !env.BREVO_SENDER_NAME) {
    throw new AppError({
      code: "EMAIL_PROVIDER_NOT_CONFIGURED",
      message: "Email verification is not configured yet.",
      statusCode: 503
    });
  }
  return {
    apiKey: env.BREVO_API_KEY,
    senderEmail: env.BREVO_SENDER_EMAIL,
    senderName: env.BREVO_SENDER_NAME
  };
};

const hashRefreshToken = (refreshToken: string): string =>
  createHash("sha256").update(refreshToken).digest("hex");

const createRefreshToken = (): string => randomBytes(32).toString("base64url");

export const createGoogleAuthorizationUrl = async (
  role: "agency" | "shipper" = "shipper"
): Promise<string> => {
  const { clientId, redirectUri } = getGoogleOAuthConfig();
  const state = await new SignJWT({ purpose: "google-oauth", role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("10m")
    .setJti(randomUUID())
    .sign(signingKey);
  const authorizationUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authorizationUrl.searchParams.set("client_id", clientId);
  authorizationUrl.searchParams.set("redirect_uri", redirectUri);
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("scope", "openid email profile");
  authorizationUrl.searchParams.set("state", state);
  authorizationUrl.searchParams.set("prompt", "select_account");
  return authorizationUrl.toString();
};

export const createMicrosoftAuthorizationUrl = async (
  role: "agency" | "shipper" = "shipper"
): Promise<string> => {
  const { clientId, redirectUri } = getMicrosoftOAuthConfig();
  const state = await new SignJWT({ purpose: "microsoft-oauth", role })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime("10m")
    .setJti(randomUUID())
    .sign(signingKey);
  const authorizationUrl = new URL("https://login.microsoftonline.com/common/oauth2/v2.0/authorize");
  authorizationUrl.searchParams.set("client_id", clientId);
  authorizationUrl.searchParams.set("redirect_uri", redirectUri);
  authorizationUrl.searchParams.set("response_type", "code");
  authorizationUrl.searchParams.set("response_mode", "query");
  authorizationUrl.searchParams.set("scope", "openid profile email");
  authorizationUrl.searchParams.set("state", state);
  authorizationUrl.searchParams.set("prompt", "select_account");
  return authorizationUrl.toString();
};

const verifyGoogleOAuthState = async (state: string): Promise<"AGENCY" | "SHIPPER"> => {
  try {
    const { payload } = await jwtVerify(state, signingKey, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    });
    if (payload.purpose !== "google-oauth") throw new Error("Invalid OAuth state.");
    return payload.role === "agency" ? "AGENCY" : "SHIPPER";
  } catch {
    throw new AppError({
      code: "OAUTH_STATE_INVALID",
      message: "Google sign-in could not be verified. Please try again.",
      statusCode: 400
    });
  }
};

const verifyMicrosoftOAuthState = async (state: string): Promise<"AGENCY" | "SHIPPER"> => {
  try {
    const { payload } = await jwtVerify(state, signingKey, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    });
    if (payload.purpose !== "microsoft-oauth") throw new Error("Invalid OAuth state.");
    return payload.role === "agency" ? "AGENCY" : "SHIPPER";
  } catch {
    throw new AppError({
      code: "OAUTH_STATE_INVALID",
      message: "Microsoft sign-in could not be verified. Please try again.",
      statusCode: 400
    });
  }
};

export const authenticateWithGoogleOAuth = async (
  code: string,
  state: string
): Promise<AuthenticationResult> => {
  const role = await verifyGoogleOAuthState(state);
  const { clientId, clientSecret, redirectUri } = getGoogleOAuthConfig();
  let tokenResponse: Response;

  try {
    tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri
      })
    });
  } catch {
    throw new AppError({ code: "OAUTH_PROVIDER_UNAVAILABLE", message: "Google sign-in is temporarily unavailable.", statusCode: 503 });
  }

  const tokenPayload = await tokenResponse.json().catch(() => null) as { id_token?: unknown } | null;
  if (!tokenResponse.ok || !tokenPayload || typeof tokenPayload.id_token !== "string") {
    throw new AppError({ code: "OAUTH_TOKEN_EXCHANGE_FAILED", message: "Google sign-in could not be completed. Please try again.", statusCode: 401 });
  }

  let claims: GoogleIdTokenClaims;
  try {
    const result = await jwtVerify(tokenPayload.id_token, googleJwks, {
      audience: clientId,
      issuer: ["https://accounts.google.com", "accounts.google.com"]
    });
    claims = result.payload;
  } catch {
    throw new AppError({ code: "OAUTH_ID_TOKEN_INVALID", message: "Google returned an invalid sign-in response.", statusCode: 401 });
  }

  if (typeof claims.sub !== "string" || typeof claims.email !== "string" || claims.email_verified !== true) {
    throw new AppError({ code: "OAUTH_EMAIL_NOT_VERIFIED", message: "Use a Google account with a verified email address.", statusCode: 400 });
  }

  const user = await authRepository.findOrCreateOAuthUser({
    email: claims.email.toLowerCase(),
    fullName: typeof claims.name === "string" && claims.name.trim() ? claims.name.trim() : claims.email,
    provider: "GOOGLE",
    providerAccountId: claims.sub,
    role
  });
  if (user.status !== UserStatus.ACTIVE) return throwInvalidCredentials();
  return issueAuthenticationResult(user);
};

export const authenticateWithMicrosoftOAuth = async (
  code: string,
  state: string
): Promise<AuthenticationResult> => {
  const role = await verifyMicrosoftOAuthState(state);
  const { clientId, clientSecret, redirectUri } = getMicrosoftOAuthConfig();
  let tokenResponse: Response;

  try {
    tokenResponse = await fetch("https://login.microsoftonline.com/common/oauth2/v2.0/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        grant_type: "authorization_code",
        redirect_uri: redirectUri
      })
    });
  } catch {
    throw new AppError({ code: "OAUTH_PROVIDER_UNAVAILABLE", message: "Microsoft sign-in is temporarily unavailable.", statusCode: 503 });
  }

  const tokenPayload = await tokenResponse.json().catch(() => null) as { id_token?: unknown } | null;
  if (!tokenResponse.ok || !tokenPayload || typeof tokenPayload.id_token !== "string") {
    throw new AppError({ code: "OAUTH_TOKEN_EXCHANGE_FAILED", message: "Microsoft sign-in could not be completed. Please try again.", statusCode: 401 });
  }

  let claims: MicrosoftIdTokenClaims;
  try {
    const result = await jwtVerify(tokenPayload.id_token, microsoftJwks, { audience: clientId });
    if (!/^https:\/\/login\.microsoftonline\.com\/[0-9a-f-]+\/v2\.0$/i.test(result.payload.iss ?? "")) {
      throw new Error("Unexpected Microsoft issuer.");
    }
    claims = result.payload;
  } catch {
    throw new AppError({ code: "OAUTH_ID_TOKEN_INVALID", message: "Microsoft returned an invalid sign-in response.", statusCode: 401 });
  }

  const emailCandidate = typeof claims.email === "string" ? claims.email : claims.preferred_username;
  const accountObjectId = typeof claims.oid === "string" ? claims.oid : claims.sub;
  const tenantId = typeof claims.tid === "string" ? claims.tid : "consumer";
  if (typeof emailCandidate !== "string" || !emailCandidate.includes("@") || typeof accountObjectId !== "string") {
    throw new AppError({ code: "OAUTH_EMAIL_UNAVAILABLE", message: "Microsoft did not provide an email address for this account.", statusCode: 400 });
  }

  const user = await authRepository.findOrCreateOAuthUser({
    email: emailCandidate.toLowerCase(),
    fullName: typeof claims.name === "string" && claims.name.trim() ? claims.name.trim() : emailCandidate,
    provider: "MICROSOFT",
    providerAccountId: `${tenantId}:${accountObjectId}`,
    role
  });
  if (user.status !== UserStatus.ACTIVE) return throwInvalidCredentials();
  return issueAuthenticationResult(user);
};

const getRefreshTokenExpiry = (): Date => {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + env.REFRESH_TOKEN_TTL_DAYS);

  return expiresAt;
};

const signAccessToken = async (userId: string): Promise<string> =>
  new SignJWT()
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(userId)
    .setIssuer(env.JWT_ISSUER)
    .setAudience(env.JWT_AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(`${env.JWT_ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(signingKey);

const issueAuthenticationResult = async (
  user: UserIdentity,
  familyId = randomUUID()
): Promise<AuthenticationResult> => {
  const refreshToken = createRefreshToken();

  await authRepository.createRefreshSession({
    userId: user.id,
    familyId,
    tokenHash: hashRefreshToken(refreshToken),
    expiresAt: getRefreshTokenExpiry()
  });

  return {
    accessToken: await signAccessToken(user.id),
    refreshToken,
    user: toAuthenticatedUser(user)
  };
};

const createUserAndAuthentication = async (
  input: RegisterInput,
  passwordHash: string
): Promise<AuthenticationResult> => {
  const userId = randomUUID();
  const familyId = randomUUID();
  const refreshToken = createRefreshToken();
  const accessToken = await signAccessToken(userId);

  const user = await authRepository.createUserWithRefreshSession({
    user: {
      id: userId,
      fullName: input.fullName,
      email: input.email,
      passwordHash,
      role: mapRegistrationRole(input.role)
    },
    session: {
      userId,
      familyId,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt: getRefreshTokenExpiry()
    }
  });

  return {
    accessToken,
    refreshToken,
    user: toAuthenticatedUser(user)
  };
};

const throwInvalidCredentials = (): never => {
  throw new AppError({
    code: "INVALID_CREDENTIALS",
    message: "Email or password is incorrect.",
    statusCode: 401
  });
};

const isUniqueConstraintViolation = (error: unknown): boolean =>
  typeof error === "object" &&
  error !== null &&
  "code" in error &&
  error.code === "P2002";

export const registerUser = async (
  input: RegisterInput
): Promise<AuthenticationResult> => {
  const existingUser = await authRepository.findUserByEmail(input.email);

  if (existingUser) {
    throw new AppError({
      code: "EMAIL_ALREADY_REGISTERED",
      message: "An account already exists for this email address.",
      statusCode: 409
    });
  }

  const passwordHash = await argon2.hash(input.password, passwordHashOptions);

  try {
    return await createUserAndAuthentication(input, passwordHash);
  } catch (error) {
    if (isUniqueConstraintViolation(error)) {
      throw new AppError({
        code: "EMAIL_ALREADY_REGISTERED",
        message: "An account already exists for this email address.",
        statusCode: 409
      });
    }

    throw error;
  }
};

const sendEmailVerificationCode = async (email: string, fullName: string, code: string): Promise<void> => {
  const { apiKey, senderEmail, senderName } = getBrevoConfig();
  let response: Response;
  try {
    response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json"
      },
      body: JSON.stringify({
        sender: { email: senderEmail, name: senderName },
        to: [{ email, name: fullName }],
        subject: "Your MoveNet verification code",
        textContent: `Your MoveNet verification code is ${code}. It expires in 10 minutes. Do not share this code with anyone.`,
        htmlContent: `<div style="font-family:Arial,sans-serif;color:#172033"><h2>Verify your MoveNet email</h2><p>Your verification code is:</p><p style="font-size:30px;font-weight:700;letter-spacing:6px">${code}</p><p>This code expires in 10 minutes. Do not share it with anyone.</p></div>`
      }),
      signal: AbortSignal.timeout(8_000)
    });
  } catch {
    throw new AppError({ code: "EMAIL_PROVIDER_UNAVAILABLE", message: "We could not send a verification email. Please try again.", statusCode: 503 });
  }
  if (!response.ok) {
    throw new AppError({ code: "EMAIL_DELIVERY_FAILED", message: "We could not send a verification email. Please check your sender setup and try again.", statusCode: 503 });
  }
};

export const requestEmailVerification = async (userId: string): Promise<{ cooldownSeconds: number; emailVerified: boolean }> => {
  const user = await authRepository.findUserById(userId);
  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "Your account is not available.", statusCode: 401 });
  }
  if (user.emailVerifiedAt) return { cooldownSeconds: 0, emailVerified: true };
  const latestCode = await authRepository.findLatestActiveEmailVerificationCode(user.id);
  const now = new Date();
  if (latestCode) {
    const elapsedMs = now.getTime() - latestCode.createdAt.getTime();
    if (elapsedMs < emailCodeResendCooldownMs) {
      const remaining = Math.ceil((emailCodeResendCooldownMs - elapsedMs) / 1_000);
      throw new AppError({ code: "EMAIL_VERIFICATION_COOLDOWN", message: `Please wait ${remaining} seconds before requesting another code.`, statusCode: 429, details: { cooldownSeconds: [String(remaining)] } });
    }
  }
  const code = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const codeHash = await argon2.hash(code, passwordHashOptions);
  await authRepository.createEmailVerificationCode({
    codeHash,
    expiresAt: new Date(now.getTime() + emailCodeTtlMs),
    userId: user.id
  });
  await sendEmailVerificationCode(user.email, user.fullName, code);
  return { cooldownSeconds: 90, emailVerified: false };
};

export const verifyEmailVerificationCode = async (userId: string, code: string): Promise<void> => {
  const user = await authRepository.findUserById(userId);
  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new AppError({ code: "AUTHENTICATION_REQUIRED", message: "Your account is not available.", statusCode: 401 });
  }
  if (user.emailVerifiedAt) return;
  const verificationCode = await authRepository.findLatestActiveEmailVerificationCode(user.id);
  const now = new Date();
  if (!verificationCode || verificationCode.expiresAt <= now) {
    throw new AppError({ code: "EMAIL_VERIFICATION_EXPIRED", message: "This verification code has expired. Request a new code.", statusCode: 400 });
  }
  if (verificationCode.attempts >= maxEmailCodeAttempts) {
    throw new AppError({ code: "EMAIL_VERIFICATION_ATTEMPTS_EXCEEDED", message: "Too many incorrect attempts. Request a new code.", statusCode: 429 });
  }
  const isValid = await argon2.verify(verificationCode.codeHash, code);
  if (!isValid) {
    await authRepository.incrementEmailVerificationAttempts(verificationCode.id);
    throw new AppError({ code: "EMAIL_VERIFICATION_INVALID", message: "That verification code is incorrect.", statusCode: 400 });
  }
  await authRepository.consumeEmailVerificationCodeAndVerifyUser(verificationCode.id, user.id, now);
};

export const loginUser = async (
  input: LoginInput
): Promise<AuthenticationResult> => {
  const user = await authRepository.findUserByEmail(input.email);
  const passwordHash = user?.passwordHash ?? (await invalidPasswordHashPromise);
  const isPasswordValid = await argon2.verify(passwordHash, input.password);

  if (!user || !isPasswordValid || user.status !== UserStatus.ACTIVE) {
    return throwInvalidCredentials();
  }

  return issueAuthenticationResult(user);
};

export const refreshAuthentication = async (
  refreshToken: string
): Promise<AuthenticationResult> => {
  const tokenHash = hashRefreshToken(refreshToken);
  const existingSession = await authRepository.findRefreshSessionByTokenHash(tokenHash);
  const now = new Date();

  if (
    !existingSession ||
    existingSession.revokedAt !== null ||
    existingSession.expiresAt <= now ||
    existingSession.user.status !== UserStatus.ACTIVE
  ) {
    if (existingSession) {
      await authRepository.revokeRefreshSessionFamily(existingSession.familyId, now);
    }

    throw new AppError({
      code: "INVALID_SESSION",
      message: "Your session is no longer valid. Please sign in again.",
      statusCode: 401
    });
  }

  const nextRefreshToken = createRefreshToken();
  const rotatedSession = await authRepository.rotateRefreshSession({
    existingSessionId: existingSession.id,
    userId: existingSession.userId,
    familyId: existingSession.familyId,
    tokenHash: hashRefreshToken(nextRefreshToken),
    expiresAt: getRefreshTokenExpiry(),
    now
  });

  if (!rotatedSession) {
    await authRepository.revokeRefreshSessionFamily(existingSession.familyId, now);

    throw new AppError({
      code: "INVALID_SESSION",
      message: "Your session is no longer valid. Please sign in again.",
      statusCode: 401
    });
  }

  return {
    accessToken: await signAccessToken(existingSession.user.id),
    refreshToken: nextRefreshToken,
    user: toAuthenticatedUser(existingSession.user)
  };
};

export const logoutUser = async (refreshToken: string | null): Promise<void> => {
  if (!refreshToken) {
    return;
  }

  await authRepository.revokeRefreshSessionByTokenHash(
    hashRefreshToken(refreshToken),
    new Date()
  );
};

export const verifyAccessTokenSubject = async (token: string): Promise<string> => {
  try {
    const { payload } = await jwtVerify(token, signingKey, {
      algorithms: ["HS256"],
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE
    });

    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      throw new Error("Access token subject is missing.");
    }

    return payload.sub;
  } catch {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "A valid access token is required.",
      statusCode: 401
    });
  }
};

export const getActiveUser = async (
  userId: string
): Promise<AuthenticatedUser> => {
  const user = await authRepository.findUserById(userId);

  if (!user || user.status !== UserStatus.ACTIVE) {
    throw new AppError({
      code: "AUTHENTICATION_REQUIRED",
      message: "Your account is not available.",
      statusCode: 401
    });
  }

  return toAuthenticatedUser(user);
};
