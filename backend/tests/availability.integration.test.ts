import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
let number = 8_000;
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });

const createAgencySession = async () => {
  const email = `availability-${randomUUID()}@example.com`;
  const registration = await request(app).post("/api/v1/auth/register").send({ fullName: "MoveNet Test User", email, password, role: "agency" });
  const accessToken = registration.body.data.accessToken as string;
  await request(app).post("/api/v1/agencies").set(auth(accessToken)).send({ businessName: "Available Logistics", contactPhone: "+91 98765 43210" }).expect(201);
  const truck = await request(app).post("/api/v1/trucks").set(auth(accessToken)).send({ registrationNumber: `UK 07 AV ${number++}`, bodyType: "container", capacityKg: 15_000 }).expect(201);
  const driver = await request(app).post("/api/v1/drivers").set(auth(accessToken)).send({ fullName: "Aarav Sharma", phone: "+91 98765 43210", licenseNumber: `DL 1420 ${number++}`, licenseExpiresAt: "2031-12-31" }).expect(201);
  return { accessToken, truckId: truck.body.data.truck.id as string, driverId: driver.body.data.driver.id as string };
};

const payload = (truckId: string, driverId?: string) => ({
  truckId,
  ...(driverId === undefined ? {} : { driverId }),
  originLabel: "Dehradun, Uttarakhand",
  destinationLabel: "Guwahati, Assam",
  availableFrom: "2027-01-10T08:00:00.000Z",
  availableUntil: "2027-01-10T16:00:00.000Z"
});

beforeEach(async () => {
  await prisma.truckAvailability.deleteMany();
  await prisma.driver.deleteMany();
  await prisma.truck.deleteMany();
  await prisma.agency.deleteMany();
  await prisma.refreshSession.deleteMany();
  await prisma.user.deleteMany();
});
afterAll(async () => prisma.$disconnect());

describe("MoveNet truck availability API", () => {
  it("creates, lists, retrieves, updates, and cancels an agency availability", async () => {
    const session = await createAgencySession();
    const created = await request(app).post("/api/v1/availability").set(auth(session.accessToken)).send(payload(session.truckId, session.driverId));
    expect(created.status).toBe(201);
    expect(created.body.data.availability).toMatchObject({ truckId: session.truckId, driverId: session.driverId, status: "PUBLISHED" });
    const availabilityId = created.body.data.availability.id as string;
    expect(created.body.data.availability.agencyId).toBeUndefined();
    const listed = await request(app).get("/api/v1/availability").set(auth(session.accessToken));
    expect(listed.body.data.pagination.total).toBe(1);
    const updated = await request(app).patch(`/api/v1/availability/${availabilityId}`).set(auth(session.accessToken)).send({ destinationLabel: "Tezpur, Assam" });
    expect(updated.status).toBe(200);
    expect(updated.body.data.availability.destinationLabel).toBe("Tezpur, Assam");
    const cancelled = await request(app).patch(`/api/v1/availability/${availabilityId}`).set(auth(session.accessToken)).send({ status: "cancelled" });
    expect(cancelled.body.data.availability.status).toBe("CANCELLED");
  });

  it("enforces ownership and rejects invalid resources or time windows", async () => {
    const first = await createAgencySession();
    const second = await createAgencySession();
    const created = await request(app).post("/api/v1/availability").set(auth(first.accessToken)).send(payload(first.truckId));
    const availabilityId = created.body.data.availability.id as string;
    const hidden = await request(app).get(`/api/v1/availability/${availabilityId}`).set(auth(second.accessToken));
    const foreignTruck = await request(app).post("/api/v1/availability").set(auth(second.accessToken)).send(payload(first.truckId));
    const backwards = await request(app).post("/api/v1/availability").set(auth(first.accessToken)).send({ ...payload(first.truckId), availableUntil: "2027-01-10T07:00:00.000Z" });
    expect(hidden.status).toBe(404);
    expect(foreignTruck.status).toBe(404);
    expect(backwards.status).toBe(400);
  });

  it("uses database exclusion constraints to prevent concurrent overlapping schedules", async () => {
    const session = await createAgencySession();
    const create = () => request(app).post("/api/v1/availability").set(auth(session.accessToken)).send(payload(session.truckId, session.driverId));
    const responses = await Promise.all([create(), create()]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(responses.find((response) => response.status === 409)?.body.error.code).toBe("TRUCK_AVAILABILITY_CONFLICT");
  });
});
