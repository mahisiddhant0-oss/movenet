-- Stage 6 and 7 add explainable match snapshots plus a single-load booking workflow.
-- A match is derived data; booking state remains protected by PostgreSQL constraints.

ALTER TYPE "TruckAvailabilityStatus" ADD VALUE IF NOT EXISTS 'BOOKED';

CREATE TYPE "CargoCategory" AS ENUM (
  'GENERAL',
  'PERISHABLE',
  'LIQUID',
  'HAZARDOUS',
  'OVERSIZED'
);

CREATE TYPE "MatchStatus" AS ENUM ('ACTIVE', 'STALE', 'OFFERED', 'BOOKED');
CREATE TYPE "OfferStatus" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED', 'WITHDRAWN', 'EXPIRED');
CREATE TYPE "BookingStatus" AS ENUM ('CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED');
CREATE TYPE "ShipmentEventType" AS ENUM ('BOOKING_CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'CANCELLED');

ALTER TABLE "loads"
  ADD COLUMN "cargo_category" "CargoCategory" NOT NULL DEFAULT 'GENERAL',
  ADD COLUMN "quoted_budget_paise" INTEGER,
  ADD CONSTRAINT "loads_quoted_budget_paise_positive"
    CHECK ("quoted_budget_paise" IS NULL OR "quoted_budget_paise" > 0);

CREATE TABLE "matches" (
  "id" UUID NOT NULL,
  "load_id" UUID NOT NULL,
  "availability_id" UUID NOT NULL,
  "status" "MatchStatus" NOT NULL DEFAULT 'ACTIVE',
  "route_compatibility_bps" INTEGER NOT NULL,
  "profitability_bps" INTEGER NOT NULL,
  "time_compatibility_bps" INTEGER NOT NULL,
  "capacity_utilization_bps" INTEGER NOT NULL,
  "score_bps" INTEGER NOT NULL,
  "estimated_detour_meters" INTEGER NOT NULL,
  "estimated_detour_seconds" INTEGER NOT NULL,
  "estimated_profitability_paise" INTEGER,
  "explanation" JSONB NOT NULL,
  "maps_provider" VARCHAR(20) NOT NULL,
  "is_mock_route" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "matches_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "matches_load_availability_unique" UNIQUE ("load_id", "availability_id"),
  CONSTRAINT "matches_route_compatibility_bps_range" CHECK ("route_compatibility_bps" BETWEEN 0 AND 10000),
  CONSTRAINT "matches_profitability_bps_range" CHECK ("profitability_bps" BETWEEN 0 AND 10000),
  CONSTRAINT "matches_time_compatibility_bps_range" CHECK ("time_compatibility_bps" BETWEEN 0 AND 10000),
  CONSTRAINT "matches_capacity_utilization_bps_range" CHECK ("capacity_utilization_bps" BETWEEN 0 AND 10000),
  CONSTRAINT "matches_score_bps_range" CHECK ("score_bps" BETWEEN 0 AND 10000),
  CONSTRAINT "matches_detour_nonnegative" CHECK ("estimated_detour_meters" >= 0 AND "estimated_detour_seconds" >= 0)
);

CREATE TABLE "offers" (
  "id" UUID NOT NULL,
  "match_id" UUID NOT NULL,
  "agency_id" UUID NOT NULL,
  "proposed_price_paise" INTEGER NOT NULL,
  "currency" CHAR(3) NOT NULL DEFAULT 'INR',
  "expires_at" TIMESTAMPTZ(3) NOT NULL,
  "status" "OfferStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "offers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "offers_match_agency_unique" UNIQUE ("match_id", "agency_id"),
  CONSTRAINT "offers_price_positive" CHECK ("proposed_price_paise" > 0)
);

CREATE TABLE "bookings" (
  "id" UUID NOT NULL,
  "offer_id" UUID NOT NULL,
  "load_id" UUID NOT NULL,
  "availability_id" UUID NOT NULL,
  "shipper_user_id" UUID NOT NULL,
  "agency_id" UUID NOT NULL,
  "idempotency_key" VARCHAR(128) NOT NULL,
  "request_fingerprint" CHAR(64) NOT NULL,
  "status" "BookingStatus" NOT NULL DEFAULT 'CONFIRMED',
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(3) NOT NULL,

  CONSTRAINT "bookings_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "bookings_offer_id_key" UNIQUE ("offer_id"),
  CONSTRAINT "bookings_load_id_key" UNIQUE ("load_id"),
  CONSTRAINT "bookings_availability_id_key" UNIQUE ("availability_id"),
  CONSTRAINT "bookings_shipper_idempotency_key_unique" UNIQUE ("shipper_user_id", "idempotency_key")
);

CREATE TABLE "shipment_events" (
  "id" UUID NOT NULL,
  "booking_id" UUID NOT NULL,
  "actor_user_id" UUID NOT NULL,
  "type" "ShipmentEventType" NOT NULL,
  "details" JSONB,
  "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "shipment_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "matches_availability_id_status_score_bps_idx"
  ON "matches"("availability_id", "status", "score_bps");
CREATE INDEX "matches_load_id_status_score_bps_idx"
  ON "matches"("load_id", "status", "score_bps");
CREATE INDEX "offers_agency_id_status_created_at_idx"
  ON "offers"("agency_id", "status", "created_at");
CREATE INDEX "offers_match_id_status_idx" ON "offers"("match_id", "status");
CREATE INDEX "offers_expires_at_idx" ON "offers"("expires_at");
CREATE INDEX "bookings_shipper_user_id_status_created_at_idx"
  ON "bookings"("shipper_user_id", "status", "created_at");
CREATE INDEX "bookings_agency_id_status_created_at_idx"
  ON "bookings"("agency_id", "status", "created_at");
CREATE INDEX "shipment_events_booking_id_created_at_idx"
  ON "shipment_events"("booking_id", "created_at");

ALTER TABLE "matches"
  ADD CONSTRAINT "matches_load_id_fkey"
    FOREIGN KEY ("load_id") REFERENCES "loads"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "matches_availability_id_fkey"
    FOREIGN KEY ("availability_id") REFERENCES "truck_availabilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "offers"
  ADD CONSTRAINT "offers_match_id_fkey"
    FOREIGN KEY ("match_id") REFERENCES "matches"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "offers_agency_id_fkey"
    FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "bookings"
  ADD CONSTRAINT "bookings_offer_id_fkey"
    FOREIGN KEY ("offer_id") REFERENCES "offers"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "bookings_load_id_fkey"
    FOREIGN KEY ("load_id") REFERENCES "loads"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "bookings_availability_id_fkey"
    FOREIGN KEY ("availability_id") REFERENCES "truck_availabilities"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "bookings_shipper_user_id_fkey"
    FOREIGN KEY ("shipper_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "bookings_agency_id_fkey"
    FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "shipment_events"
  ADD CONSTRAINT "shipment_events_booking_id_fkey"
    FOREIGN KEY ("booking_id") REFERENCES "bookings"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  ADD CONSTRAINT "shipment_events_actor_user_id_fkey"
    FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
