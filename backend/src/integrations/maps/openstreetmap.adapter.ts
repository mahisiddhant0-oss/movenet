import { AppError } from "../../shared/errors/app-error.js";
import type { Coordinates, GeocodedLocation, MapsAdapter, RouteEstimate } from "./maps.types.js";

type NominatimResult = { lat: string; lon: string; display_name: string };
export const openStreetMapAdapter: MapsAdapter = {
  async geocode(label: string): Promise<GeocodedLocation> {
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", label);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");
    url.searchParams.set("countrycodes", "in");
    const response = await fetch(url, { headers: { "User-Agent": "MoveNet-local-demo/0.1" } });
    if (!response.ok) throw new AppError({ code: "MAPS_UNAVAILABLE", message: "OpenStreetMap could not find that location right now.", statusCode: 503 });
    const results = await response.json() as NominatimResult[];
    const result = results[0];
    if (!result) throw new AppError({ code: "LOCATION_NOT_FOUND", message: "We could not find this location on OpenStreetMap.", statusCode: 404 });
    return { label: result.display_name, coordinates: { latitude: Number(result.lat), longitude: Number(result.lon) }, provider: "openstreetmap", isMock: false };
  },
  async estimateRoute(origin: Coordinates, destination: Coordinates): Promise<RouteEstimate> {
    const url = new URL(`https://router.project-osrm.org/route/v1/driving/${origin.longitude},${origin.latitude};${destination.longitude},${destination.latitude}`);
    url.searchParams.set("overview", "full");
    url.searchParams.set("geometries", "geojson");
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000), headers: { "User-Agent": "MoveNet-local-demo/0.1" } });
    if (!response.ok) throw new AppError({ code: "MAPS_UNAVAILABLE", message: "The driving route could not be created right now.", statusCode: 503 });
    const data = await response.json() as { code: string; routes: Array<{ distance: number; duration: number; geometry: { coordinates: [number, number][] } }> };
    const route = data.routes[0];
    if (data.code !== "Ok" || !route) throw new AppError({ code: "MAPS_UNAVAILABLE", message: "The driving route could not be created right now.", statusCode: 503 });
    return { distanceMeters: Math.round(route.distance), durationSeconds: Math.round(route.duration), geometry: route.geometry.coordinates.map(([longitude, latitude]) => ({ latitude, longitude })), provider: "openstreetmap", isMock: false };
  }
};
