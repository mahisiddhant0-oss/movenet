-- CreateEnum
CREATE TYPE "TruckBodyType" AS ENUM ('OPEN_BODY', 'CONTAINER', 'FLATBED', 'TANKER', 'REFRIGERATED', 'OTHER');

-- CreateEnum
CREATE TYPE "TruckStatus" AS ENUM ('ACTIVE', 'INACTIVE', 'MAINTENANCE', 'RETIRED');

-- CreateTable
CREATE TABLE "trucks" (
    "id" UUID NOT NULL,
    "agency_id" UUID NOT NULL,
    "registration_number" VARCHAR(20) NOT NULL,
    "body_type" "TruckBodyType" NOT NULL,
    "capacity_kg" INTEGER NOT NULL,
    "status" "TruckStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "trucks_pkey" PRIMARY KEY ("id")
);

-- API validation is useful, but the database remains the final integrity boundary.
ALTER TABLE "trucks"
  ADD CONSTRAINT "trucks_capacity_kg_positive_check" CHECK ("capacity_kg" > 0);

-- CreateIndex
CREATE UNIQUE INDEX "trucks_registration_number_key" ON "trucks"("registration_number");

-- CreateIndex
CREATE INDEX "trucks_agency_id_status_created_at_idx" ON "trucks"("agency_id", "status", "created_at");

-- AddForeignKey
ALTER TABLE "trucks" ADD CONSTRAINT "trucks_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
