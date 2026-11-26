import { Router } from "express";
import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { geocode, nearbyLoads, routeEstimate } from "./geospatial.controller.js";
export const geospatialRouter = Router();
geospatialRouter.use(requireAuthentication);
geospatialRouter.post("/geocode", geocode);
geospatialRouter.post("/route-estimate", routeEstimate);
geospatialRouter.get("/loads-nearby", requireRoles("AGENCY"), nearbyLoads);
