import { randomUUID } from "node:crypto";

import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { clearTestDatabase } from "./database-cleanup.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });
let sequence = 30_000;

const register = async (role: "agency" | "shipper"): Promise<string> => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      fullName: "Matching Test User",
      email: `matching-${randomUUID()}@example.com`,
      password,
      role
    })
    .expect(201);
  return response.body.data.accessToken as string;
};

const createAgencyAvailability = async (): Promise<{
  accessToken: string;
  availabilityId: string;
}> => {
  const accessToken = await register("agency");
  await request(app)
    .post("/api/v1/agencies")
    .set(auth(accessToken))
    .send({ businessName: "Match Logistics", contactPhone: "+91 98765 43210" })
    .expect(201);
  const truck = await request(app)
    .post("/api/v1/trucks")
    .set(auth(accessToken))
    .send({
      registrationNumber: `UK 07 MT ${sequence++}`,
      bodyType: "container",
      capacityKg: 10_000
    })
    .expect(201);
  const availability = await request(app)
    .post("/api/v1/availability")
    .set(auth(accessToken))
    .send({
      truckId: truck.body.data.truck.id,
      originLabel: "Dehradun, Uttarakhand",
      originCoordinates: { latitude: 30.3165, longitude: 78.0322 },
      destinationLabel: "Guwahati, Assam",
      destinationCoordinates: { latitude: 26.1445, longitude: 91.7362 },
      availableFrom: "2027-01-10T08:00:00.000Z",
      availableUntil: "2027-01-14T20:00:00.000Z"
    })
    .expect(201);

  return { accessToken, availabilityId: availability.body.data.availability.id as string };
};

const createLoad = async (
  token: string,
  overrides: Record<string, unknown> = {}
): Promise<string> => {
  const response = await request(app)
    .post("/api/v1/loads")
    .set(auth(token))
    .send({
      title: "Dry tea pallets",
      cargoDescription: "Dry packaged tea pallets",
      cargoCategory: "general",
      quotedBudgetPaise: 1_200_000,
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
      pickupWindowEnd: "2027-01-11T08:00:00.000Z",
      deliveryWindowStart: "2027-01-11T08:00:00.000Z",
      deliveryWindowEnd: "2027-01-14T12:00:00.000Z",
      ...overrides
    })
    .expect(201);

  return response.body.data.load.id as string;
};

beforeEach(async () => clearTestDatabase());
afterAll(async () => prisma.$disconnect());

describe("MoveNet matching API", () => {
  it("filters invalid loads and persists an explainable, explicitly mock match", async () => {
    const shipperToken = await register("shipper");
    const eligibleLoadId = await createLoad(shipperToken);
    await createLoad(shipperToken, {
      title: "Excess capacity load",
      requiredCapacityKg: 12_000
    });
    await createLoad(shipperToken, {
      title: "Liquid cargo",
      cargoCategory: "liquid"
    });
    const agency = await createAgencyAvailability();

    const refreshed = await request(app)
      .post(`/api/v1/matching/availability/${agency.availabilityId}/refresh`)
      .set(auth(agency.accessToken))
      .expect(200);

    expect(refreshed.body.data).toMatchObject({
      candidateCount: 3,
      containsMockRouteEstimates: true
    });
    expect(refreshed.body.data.matches).toHaveLength(1);
    expect(refreshed.body.data.matches[0]).toMatchObject({
      loadId: eligibleLoadId,
      isMockRoute: true,
      mapsProvider: "mock"
    });
    expect(refreshed.body.data.matches[0].explanation).toMatchObject({
      version: 1,
      isMockRoute: true
    });
    expect(refreshed.body.data.rejected).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ title: "Excess capacity load" }),
        expect.objectContaining({ title: "Liquid cargo" })
      ])
    );

    const shipperMatches = await request(app)
      .get(`/api/v1/matching/load/${eligibleLoadId}`)
      .set(auth(shipperToken))
      .expect(200);
    expect(shipperMatches.body.data.matches).toHaveLength(1);
  });

  it("does not reveal an availability's matches to another agency", async () => {
    const owner = await createAgencyAvailability();
    const other = await createAgencyAvailability();

    await request(app)
      .get(`/api/v1/matching/availability/${owner.availabilityId}`)
      .set(auth(other.accessToken))
      .expect(404);
  });
});
