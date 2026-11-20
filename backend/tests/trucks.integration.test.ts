import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { UserRole } from "../src/generated/prisma/client.js";
import { prisma } from "../src/integrations/prisma/client.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";

let truckNumber = 1_000;

const createEmail = (): string => `truck-${randomUUID()}@example.com`;

const createProfilePayload = () => ({
  businessName: "Green Mile Logistics",
  contactPhone: "+91 98765 43210"
});

const createTruckPayload = (registrationNumber?: string) => ({
  registrationNumber: registrationNumber ?? `UK 07 CA ${truckNumber++}`,
  bodyType: "container",
  capacityKg: 15_000
});

const authorization = (accessToken: string): Record<string, string> => ({
  Authorization: `Bearer ${accessToken}`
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

const createAgencySession = async () => {
  const { email, response: registration } = await register("agency");
  const accessToken = registration.body.data.accessToken as string;

  await request(app)
    .post("/api/v1/agencies")
    .set(authorization(accessToken))
    .send(createProfilePayload())
    .expect(201);

  return { email, accessToken };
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

describe("MoveNet truck API", () => {
  it("creates, lists, retrieves, and retires a truck owned by the agency", async () => {
    const { email, accessToken } = await createAgencySession();
    const payload = createTruckPayload("uk 07 ca 1234");

    const created = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send(payload);

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      success: true,
      data: {
        truck: {
          registrationNumber: "UK07CA1234",
          bodyType: "CONTAINER",
          capacityKg: 15_000,
          status: "ACTIVE"
        }
      }
    });
    expect(created.body.data.truck.agencyId).toBeUndefined();

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const agency = await prisma.agency.findUniqueOrThrow({
      where: { ownerUserId: user.id }
    });
    const truckId = created.body.data.truck.id as string;
    const storedTruck = await prisma.truck.findUniqueOrThrow({ where: { id: truckId } });

    expect(storedTruck.agencyId).toBe(agency.id);

    const listed = await request(app)
      .get("/api/v1/trucks")
      .set(authorization(accessToken));

    expect(listed.status).toBe(200);
    expect(listed.body.data.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1
    });
    expect(listed.body.data.trucks).toHaveLength(1);

    const retrieved = await request(app)
      .get(`/api/v1/trucks/${truckId}`)
      .set(authorization(accessToken));

    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data.truck.id).toBe(truckId);

    const updated = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .set(authorization(accessToken))
      .send({
        bodyType: "refrigerated",
        capacityKg: 16_000,
        status: "maintenance"
      });

    expect(updated.status).toBe(200);
    expect(updated.body.data.truck).toMatchObject({
      bodyType: "REFRIGERATED",
      capacityKg: 16_000,
      status: "MAINTENANCE"
    });

    const correctlyRetired = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .set(authorization(accessToken))
      .send({ status: "retired" });

    expect(correctlyRetired.status).toBe(200);
    expect(correctlyRetired.body.data.truck.status).toBe("RETIRED");
  });

  it("does not reveal or let another agency modify a truck", async () => {
    const firstAgency = await createAgencySession();
    const secondAgency = await createAgencySession();
    const created = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(firstAgency.accessToken))
      .send(createTruckPayload());
    const truckId = created.body.data.truck.id as string;

    const secondAgencyList = await request(app)
      .get("/api/v1/trucks")
      .set(authorization(secondAgency.accessToken));
    const readAttempt = await request(app)
      .get(`/api/v1/trucks/${truckId}`)
      .set(authorization(secondAgency.accessToken));
    const updateAttempt = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .set(authorization(secondAgency.accessToken))
      .send({ capacityKg: 20_000 });

    expect(secondAgencyList.status).toBe(200);
    expect(secondAgencyList.body.data.trucks).toEqual([]);
    expect(readAttempt.status).toBe(404);
    expect(updateAttempt.status).toBe(404);
    expect(readAttempt.body.error.code).toBe("TRUCK_NOT_FOUND");

    const ownerCanStillRead = await request(app)
      .get(`/api/v1/trucks/${truckId}`)
      .set(authorization(firstAgency.accessToken));

    expect(ownerCanStillRead.status).toBe(200);
  });

  it("requires a current agency role and an existing agency profile", async () => {
    const unauthenticated = await request(app)
      .post("/api/v1/trucks")
      .send(createTruckPayload());
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.body.error.code).toBe("AUTHENTICATION_REQUIRED");

    const { response: shipperRegistration } = await register("shipper");
    const shipperAttempt = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(shipperRegistration.body.data.accessToken as string))
      .send(createTruckPayload());
    expect(shipperAttempt.status).toBe(403);
    expect(shipperAttempt.body.error.code).toBe("ACCESS_DENIED");

    const { response: profilelessRegistration } = await register("agency");
    const profilelessAttempt = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(profilelessRegistration.body.data.accessToken as string))
      .send(createTruckPayload());
    expect(profilelessAttempt.status).toBe(404);
    expect(profilelessAttempt.body.error.code).toBe("AGENCY_PROFILE_NOT_FOUND");

    const roleChangedAgency = await createAgencySession();
    const roleChangedUser = await prisma.user.findUniqueOrThrow({
      where: { email: roleChangedAgency.email }
    });
    await prisma.user.update({
      where: { id: roleChangedUser.id },
      data: { role: UserRole.SHIPPER }
    });

    const roleChangedAttempt = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(roleChangedAgency.accessToken))
      .send(createTruckPayload());
    expect(roleChangedAttempt.status).toBe(403);
    expect(roleChangedAttempt.body.error.code).toBe("ACCESS_DENIED");
  });

  it("rejects client-controlled fields and invalid truck data without persisting it", async () => {
    const { accessToken } = await createAgencySession();

    const injectedAgency = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send({
        ...createTruckPayload(),
        agencyId: randomUUID()
      });
    const invalidRegistration = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send({ ...createTruckPayload(), registrationNumber: "??????" });
    const invalidCapacity = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send({ ...createTruckPayload(), capacityKg: 0 });
    const booleanCapacity = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send({ ...createTruckPayload(), capacityKg: true });
    const stringCapacity = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send({ ...createTruckPayload(), capacityKg: "15000" });

    expect(injectedAgency.status).toBe(400);
    expect(invalidRegistration.status).toBe(400);
    expect(invalidCapacity.status).toBe(400);
    expect(booleanCapacity.status).toBe(400);
    expect(stringCapacity.status).toBe(400);
    expect(await prisma.truck.count()).toBe(0);

    const created = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(accessToken))
      .send(createTruckPayload());
    const truckId = created.body.data.truck.id as string;

    const emptyUpdate = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .set(authorization(accessToken))
      .send({});
    const protectedUpdate = await request(app)
      .patch(`/api/v1/trucks/${truckId}`)
      .set(authorization(accessToken))
      .send({ agencyId: randomUUID() });

    expect(emptyUpdate.status).toBe(400);
    expect(protectedUpdate.status).toBe(400);

    const truckAfterFailure = await request(app)
      .get(`/api/v1/trucks/${truckId}`)
      .set(authorization(accessToken));
    expect(truckAfterFailure.body.data.truck.capacityKg).toBe(15_000);

    const excessivePage = await request(app)
      .get("/api/v1/trucks?page=10001")
      .set(authorization(accessToken));
    expect(excessivePage.status).toBe(400);
  });

  it("uses the unique registration constraint across agencies and normalizes the number", async () => {
    const firstAgency = await createAgencySession();
    const secondAgency = await createAgencySession();
    const payload = createTruckPayload("uk-07 ca 4321");
    const createFirst = () =>
      request(app)
        .post("/api/v1/trucks")
        .set(authorization(firstAgency.accessToken))
        .send(payload);
    const createSecond = () =>
      request(app)
        .post("/api/v1/trucks")
        .set(authorization(secondAgency.accessToken))
        .send(payload);

    const responses = await Promise.all([createFirst(), createSecond()]);
    const statusCodes = responses.map((response) => response.status).sort();

    expect(statusCodes).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.error.code).toBe(
      "TRUCK_REGISTRATION_ALREADY_EXISTS"
    );
    expect(await prisma.truck.count({ where: { registrationNumber: "UK07CA4321" } })).toBe(
      1
    );
  });

  it("paginates and filters only the current agency's fleet", async () => {
    const firstAgency = await createAgencySession();
    const secondAgency = await createAgencySession();

    const firstTruck = await request(app)
      .post("/api/v1/trucks")
      .set(authorization(firstAgency.accessToken))
      .send(createTruckPayload());
    await request(app)
      .post("/api/v1/trucks")
      .set(authorization(firstAgency.accessToken))
      .send(createTruckPayload());
    await request(app)
      .post("/api/v1/trucks")
      .set(authorization(firstAgency.accessToken))
      .send(createTruckPayload());
    await request(app)
      .post("/api/v1/trucks")
      .set(authorization(secondAgency.accessToken))
      .send(createTruckPayload());

    const retiredTruckId = firstTruck.body.data.truck.id as string;
    await request(app)
      .patch(`/api/v1/trucks/${retiredTruckId}`)
      .set(authorization(firstAgency.accessToken))
      .send({ status: "retired" })
      .expect(200);

    const pageOne = await request(app)
      .get("/api/v1/trucks?page=1&pageSize=2")
      .set(authorization(firstAgency.accessToken));
    const retiredOnly = await request(app)
      .get("/api/v1/trucks?status=retired")
      .set(authorization(firstAgency.accessToken));

    expect(pageOne.status).toBe(200);
    expect(pageOne.body.data.trucks).toHaveLength(2);
    expect(pageOne.body.data.pagination).toEqual({
      page: 1,
      pageSize: 2,
      total: 3,
      totalPages: 2
    });
    expect(retiredOnly.status).toBe(200);
    expect(retiredOnly.body.data.trucks).toHaveLength(1);
    expect(retiredOnly.body.data.trucks[0].id).toBe(retiredTruckId);
  });

});
