-- AlterTable
ALTER TABLE "truck_availabilities" ADD COLUMN     "destination_latitude" DECIMAL(9,6),
ADD COLUMN     "destination_longitude" DECIMAL(9,6),
ADD COLUMN     "origin_latitude" DECIMAL(9,6),
ADD COLUMN     "origin_longitude" DECIMAL(9,6);
