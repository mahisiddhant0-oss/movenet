import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { UserRole } from "../src/generated/prisma/client.js";
import { prisma } from "../src/integrations/prisma/client.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";

const createEmail = (): string => `agency-${randomUUID()}@example.com`;

const createProfilePayload = () => ({
  businessName: "Green Mile Logistics",
  contactPhone: "+91 98765 43210",
  description: "Regional road freight specialists."
});

const register = async (role: "agency" | "shipper") => {
  const email = createEmail();
  const response = await request(app).post("/api/v1/auth/register").send({
    fullName: "MoveNet Test User",
    email,
    password,
    role
  });

  return { email, response };
};

const authorization = (accessToken: string): Record<string, string> => ({
  Authorization: `Bearer ${accessToken}`
});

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

describe("MoveNet agency profile API", () => {
  it("creates, retrieves, and updates the authenticated agency's profile", async () => {
    const { email, response: registration } = await register("agency");
    const accessToken = registration.body.data.accessToken as string;
    const payload = createProfilePayload();

    const created = await request(app)
      .post("/api/v1/agencies")
      .set(authorization(accessToken))
      .send(payload);

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      success: true,
      data: {
        agency: {
          businessName: payload.businessName,
          contactPhone: payload.contactPhone,
          description: payload.description,
          verificationStatus: "PENDING"
        }
      }
    });
    expect(created.body.data.agency.ownerUserId).toBeUndefined();

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const storedAgency = await prisma.agency.findUniqueOrThrow({
      where: { ownerUserId: user.id }
    });

    expect(storedAgency.ownerUserId).toBe(user.id);

    const retrieved = await request(app)
      .get("/api/v1/agencies/me")
      .set(authorization(accessToken));

    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data.agency.id).toBe(created.body.data.agency.id);

    const updated = await request(app)
      .patch("/api/v1/agencies/me")
      .set(authorization(accessToken))
      .send({
        businessName: "Green Mile Logistics Pvt. Ltd.",
        description: null
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.agency).toMatchObject({
      businessName: "Green Mile Logistics Pvt. Ltd.",
      contactPhone: payload.contactPhone,
      description: null,
      verificationStatus: "PENDING"
    });
  });

  it("requires an authenticated agency account and reports a missing profile safely", async () => {
    const unauthenticated = await request(app).get("/api/v1/agencies/me");
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.body.error.code).toBe("AUTHENTICATION_REQUIRED");

    const { response: shipperRegistration } = await register("shipper");
    const shipperAttempt = await request(app)
      .post("/api/v1/agencies")
      .set(authorization(shipperRegistration.body.data.accessToken as string))
      .send(createProfilePayload());

    expect(shipperAttempt.status).toBe(403);
    expect(shipperAttempt.body.error.code).toBe("ACCESS_DENIED");

    const { response: agencyRegistration } = await register("agency");
    const noProfile = await request(app)
      .get("/api/v1/agencies/me")
      .set(authorization(agencyRegistration.body.data.accessToken as string));

    expect(noProfile.status).toBe(404);
    expect(noProfile.body.error.code).toBe("AGENCY_PROFILE_NOT_FOUND");
  });

  it("rejects client-controlled ownership and verification fields", async () => {
    const { response: registration } = await register("agency");
    const accessToken = registration.body.data.accessToken as string;

    const response = await request(app)
      .post("/api/v1/agencies")
      .set(authorization(accessToken))
      .send({
        ...createProfilePayload(),
        ownerUserId: randomUUID(),
        verificationStatus: "VERIFIED"
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.agency.count()).toBe(0);

    const invalidPhone = await request(app)
      .post("/api/v1/agencies")
      .set(authorization(accessToken))
      .send({
        ...createProfilePayload(),
        contactPhone: "......."
      });

    expect(invalidPhone.status).toBe(400);
    expect(invalidPhone.body.error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.agency.count()).toBe(0);
  });

  it("uses the unique database constraint to handle concurrent profile creation", async () => {
    const { email, response: registration } = await register("agency");
    const accessToken = registration.body.data.accessToken as string;
    const createRequest = () =>
      request(app)
        .post("/api/v1/agencies")
        .set(authorization(accessToken))
        .send(createProfilePayload());

    const responses = await Promise.all([createRequest(), createRequest()]);
    const statusCodes = responses.map((response) => response.status).sort();

    expect(statusCodes).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.error.code).toBe(
      "AGENCY_PROFILE_ALREADY_EXISTS"
    );

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(await prisma.agency.count({ where: { ownerUserId: user.id } })).toBe(1);
  });

  it("rejects invalid updates without changing the stored profile", async () => {
    const { response: registration } = await register("agency");
    const accessToken = registration.body.data.accessToken as string;
    const payload = createProfilePayload();

    await request(app)
      .post("/api/v1/agencies")
      .set(authorization(accessToken))
      .send(payload)
      .expect(201);

    const invalidUpdate = await request(app)
      .patch("/api/v1/agencies/me")
      .set(authorization(accessToken))
      .send({ businessName: " " });

    const protectedUpdate = await request(app)
      .patch("/api/v1/agencies/me")
      .set(authorization(accessToken))
      .send({ verificationStatus: "VERIFIED" });

    const emptyUpdate = await request(app)
      .patch("/api/v1/agencies/me")
      .set(authorization(accessToken))
      .send({});

    expect(invalidUpdate.status).toBe(400);
    expect(invalidUpdate.body.error.code).toBe("VALIDATION_ERROR");
    expect(protectedUpdate.status).toBe(400);
    expect(protectedUpdate.body.error.code).toBe("VALIDATION_ERROR");
    expect(emptyUpdate.status).toBe(400);
    expect(emptyUpdate.body.error.code).toBe("VALIDATION_ERROR");

    const profileAfterFailure = await request(app)
      .get("/api/v1/agencies/me")
      .set(authorization(accessToken));

    expect(profileAfterFailure.body.data.agency.businessName).toBe(payload.businessName);
  });

  it("uses the current database role and permits trusted PATCH browser preflight", async () => {
    const { email, response: registration } = await register("agency");
    const accessToken = registration.body.data.accessToken as string;
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });

    await prisma.user.update({
      where: { id: user.id },
      data: { role: UserRole.SHIPPER }
    });

    const roleChangedRequest = await request(app)
      .post("/api/v1/agencies")
      .set(authorization(accessToken))
      .send(createProfilePayload());

    expect(roleChangedRequest.status).toBe(403);
    expect(roleChangedRequest.body.error.code).toBe("ACCESS_DENIED");

    const trustedOrigin = "http://localhost:5173";
    const preflight = await request(app)
      .options("/api/v1/agencies/me")
      .set("Origin", trustedOrigin)
      .set("Access-Control-Request-Method", "PATCH");

    expect(preflight.status).toBe(204);
    expect(preflight.headers["access-control-allow-origin"]).toBe(trustedOrigin);
    expect(preflight.headers["access-control-allow-methods"]).toContain("PATCH");
  });
});
