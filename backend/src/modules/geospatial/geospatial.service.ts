import { postgresPool } from "../../integrations/postgres/client.js";
import { estimateRoute, geocodeLocation } from "../../integrations/maps/maps.service.js";
import type { Coordinates } from "../../integrations/maps/maps.types.js";

type NearbyLoadRow = { id: string; title: string; requiredCapacityKg: number; pickupLabel: string; deliveryLabel: string; pickupDistanceMeters: number };
export const findNearbyOpenLoads = async (point: Coordinates, radiusKm: number, limit: number): Promise<NearbyLoadRow[]> => {
  const result = await postgresPool.query<NearbyLoadRow>(`SELECT id, title, required_capacity_kg AS "requiredCapacityKg", pickup_label AS "pickupLabel", delivery_label AS "deliveryLabel", ST_Distance(pickup_geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) AS "pickupDistanceMeters" FROM loads WHERE status = 'OPEN' AND pickup_geography IS NOT NULL AND ST_DWithin(pickup_geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3) ORDER BY pickup_geography <-> ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography LIMIT $4`, [point.longitude, point.latitude, radiusKm * 1000, limit]);
  return result.rows.map((row) => ({ ...row, pickupDistanceMeters: Math.round(Number(row.pickupDistanceMeters)) }));
};
export { estimateRoute, geocodeLocation };
