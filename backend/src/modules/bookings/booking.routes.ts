import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  acceptMyOffer,
  getMyBooking,
  listMyBookings,
  updateMyBooking
} from "./booking.controller.js";

export const bookingRouter = Router();

bookingRouter.use(requireAuthentication);
bookingRouter.use(apiRateLimiter);
bookingRouter.post("/offers/:offerId/accept", requireRoles("SHIPPER"), acceptMyOffer);
bookingRouter.get("/", requireRoles("AGENCY", "SHIPPER"), listMyBookings);
bookingRouter.get("/:bookingId", requireRoles("AGENCY", "SHIPPER"), getMyBooking);
bookingRouter.patch("/:bookingId", requireRoles("AGENCY", "SHIPPER"), updateMyBooking);
