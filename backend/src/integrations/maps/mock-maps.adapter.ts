import type { Coordinates, GeocodedLocation, MapsAdapter, RouteEstimate } from "./maps.types.js";

const hash = (value: string): number => [...value].reduce((total, character) => ((total * 31) + character.charCodeAt(0)) >>> 0, 7);
const radians = (value: number) => (value * Math.PI) / 180;
const straightLineMeters = (origin: Coordinates, destination: Coordinates): number => {
  const earthRadius = 6_371_000;
  const latitudeDelta = radians(destination.latitude - origin.latitude);
  const longitudeDelta = radians(destination.longitude - origin.longitude);
  const a = Math.sin(latitudeDelta / 2) ** 2 + Math.cos(radians(origin.latitude)) * Math.cos(radians(destination.latitude)) * Math.sin(longitudeDelta / 2) ** 2;
  return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};
export const mockMapsAdapter: MapsAdapter = {
  async geocode(label: string): Promise<GeocodedLocation> { const seed = hash(label.toLowerCase()); return { label, coordinates: { latitude: 8 + (seed % 2800) / 100, longitude: 68 + ((seed >>> 11) % 2900) / 100 }, provider: "mock", isMock: true }; },
  async estimateRoute(origin: Coordinates, destination: Coordinates): Promise<RouteEstimate> { const distanceMeters = Math.round(straightLineMeters(origin, destination) * 1.28); return { distanceMeters, durationSeconds: Math.max(60, Math.round((distanceMeters / 1000 / 45) * 3600)), geometry: [origin, destination], provider: "mock", isMock: true }; }
};
