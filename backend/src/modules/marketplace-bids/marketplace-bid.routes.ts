import { Router } from "express";
import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import { createMyMarketplaceBid, listMyMarketplaceBids, listReceivedMarketplaceBids, rejectMyReceivedMarketplaceBid } from "./marketplace-bid.controller.js";

export const marketplaceBidRouter = Router();
marketplaceBidRouter.use(requireAuthentication, apiRateLimiter);
marketplaceBidRouter.post("/", requireRoles("AGENCY"), createMyMarketplaceBid);
marketplaceBidRouter.get("/sent", requireRoles("AGENCY"), listMyMarketplaceBids);
marketplaceBidRouter.get("/received", requireRoles("SHIPPER"), listReceivedMarketplaceBids);
marketplaceBidRouter.patch("/:bidId/reject", requireRoles("SHIPPER"), rejectMyReceivedMarketplaceBid);
