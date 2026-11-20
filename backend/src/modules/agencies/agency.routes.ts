import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import {
  createMyAgencyProfile,
  getMyAgencyProfile,
  updateMyAgencyProfile
} from "./agency.controller.js";

export const agencyRouter = Router();

agencyRouter.use(requireAuthentication, requireRoles("AGENCY"));

// Ownership is always derived from the active access token, never a request body.
agencyRouter.post("/", createMyAgencyProfile);
agencyRouter.get("/me", getMyAgencyProfile);
agencyRouter.patch("/me", updateMyAgencyProfile);
