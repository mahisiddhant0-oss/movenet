import { randomUUID } from "node:crypto";

import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { clearTestDatabase } from "./database-cleanup.js";

const app = createApp();
const password = "secure-passphrase-for-movenet-tests";
const auth = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}` });
let sequence = 40_000;

const register = async (role: "agency" | "shipper"): Promise<string> => {
  const response = await request(app)
    .post("/api/v1/auth/register")
    .send({
      fullName: "Booking Test User",
      email: `booking-${randomUUID()}@example.com`,
      password,
      role
    })
    .expect(201);
  return response.body.data.accessToken as string;
};

const prepareBookableOffer = async (): Promise<{
  agencyToken: string;
  offerId: string;
  shipperToken: string;
}> => {
  const shipperToken = await register("shipper");
  const load = await request(app)
    .post("/api/v1/loads")
    .set(auth(shipperToken))
    .send({
      title: "Bookable tea pallets",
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
      deliveryWindowEnd: "2027-01-14T12:00:00.000Z"
    })
    .expect(201);
  const agencyToken = await register("agency");
  await request(app)
    .post("/api/v1/agencies")
    .set(auth(agencyToken))
    .send({ businessName: "Booking Logistics", contactPhone: "+91 98765 43210" })
    .expect(201);
  const truck = await request(app)
    .post("/api/v1/trucks")
    .set(auth(agencyToken))
    .send({
      registrationNumber: `UK 07 BK ${sequence++}`,
      bodyType: "container",
      capacityKg: 10_000
    })
    .expect(201);
  const availability = await request(app)
    .post("/api/v1/availability")
    .set(auth(agencyToken))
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
  const refreshed = await request(app)
    .post(`/api/v1/matching/availability/${availability.body.data.availability.id}/refresh`)
    .set(auth(agencyToken))
    .expect(200);
  const matchId = refreshed.body.data.matches[0].id as string;
  const offer = await request(app)
    .post("/api/v1/offers")
    .set(auth(agencyToken))
    .send({
      matchId,
      proposedPricePaise: 950_000,
      expiresAt: "2027-01-09T08:00:00.000Z"
    })
    .expect(201);

  expect(load.body.data.load.status).toBe("OPEN");
  return { agencyToken, shipperToken, offerId: offer.body.data.offer.id as string };
};

beforeEach(async () => clearTestDatabase());
afterAll(async () => prisma.$disconnect());

describe("MoveNet offers and bookings API", () => {
  it("accepts an offer idempotently and records lifecycle events", async () => {
    const prepared = await prepareBookableOffer();
    const idempotencyKey = `booking-${randomUUID()}`;

    const accepted = await request(app)
      .post(`/api/v1/bookings/offers/${prepared.offerId}/accept`)
      .set({ ...auth(prepared.shipperToken), "Idempotency-Key": idempotencyKey })
      .expect(201);
    const bookingId = accepted.body.data.booking.id as string;
    expect(accepted.body.data.replayed).toBe(false);
    expect(accepted.body.data.booking.events).toEqual([
      expect.objectContaining({ type: "BOOKING_CONFIRMED" })
    ]);

    const replay = await request(app)
      .post(`/api/v1/bookings/offers/${prepared.offerId}/accept`)
      .set({ ...auth(prepared.shipperToken), "Idempotency-Key": idempotencyKey })
      .expect(200);
    expect(replay.body.data).toMatchObject({ replayed: true, booking: { id: bookingId } });

    const started = await request(app)
      .patch(`/api/v1/bookings/${bookingId}`)
      .set(auth(prepared.agencyToken))
      .send({ status: "in_transit" })
      .expect(200);
    expect(started.body.data.booking.status).toBe("IN_TRANSIT");

    const delivered = await request(app)
      .patch(`/api/v1/bookings/${bookingId}`)
      .set(auth(prepared.agencyToken))
      .send({ status: "delivered" })
      .expect(200);
    expect(delivered.body.data.booking.events).toEqual(
      expect.arrayContaining([expect.objectContaining({ type: "DELIVERED" })])
    );
  });

  it("allows only one concurrent booking attempt for the same offer", async () => {
    const prepared = await prepareBookableOffer();
    const accept = (key: string) =>
      request(app)
        .post(`/api/v1/bookings/offers/${prepared.offerId}/accept`)
        .set({ ...auth(prepared.shipperToken), "Idempotency-Key": key });

    const responses = await Promise.all([
      accept(`booking-${randomUUID()}`),
      accept(`booking-${randomUUID()}`)
    ]);
    expect(responses.map((response) => response.status).sort()).toEqual([201, 409]);
  });

  it("does not let an agency accept its own offer", async () => {
    const prepared = await prepareBookableOffer();

    await request(app)
      .post(`/api/v1/bookings/offers/${prepared.offerId}/accept`)
      .set({ ...auth(prepared.agencyToken), "Idempotency-Key": `booking-${randomUUID()}` })
      .expect(403);
  });
});
