import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  createMyAgencyProfile,
  getMyAgencyProfile,
  updateMyAgencyProfile
} from "./agency.controller.js";

export const agencyRouter = Router();

agencyRouter.use(requireAuthentication, requireRoles("AGENCY"));
agencyRouter.use(apiRateLimiter);

// Ownership is always derived from the active access token, never a request body.
agencyRouter.post("/", createMyAgencyProfile);
agencyRouter.get("/me", getMyAgencyProfile);
agencyRouter.patch("/me", updateMyAgencyProfile);
