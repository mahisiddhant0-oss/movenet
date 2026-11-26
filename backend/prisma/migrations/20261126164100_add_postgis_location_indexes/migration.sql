-- Prisma does not model PostGIS geography columns directly. These generated columns
-- are derived from validated latitude/longitude fields and remain query-only.
CREATE EXTENSION IF NOT EXISTS postgis;

ALTER TABLE "loads"
  ADD COLUMN "pickup_geography" geography(Point, 4326)
    GENERATED ALWAYS AS (
      CASE WHEN "pickup_latitude" IS NULL OR "pickup_longitude" IS NULL THEN NULL
      ELSE ST_SetSRID(ST_MakePoint("pickup_longitude", "pickup_latitude"), 4326)::geography
      END
    ) STORED,
  ADD COLUMN "delivery_geography" geography(Point, 4326)
    GENERATED ALWAYS AS (
      CASE WHEN "delivery_latitude" IS NULL OR "delivery_longitude" IS NULL THEN NULL
      ELSE ST_SetSRID(ST_MakePoint("delivery_longitude", "delivery_latitude"), 4326)::geography
      END
    ) STORED;

ALTER TABLE "truck_availabilities"
  ADD COLUMN "origin_geography" geography(Point, 4326)
    GENERATED ALWAYS AS (
      CASE WHEN "origin_latitude" IS NULL OR "origin_longitude" IS NULL THEN NULL
      ELSE ST_SetSRID(ST_MakePoint("origin_longitude", "origin_latitude"), 4326)::geography
      END
    ) STORED,
  ADD COLUMN "destination_geography" geography(Point, 4326)
    GENERATED ALWAYS AS (
      CASE WHEN "destination_latitude" IS NULL OR "destination_longitude" IS NULL THEN NULL
      ELSE ST_SetSRID(ST_MakePoint("destination_longitude", "destination_latitude"), 4326)::geography
      END
    ) STORED;

CREATE INDEX "loads_pickup_geography_gist_idx" ON "loads" USING GIST ("pickup_geography");
CREATE INDEX "loads_delivery_geography_gist_idx" ON "loads" USING GIST ("delivery_geography");
CREATE INDEX "truck_availabilities_origin_geography_gist_idx" ON "truck_availabilities" USING GIST ("origin_geography");
CREATE INDEX "truck_availabilities_destination_geography_gist_idx" ON "truck_availabilities" USING GIST ("destination_geography");
