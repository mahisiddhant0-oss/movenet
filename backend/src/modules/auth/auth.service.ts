import argon2 from "argon2";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";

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

const invalidPasswordHashPromise = argon2.hash(
  "movenet-invalid-password-placeholder",
  passwordHashOptions
);
const signingKey = new TextEncoder().encode(env.JWT_ACCESS_TOKEN_SECRET);

export type AuthenticationResult = {
  accessToken: string;
  refreshToken: string;
  user: AuthenticatedUser;
};

const hashRefreshToken = (refreshToken: string): string =>
  createHash("sha256").update(refreshToken).digest("hex");

const createRefreshToken = (): string => randomBytes(32).toString("base64url");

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
