import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  getAgencies, getAuditLogs, getBookings, getLoads, getOverview, getTrucks, getUsers,
  patchAgencyVerification, patchUserStatus
} from "./admin.controller.js";

export const adminRouter = Router();

adminRouter.use(requireAuthentication);
adminRouter.use(requireRoles("ADMIN"));
adminRouter.use(apiRateLimiter);
adminRouter.get("/overview", getOverview);
adminRouter.get("/users", getUsers);
adminRouter.patch("/users/:userId/status", patchUserStatus);
adminRouter.get("/agencies", getAgencies);
adminRouter.patch("/agencies/:agencyId/verification", patchAgencyVerification);
adminRouter.get("/loads", getLoads);
adminRouter.get("/trucks", getTrucks);
adminRouter.get("/bookings", getBookings);
adminRouter.get("/audit-logs", getAuditLogs);
