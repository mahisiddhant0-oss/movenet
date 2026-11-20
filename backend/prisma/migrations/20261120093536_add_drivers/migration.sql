-- CreateEnum
CREATE TYPE "DriverStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateTable
CREATE TABLE "drivers" (
    "id" UUID NOT NULL,
    "agency_id" UUID NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "phone" VARCHAR(25) NOT NULL,
    "license_number" VARCHAR(40) NOT NULL,
    "license_expires_at" DATE NOT NULL,
    "status" "DriverStatus" NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "drivers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "drivers_license_number_key" ON "drivers"("license_number");

-- CreateIndex
CREATE INDEX "drivers_agency_id_status_created_at_idx" ON "drivers"("agency_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "drivers_agency_id_created_at_id_idx" ON "drivers"("agency_id", "created_at", "id");

-- AddForeignKey
ALTER TABLE "drivers" ADD CONSTRAINT "drivers_agency_id_fkey" FOREIGN KEY ("agency_id") REFERENCES "agencies"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
