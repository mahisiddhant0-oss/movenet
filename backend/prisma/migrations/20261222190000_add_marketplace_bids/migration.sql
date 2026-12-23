CREATE TYPE "MarketplaceBidStatus" AS ENUM ('PENDING', 'WITHDRAWN', 'REJECTED', 'ACCEPTED');

CREATE TABLE "marketplace_bids" (
    "id" UUID NOT NULL,
    "load_id" UUID NOT NULL,
    "agency_id" UUID NOT NULL,
    "proposed_price_paise" INTEGER NOT NULL,
    "truck_registration" VARCHAR(20) NOT NULL,
    "truck_type" VARCHAR(100) NOT NULL,
    "driver_name" VARCHAR(120) NOT NULL,
    "proposed_pickup_at" TIMESTAMPTZ(3) NOT NULL,
    "estimated_delivery_at" TIMESTAMPTZ(3) NOT NULL,
    "message" VARCHAR(1000) NOT NULL DEFAULT '',
    "status" "MarketplaceBidStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "marketplace_bids_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "marketplace_bids_load_id_agency_id_truck_registration_key" ON "marketplace_bids"("load_id", "agency_id", "truck_registration");
CREATE INDEX "marketplace_bids_agency_id_status_created_at_idx" ON "marketplace_bids"("agency_id", "status", "created_at");
CREATE INDEX "marketplace_bids_load_id_status_created_at_idx" ON "marketplace_bids"("load_id", "status", "created_at");

ALTER TABLE "marketplace_bids" ADD CONSTRAINT "marketplace_bids_load_id_fkey" FOREIGN KEY ("load_id") REFERENCES "loads"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "marketplace_bids" ADD CONSTRAINT "marketplace_bids_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
