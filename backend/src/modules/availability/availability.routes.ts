import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import { createMyAvailability, getMyAvailability, listMyAvailability, updateMyAvailability } from "./availability.controller.js";

export const availabilityRouter = Router();
availabilityRouter.use(requireAuthentication, requireRoles("AGENCY"));
availabilityRouter.use(apiRateLimiter);
availabilityRouter.post("/", createMyAvailability);
availabilityRouter.get("/", listMyAvailability);
availabilityRouter.get("/:availabilityId", getMyAvailability);
availabilityRouter.patch("/:availabilityId", updateMyAvailability);
