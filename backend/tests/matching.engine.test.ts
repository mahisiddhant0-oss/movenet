import { describe, expect, it } from "vitest";

import { evaluateLoadForAvailability } from "../src/modules/matching/matching.engine.js";

const availability = {
  id: "availability-1",
  originLabel: "Origin",
  originCoordinates: { latitude: 30, longitude: 78 },
  destinationLabel: "Destination",
  destinationCoordinates: { latitude: 26, longitude: 91 },
  availableFrom: new Date("2027-01-10T08:00:00.000Z"),
  availableUntil: new Date("2027-01-15T08:00:00.000Z"),
  truck: { bodyType: "CONTAINER" as const, capacityKg: 10_000 }
};

const load = {
  id: "load-1",
  title: "General cargo",
  cargoDescription: "Pallets",
  cargoCategory: "GENERAL" as const,
  requiredCapacityKg: 4_000,
  quotedBudgetPaise: 1_000_000,
  pickupLabel: "Pickup",
  pickupCoordinates: { latitude: 30, longitude: 78 },
  deliveryLabel: "Delivery",
  deliveryCoordinates: { latitude: 26, longitude: 91 },
  pickupWindowStart: new Date("2027-01-10T08:00:00.000Z"),
  pickupWindowEnd: new Date("2027-01-11T08:00:00.000Z"),
  deliveryWindowStart: new Date("2027-01-11T08:00:00.000Z"),
  deliveryWindowEnd: new Date("2027-01-14T08:00:00.000Z")
};

const route = async (
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number }
) => ({
  distanceMeters:
    origin.latitude === destination.latitude && origin.longitude === destination.longitude
      ? 0
      : 1_000,
  durationSeconds:
    origin.latitude === destination.latitude && origin.longitude === destination.longitude
      ? 0
      : 60,
  provider: "mock" as const,
  isMock: true
});

describe("matching engine", () => {
  it("rejects capacity and cargo failures before calling routing", async () => {
    const capacityFailure = await evaluateLoadForAvailability(
      availability,
      { ...load, requiredCapacityKg: 20_000 },
      route
    );
    expect("reasons" in capacityFailure).toBe(true);

    const cargoFailure = await evaluateLoadForAvailability(
      availability,
      { ...load, cargoCategory: "LIQUID" },
      route
    );
    expect("reasons" in cargoFailure).toBe(true);
  });

  it("calculates a normalized explainable score for an eligible candidate", async () => {
    const result = await evaluateLoadForAvailability(availability, load, route);
    if ("reasons" in result) throw new Error("Expected an eligible match.");

    expect(result.explanation).toMatchObject({
      version: 1,
      isMockRoute: true,
      scoreBps: expect.any(Number)
    });
    expect(result.explanation.scoreBps).toBeGreaterThanOrEqual(0);
    expect(result.explanation.scoreBps).toBeLessThanOrEqual(10_000);
  });
});
