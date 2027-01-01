import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { clearTestDatabase } from "./database-cleanup.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });
const payload = { title: "Palletised tea shipment", cargoDescription: "Dry packaged tea pallets", requiredCapacityKg: 3_000, pickupLabel: "Dehradun, Uttarakhand", pickupCity: "Dehradun", pickupState: "Uttarakhand", pickupAddressLine: "Clock Tower", pickupPincode: "248001", pickupCoordinates: { latitude: 30.3165, longitude: 78.0322 }, deliveryLabel: "Guwahati, Assam", deliveryCity: "Guwahati", deliveryState: "Assam", deliveryAddressLine: "GS Road", deliveryPincode: "781005", deliveryCoordinates: { latitude: 26.1445, longitude: 91.7362 }, pickupWindowStart: "2027-01-10T08:00:00.000Z", pickupWindowEnd: "2027-01-10T12:00:00.000Z", deliveryWindowStart: "2027-01-12T08:00:00.000Z", deliveryWindowEnd: "2027-01-12T18:00:00.000Z" };
const createShipper = async () => { const registered = await request(app).post("/api/v1/auth/register").send({ fullName: "Load Test User", email: `load-${randomUUID()}@example.com`, password, role: "shipper" }); return registered.body.data.accessToken as string; };

beforeEach(async () => clearTestDatabase());
afterAll(async () => prisma.$disconnect());

describe("MoveNet load API", () => {
  it("creates, lists, updates, and cancels only the current shipper's load", async () => {
    const first = await createShipper();
    const second = await createShipper();
    const created = await request(app).post("/api/v1/loads").set(auth(first)).send(payload).expect(201);
    const loadId = created.body.data.load.id as string;
    expect(created.body.data.load.pickupCoordinates).toEqual(payload.pickupCoordinates);
    expect((await request(app).get("/api/v1/loads").set(auth(first))).body.data.pagination.total).toBe(1);
    await request(app).get(`/api/v1/loads/${loadId}`).set(auth(second)).expect(404);
    await request(app).patch(`/api/v1/loads/${loadId}`).set(auth(first)).send({ status: "cancelled" }).expect(200);
    await request(app).patch(`/api/v1/loads/${loadId}`).set(auth(first)).send({ title: "Changed after cancellation" }).expect(409);
  });
});
