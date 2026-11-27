import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  createMyOffer,
  listMyReceivedOffers,
  listMySentOffers,
  updateMyAgencyOffer,
  updateMyShipperOffer
} from "./offer.controller.js";

export const offerRouter = Router();

offerRouter.use(requireAuthentication);
offerRouter.use(apiRateLimiter);
offerRouter.post("/", requireRoles("AGENCY"), createMyOffer);
offerRouter.get("/sent", requireRoles("AGENCY"), listMySentOffers);
offerRouter.get("/received", requireRoles("SHIPPER"), listMyReceivedOffers);
offerRouter.patch("/:offerId/agency", requireRoles("AGENCY"), updateMyAgencyOffer);
offerRouter.patch("/:offerId/shipper", requireRoles("SHIPPER"), updateMyShipperOffer);
