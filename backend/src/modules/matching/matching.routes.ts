import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  getMyAvailabilityMatches,
  getMyLoadMatches,
  refreshMyAvailabilityMatches
} from "./matching.controller.js";

export const matchingRouter = Router();

matchingRouter.use(requireAuthentication);
matchingRouter.use(apiRateLimiter);
matchingRouter.post(
  "/availability/:availabilityId/refresh",
  requireRoles("AGENCY"),
  refreshMyAvailabilityMatches
);
matchingRouter.get(
  "/availability/:availabilityId",
  requireRoles("AGENCY"),
  getMyAvailabilityMatches
);
matchingRouter.get("/load/:loadId", requireRoles("SHIPPER"), getMyLoadMatches);
