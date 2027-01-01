import { randomUUID } from "node:crypto";

import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { clearTestDatabase } from "./database-cleanup.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });

const register = async (role: "agency" | "shipper"): Promise<string> => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      fullName: "Geospatial Test User",
      email: `geospatial-${randomUUID()}@example.com`,
      password,
      role
    })
    .expect(201);

  return response.body.data.accessToken as string;
};

beforeEach(async () => {
  await clearTestDatabase();
});

afterAll(async () => prisma.$disconnect());

describe("MoveNet geospatial API", () => {
  it("returns explicitly marked mock routing results and finds nearby open loads", async () => {
    const shipperToken = await register("shipper");
    const agencyToken = await register("agency");

    await request(app)
      .post("/api/v1/loads")
      .set(auth(shipperToken))
      .send({
        title: "Tea pallets",
        cargoDescription: "Dry packaged tea pallets",
        requiredCapacityKg: 3_000,
        pickupLabel: "Dehradun, Uttarakhand",
        pickupCity: "Dehradun",
        pickupState: "Uttarakhand",
        pickupAddressLine: "Clock Tower",
        pickupPincode: "248001",
        pickupCoordinates: { latitude: 30.3165, longitude: 78.0322 },
        deliveryLabel: "Guwahati, Assam",
        deliveryCity: "Guwahati",
        deliveryState: "Assam",
        deliveryAddressLine: "GS Road",
        deliveryPincode: "781005",
        deliveryCoordinates: { latitude: 26.1445, longitude: 91.7362 },
        pickupWindowStart: "2027-01-10T08:00:00.000Z",
        pickupWindowEnd: "2027-01-10T12:00:00.000Z",
        deliveryWindowStart: "2027-01-12T08:00:00.000Z",
        deliveryWindowEnd: "2027-01-12T18:00:00.000Z"
      })
      .expect(201);

    const geocoded = await request(app)
      .post("/api/v1/geospatial/geocode")
      .set(auth(agencyToken))
      .send({ label: "Dehradun, Uttarakhand" })
      .expect(200);
    expect(geocoded.body.data.location).toMatchObject({
      provider: "mock",
      isMock: true
    });

    const route = await request(app)
      .post("/api/v1/geospatial/route-estimate")
      .set(auth(agencyToken))
      .send({
        origin: { latitude: 30.3165, longitude: 78.0322 },
        destination: { latitude: 26.1445, longitude: 91.7362 }
      })
      .expect(200);
    expect(route.body.data.route).toMatchObject({ provider: "mock", isMock: true });
    expect(route.body.data.route.distanceMeters).toBeGreaterThan(0);

    const nearby = await request(app)
      .get("/api/v1/geospatial/loads-nearby?latitude=30.3165&longitude=78.0322&radiusKm=5")
      .set(auth(agencyToken))
      .expect(200);
    expect(nearby.body.data.loads).toEqual([
      expect.objectContaining({
        title: "Tea pallets",
        pickupDistanceMeters: 0
      })
    ]);
  });
});
