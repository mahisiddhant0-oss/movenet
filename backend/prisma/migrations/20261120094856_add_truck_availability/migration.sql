-- CreateEnum
CREATE TYPE "TruckAvailabilityStatus" AS ENUM ('PUBLISHED', 'CANCELLED');

-- CreateTable
CREATE TABLE "truck_availabilities" (
    "id" UUID NOT NULL,
    "agency_id" UUID NOT NULL,
    "truck_id" UUID NOT NULL,
    "driver_id" UUID,
    "origin_label" VARCHAR(160) NOT NULL,
    "destination_label" VARCHAR(160) NOT NULL,
    "available_from" TIMESTAMPTZ(3) NOT NULL,
    "available_until" TIMESTAMPTZ(3) NOT NULL,
    "status" "TruckAvailabilityStatus" NOT NULL DEFAULT 'PUBLISHED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "truck_availabilities_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "truck_availabilities_valid_window" CHECK ("available_until" > "available_from")
);

-- CreateIndex
CREATE INDEX "truck_availabilities_agency_id_status_available_from_idx" ON "truck_availabilities"("agency_id", "status", "available_from");

-- CreateIndex
CREATE INDEX "truck_availabilities_truck_id_available_from_idx" ON "truck_availabilities"("truck_id", "available_from");

-- AddForeignKey
ALTER TABLE "truck_availabilities" ADD CONSTRAINT "truck_availabilities_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "truck_availabilities" ADD CONSTRAINT "truck_availabilities_truck_id_fkey" FOREIGN KEY ("truck_id") REFERENCES "trucks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "truck_availabilities" ADD CONSTRAINT "truck_availabilities_driver_id_fkey" FOREIGN KEY ("driver_id") REFERENCES "drivers"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- A published truck (and an assigned driver) cannot be scheduled for overlapping
-- availability windows. [) treats an end time equal to the next start time as valid.
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "truck_availabilities" ADD CONSTRAINT "truck_availabilities_no_published_truck_overlap"
EXCLUDE USING GIST (
    "truck_id" WITH =,
    tstzrange("available_from", "available_until", '[)') WITH &&
) WHERE ("status" = 'PUBLISHED');

ALTER TABLE "truck_availabilities" ADD CONSTRAINT "truck_availabilities_no_published_driver_overlap"
EXCLUDE USING GIST (
    "driver_id" WITH =,
    tstzrange("available_from", "available_until", '[)') WITH &&
) WHERE ("status" = 'PUBLISHED' AND "driver_id" IS NOT NULL);
