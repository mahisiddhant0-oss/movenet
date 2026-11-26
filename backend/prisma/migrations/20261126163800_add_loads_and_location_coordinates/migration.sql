-- CreateEnum
CREATE TYPE "LoadStatus" AS ENUM ('OPEN', 'CANCELLED', 'BOOKED');

-- CreateTable
CREATE TABLE "loads" (
    "id" UUID NOT NULL,
    "shipper_user_id" UUID NOT NULL,
    "title" VARCHAR(160) NOT NULL,
    "cargo_description" VARCHAR(1000) NOT NULL,
    "required_capacity_kg" INTEGER NOT NULL,
    "pickup_label" VARCHAR(160) NOT NULL,
    "pickup_latitude" DECIMAL(9,6),
    "pickup_longitude" DECIMAL(9,6),
    "delivery_label" VARCHAR(160) NOT NULL,
    "delivery_latitude" DECIMAL(9,6),
    "delivery_longitude" DECIMAL(9,6),
    "pickup_window_start" TIMESTAMPTZ(3) NOT NULL,
    "pickup_window_end" TIMESTAMPTZ(3) NOT NULL,
    "delivery_window_start" TIMESTAMPTZ(3) NOT NULL,
    "delivery_window_end" TIMESTAMPTZ(3) NOT NULL,
    "status" "LoadStatus" NOT NULL DEFAULT 'OPEN',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "loads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "loads_shipper_user_id_status_created_at_idx" ON "loads"("shipper_user_id", "status", "created_at");

-- CreateIndex
CREATE INDEX "loads_status_pickup_window_start_idx" ON "loads"("status", "pickup_window_start");

-- AddForeignKey
ALTER TABLE "loads" ADD CONSTRAINT "loads_shipper_user_id_fkey" FOREIGN KEY ("shipper_user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
