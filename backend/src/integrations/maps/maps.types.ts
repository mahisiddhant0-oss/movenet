export type Coordinates = { latitude: number; longitude: number };
export type GeocodedLocation = { label: string; coordinates: Coordinates; provider: "google" | "openstreetmap" | "mock"; isMock: boolean };
export type RouteEstimate = { distanceMeters: number; durationSeconds: number; geometry: Coordinates[]; provider: "google" | "openstreetmap" | "mock"; isMock: boolean };
export interface MapsAdapter { geocode(label: string): Promise<GeocodedLocation>; estimateRoute(origin: Coordinates, destination: Coordinates): Promise<RouteEstimate>; }
