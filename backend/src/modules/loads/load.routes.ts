import { Router } from "express";
import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import { createMyLoad, getMyLoad, listMarketplaceLoads, listMyLoads, updateMyLoad } from "./load.controller.js";
export const loadRouter = Router();
loadRouter.use(requireAuthentication, requireRoles("SHIPPER"));
loadRouter.use(apiRateLimiter);
loadRouter.post("/", createMyLoad);
loadRouter.get("/", listMyLoads);
loadRouter.get("/:loadId", getMyLoad);
loadRouter.patch("/:loadId", updateMyLoad);

// Agencies receive only active jobs, while the shipper-only router above
// continues to protect a shipper's full history and mutations.
export const marketplaceLoadRouter = Router();
marketplaceLoadRouter.use(requireAuthentication, requireRoles("AGENCY"));
marketplaceLoadRouter.use(apiRateLimiter);
marketplaceLoadRouter.get("/loads", listMarketplaceLoads);
