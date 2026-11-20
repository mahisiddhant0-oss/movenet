import argon2 from "argon2";
import express, {
  type ErrorRequestHandler,
  type Request,
  type Response
} from "express";
import { randomUUID } from "node:crypto";
import request, { type Response as SupertestResponse } from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { UserStatus } from "../src/generated/prisma/client.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { requireAuthentication } from "../src/middleware/authentication.js";
import { requireRoles } from "../src/middleware/authorization.js";
import { isAppError } from "../src/shared/errors/app-error.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";

const createEmail = (): string => `auth-${randomUUID()}@example.com`;

type RefreshCookie = {
  header: string;
  requestValue: string;
};

const extractRefreshCookie = (response: SupertestResponse): RefreshCookie => {
  const cookies = response.headers["set-cookie"];

  if (!cookies) {
    throw new Error("Expected a refresh cookie in the response.");
  }

  const refreshCookie = cookies.find((cookie) =>
    cookie.startsWith("movenet_refresh_token=")
  );

  if (!refreshCookie) {
    throw new Error("Expected the MoveNet refresh cookie in the response.");
  }

  const [cookieValue] = refreshCookie.split(";");

  if (!cookieValue) {
    throw new Error("The refresh cookie did not include a value.");
  }

  return {
    header: refreshCookie,
    requestValue: cookieValue
  };
};

const createRoleTestApp = () => {
  const roleApp = express();

  roleApp.get(
    "/agency-only",
    requireAuthentication,
    requireRoles("AGENCY"),
    (_request: Request, response: Response): void => {
      response.status(200).json({ success: true });
    }
  );

  const errorHandler: ErrorRequestHandler = (
    error,
    _request,
    response,
    _next
  ) => {
    if (isAppError(error)) {
      response.status(error.statusCode).json({
        success: false,
        error: { code: error.code, message: error.message }
      });
      return;
    }

    response.status(500).json({ success: false });
  };

  roleApp.use(errorHandler);

  return roleApp;
};

const register = async (role: "agency" | "shipper" = "shipper") => {
  const email = createEmail();
  const response = await request(app).post("/api/v1/auth/register").send({
    fullName: "MoveNet Test User",
    email,
    password,
    role
  });

  return { email, response };
};

beforeEach(async () => {
  await prisma.truckAvailability.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.truck.deleteMany();
  await prisma.agency.deleteMany();
  await prisma.refreshSession.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("MoveNet authentication API", () => {
  it("registers a user with a normalized email, Argon2id hash, and HttpOnly refresh cookie", async () => {
    const email = `  ${createEmail().toUpperCase()}  `;

    const response = await request(app).post("/api/v1/auth/register").send({
      fullName: "MoveNet Test User",
      email,
      password,
      role: "shipper"
    });

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        accessToken: expect.any(String),
        user: {
          email: email.trim().toLowerCase(),
          role: "SHIPPER"
        }
      }
    });
    expect(response.body.data.refreshToken).toBeUndefined();

    const refreshCookie = extractRefreshCookie(response);
    expect(refreshCookie.header).toContain("HttpOnly");
    expect(refreshCookie.header).toContain("SameSite=Lax");
    expect(refreshCookie.header).toContain("Path=/api/v1/auth");

    const storedUser = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() }
    });
    const storedSession = await prisma.refreshSession.findFirst({
      where: { userId: storedUser?.id }
    });

    expect(storedUser?.passwordHash).not.toBe(password);
    expect(await argon2.verify(storedUser?.passwordHash ?? "", password)).toBe(true);
    expect(storedSession?.tokenHash).not.toContain(
      refreshCookie.requestValue.split("=")[1] ?? ""
    );
  });

  it("allows only one concurrent registration for the same normalized email", async () => {
    const email = createEmail();
    const createRequest = () =>
      request(app).post("/api/v1/auth/register").send({
        fullName: "MoveNet Test User",
        email,
        password,
        role: "shipper"
      });

    const responses = await Promise.all([createRequest(), createRequest()]);
    const statusCodes = responses.map((response) => response.status).sort();

    expect(statusCodes).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.error.code).toBe(
      "EMAIL_ALREADY_REGISTERED"
    );
  });

  it("rejects public attempts to register an admin account", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({
      fullName: "MoveNet Test User",
      email: createEmail(),
      password,
      role: "admin"
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("uses the same safe response for an unknown email and an incorrect password", async () => {
    const { email, response: registration } = await register();
    expect(registration.status).toBe(201);

    const incorrectPassword = await request(app).post("/api/v1/auth/login").send({
      email,
      password: "incorrect-but-long-enough-password"
    });
    const unknownEmail = await request(app).post("/api/v1/auth/login").send({
      email: createEmail(),
      password
    });

    expect(incorrectPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(incorrectPassword.body.error).toEqual(unknownEmail.body.error);
  });

  it("rejects missing access tokens and validates a current authenticated user", async () => {
    const missingToken = await request(app).get("/api/v1/auth/me");
    expect(missingToken.status).toBe(401);
    expect(missingToken.body.error.code).toBe("AUTHENTICATION_REQUIRED");

    const { response: registration } = await register();
    const accessToken = registration.body.data.accessToken as string;
    const me = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(me.status).toBe(200);
    expect(me.body.data.user.role).toBe("SHIPPER");
  });

  it("rejects a previously valid token after its user is suspended", async () => {
    const { email, response: registration } = await register();
    const accessToken = registration.body.data.accessToken as string;

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    await prisma.user.update({
      where: { id: user.id },
      data: { status: UserStatus.SUSPENDED }
    });

    const response = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${accessToken}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("AUTHENTICATION_REQUIRED");
  });

  it("uses the current database role for authorization", async () => {
    const roleApp = createRoleTestApp();
    const { response: shipperRegistration } = await register("shipper");
    const { response: agencyRegistration } = await register("agency");

    const shipperResponse = await request(roleApp)
      .get("/agency-only")
      .set("Authorization", `Bearer ${shipperRegistration.body.data.accessToken as string}`);
    const agencyResponse = await request(roleApp)
      .get("/agency-only")
      .set("Authorization", `Bearer ${agencyRegistration.body.data.accessToken as string}`);

    expect(shipperResponse.status).toBe(403);
    expect(shipperResponse.body.error.code).toBe("ACCESS_DENIED");
    expect(agencyResponse.status).toBe(200);
  });

  it("rotates refresh sessions and revokes a token family when an old token is reused", async () => {
    const { response: registration } = await register();
    const firstRefreshCookie = extractRefreshCookie(registration);

    const refreshed = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", firstRefreshCookie.requestValue);
    const secondRefreshCookie = extractRefreshCookie(refreshed);

    expect(refreshed.status).toBe(200);
    expect(secondRefreshCookie.requestValue).not.toBe(firstRefreshCookie.requestValue);

    const replayed = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", firstRefreshCookie.requestValue);
    const revokedFamily = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", secondRefreshCookie.requestValue);

    expect(replayed.status).toBe(401);
    expect(replayed.body.error.code).toBe("INVALID_SESSION");
    expect(replayed.headers["set-cookie"]?.[0]).toContain(
      "movenet_refresh_token=;"
    );
    expect(revokedFamily.status).toBe(401);
  });

  it("revokes a refresh session during logout and clears the browser cookie", async () => {
    const { response: registration } = await register();
    const refreshCookie = extractRefreshCookie(registration);

    const logout = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", refreshCookie.requestValue);
    const refreshed = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", refreshCookie.requestValue);

    expect(logout.status).toBe(204);
    expect(logout.headers["set-cookie"]?.[0]).toContain("movenet_refresh_token=;");
    expect(refreshed.status).toBe(401);
  });

  it("allows credentialed CORS only for the configured frontend origin", async () => {
    const trustedOrigin = "http://localhost:5173";
    const trusted = await request(app)
      .options("/api/v1/auth/login")
      .set("Origin", trustedOrigin)
      .set("Access-Control-Request-Method", "POST");
    const untrusted = await request(app)
      .get("/api/v1/health")
      .set("Origin", "https://untrusted.example");

    expect(trusted.status).toBe(204);
    expect(trusted.headers["access-control-allow-origin"]).toBe(trustedOrigin);
    expect(trusted.headers["access-control-allow-credentials"]).toBe("true");
    expect(untrusted.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
