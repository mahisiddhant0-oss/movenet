import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { UserRole } from "../src/generated/prisma/client.js";
import { prisma } from "../src/integrations/prisma/client.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";

let driverNumber = 1_000;

const createEmail = (): string => `driver-${randomUUID()}@example.com`;

const createProfilePayload = () => ({
  businessName: "Green Mile Logistics",
  contactPhone: "+91 98765 43210"
});

const createDriverPayload = (licenseNumber?: string) => ({
  fullName: "Aarav Sharma",
  phone: "+91 98765 43210",
  licenseNumber: licenseNumber ?? `DL 1420 ${driverNumber++}`,
  licenseExpiresAt: "2031-12-31"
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

describe("MoveNet driver API", () => {
  it("creates, lists, retrieves, updates, and deactivates an agency-owned driver", async () => {
    const { email, accessToken } = await createAgencySession();
    const payload = createDriverPayload("dl-1420 987654");

    const created = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send(payload);

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      success: true,
      data: {
        driver: {
          fullName: payload.fullName,
          phone: payload.phone,
          licenseNumber: "DL1420987654",
          status: "ACTIVE"
        }
      }
    });
    expect(created.body.data.driver.agencyId).toBeUndefined();

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    const agency = await prisma.agency.findUniqueOrThrow({
      where: { ownerUserId: user.id }
    });
    const driverId = created.body.data.driver.id as string;
    const storedDriver = await prisma.driver.findUniqueOrThrow({ where: { id: driverId } });

    expect(storedDriver.agencyId).toBe(agency.id);
    expect(storedDriver.licenseExpiresAt.toISOString()).toBe("2031-12-31T00:00:00.000Z");

    const listed = await request(app)
      .get("/api/v1/drivers")
      .set(authorization(accessToken));
    expect(listed.status).toBe(200);
    expect(listed.body.data.pagination).toEqual({
      page: 1,
      pageSize: 20,
      total: 1,
      totalPages: 1
    });

    const retrieved = await request(app)
      .get(`/api/v1/drivers/${driverId}`)
      .set(authorization(accessToken));
    expect(retrieved.status).toBe(200);
    expect(retrieved.body.data.driver.id).toBe(driverId);

    const updated = await request(app)
      .patch(`/api/v1/drivers/${driverId}`)
      .set(authorization(accessToken))
      .send({ fullName: "Aarav Kumar Sharma", licenseExpiresAt: "2032-01-01" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.driver).toMatchObject({
      fullName: "Aarav Kumar Sharma",
      licenseExpiresAt: "2032-01-01T00:00:00.000Z"
    });

    const deactivated = await request(app)
      .patch(`/api/v1/drivers/${driverId}`)
      .set(authorization(accessToken))
      .send({ status: "inactive" });
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.driver.status).toBe("INACTIVE");
  });

  it("does not reveal or let another agency modify a driver", async () => {
    const firstAgency = await createAgencySession();
    const secondAgency = await createAgencySession();
    const created = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(firstAgency.accessToken))
      .send(createDriverPayload());
    const driverId = created.body.data.driver.id as string;

    const secondAgencyList = await request(app)
      .get("/api/v1/drivers")
      .set(authorization(secondAgency.accessToken));
    const readAttempt = await request(app)
      .get(`/api/v1/drivers/${driverId}`)
      .set(authorization(secondAgency.accessToken));
    const updateAttempt = await request(app)
      .patch(`/api/v1/drivers/${driverId}`)
      .set(authorization(secondAgency.accessToken))
      .send({ phone: "+91 99999 99999" });

    expect(secondAgencyList.status).toBe(200);
    expect(secondAgencyList.body.data.drivers).toEqual([]);
    expect(readAttempt.status).toBe(404);
    expect(updateAttempt.status).toBe(404);
    expect(readAttempt.body.error.code).toBe("DRIVER_NOT_FOUND");

    const ownerCanStillRead = await request(app)
      .get(`/api/v1/drivers/${driverId}`)
      .set(authorization(firstAgency.accessToken));
    expect(ownerCanStillRead.status).toBe(200);
  });

  it("requires a current agency role and an existing agency profile", async () => {
    const unauthenticated = await request(app)
      .post("/api/v1/drivers")
      .send(createDriverPayload());
    expect(unauthenticated.status).toBe(401);
    expect(unauthenticated.body.error.code).toBe("AUTHENTICATION_REQUIRED");

    const { response: shipperRegistration } = await register("shipper");
    const shipperAttempt = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(shipperRegistration.body.data.accessToken as string))
      .send(createDriverPayload());
    expect(shipperAttempt.status).toBe(403);
    expect(shipperAttempt.body.error.code).toBe("ACCESS_DENIED");

    const { response: profilelessRegistration } = await register("agency");
    const profilelessAttempt = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(profilelessRegistration.body.data.accessToken as string))
      .send(createDriverPayload());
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
      .post("/api/v1/drivers")
      .set(authorization(roleChangedAgency.accessToken))
      .send(createDriverPayload());
    expect(roleChangedAttempt.status).toBe(403);
    expect(roleChangedAttempt.body.error.code).toBe("ACCESS_DENIED");
  });

  it("rejects protected, malformed, and expired driver data without persisting it", async () => {
    const { accessToken } = await createAgencySession();

    const injectedAgency = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send({ ...createDriverPayload(), agencyId: randomUUID() });
    const invalidLicence = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send({ ...createDriverPayload(), licenseNumber: "??????" });
    const invalidPhone = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send({ ...createDriverPayload(), phone: "......." });
    const expiredLicence = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send({ ...createDriverPayload(), licenseExpiresAt: "2000-01-01" });
    const invalidDate = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send({ ...createDriverPayload(), licenseExpiresAt: "2031-02-29" });

    expect(injectedAgency.status).toBe(400);
    expect(invalidLicence.status).toBe(400);
    expect(invalidPhone.status).toBe(400);
    expect(expiredLicence.status).toBe(400);
    expect(invalidDate.status).toBe(400);
    expect(await prisma.driver.count()).toBe(0);

    const created = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(accessToken))
      .send(createDriverPayload());
    const driverId = created.body.data.driver.id as string;

    const emptyUpdate = await request(app)
      .patch(`/api/v1/drivers/${driverId}`)
      .set(authorization(accessToken))
      .send({});
    const protectedUpdate = await request(app)
      .patch(`/api/v1/drivers/${driverId}`)
      .set(authorization(accessToken))
      .send({ agencyId: randomUUID() });
    const expiredUpdate = await request(app)
      .patch(`/api/v1/drivers/${driverId}`)
      .set(authorization(accessToken))
      .send({ licenseExpiresAt: "2000-01-01" });

    expect(emptyUpdate.status).toBe(400);
    expect(protectedUpdate.status).toBe(400);
    expect(expiredUpdate.status).toBe(400);
  });

  it("uses the unique licence constraint across agencies and normalizes licence numbers", async () => {
    const firstAgency = await createAgencySession();
    const secondAgency = await createAgencySession();
    const payload = createDriverPayload("dl-1420 456789");
    const createFirst = () =>
      request(app)
        .post("/api/v1/drivers")
        .set(authorization(firstAgency.accessToken))
        .send(payload);
    const createSecond = () =>
      request(app)
        .post("/api/v1/drivers")
        .set(authorization(secondAgency.accessToken))
        .send(payload);

    const responses = await Promise.all([createFirst(), createSecond()]);
    const statusCodes = responses.map((response) => response.status).sort();

    expect(statusCodes).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.error.code).toBe(
      "DRIVER_LICENSE_ALREADY_EXISTS"
    );
    expect(await prisma.driver.count({ where: { licenseNumber: "DL1420456789" } })).toBe(1);
  });

  it("paginates and filters only the current agency's drivers", async () => {
    const firstAgency = await createAgencySession();
    const secondAgency = await createAgencySession();

    const firstDriver = await request(app)
      .post("/api/v1/drivers")
      .set(authorization(firstAgency.accessToken))
      .send(createDriverPayload());
    await request(app)
      .post("/api/v1/drivers")
      .set(authorization(firstAgency.accessToken))
      .send(createDriverPayload());
    await request(app)
      .post("/api/v1/drivers")
      .set(authorization(firstAgency.accessToken))
      .send(createDriverPayload());
    await request(app)
      .post("/api/v1/drivers")
      .set(authorization(secondAgency.accessToken))
      .send(createDriverPayload());

    const inactiveDriverId = firstDriver.body.data.driver.id as string;
    await request(app)
      .patch(`/api/v1/drivers/${inactiveDriverId}`)
      .set(authorization(firstAgency.accessToken))
      .send({ status: "inactive" })
      .expect(200);

    const pageOne = await request(app)
      .get("/api/v1/drivers?page=1&pageSize=2")
      .set(authorization(firstAgency.accessToken));
    const inactiveOnly = await request(app)
      .get("/api/v1/drivers?status=inactive")
      .set(authorization(firstAgency.accessToken));

    expect(pageOne.status).toBe(200);
    expect(pageOne.body.data.drivers).toHaveLength(2);
    expect(pageOne.body.data.pagination).toEqual({
      page: 1,
      pageSize: 2,
      total: 3,
      totalPages: 2
    });
    expect(inactiveOnly.status).toBe(200);
    expect(inactiveOnly.body.data.drivers).toHaveLength(1);
    expect(inactiveOnly.body.data.drivers[0].id).toBe(inactiveDriverId);
  });
});
