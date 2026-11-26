import type { NextFunction, Request, Response } from "express";
import { estimateRoute, findNearbyOpenLoads, geocodeLocation } from "./geospatial.service.js";
import { parseGeocode, parseNearby, parseRoute } from "./geospatial.schemas.js";
export const geocode = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { response.status(200).json({ success: true, data: { location: await geocodeLocation(parseGeocode(request.body).label) } }); } catch (error) { next(error); } };
export const routeEstimate = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { const input = parseRoute(request.body); response.status(200).json({ success: true, data: { route: await estimateRoute(input.origin, input.destination) } }); } catch (error) { next(error); } };
export const nearbyLoads = async (request: Request, response: Response, next: NextFunction): Promise<void> => { try { const input = parseNearby(request.query); response.status(200).json({ success: true, data: { loads: await findNearbyOpenLoads(input, input.radiusKm, input.limit) } }); } catch (error) { next(error); } };
