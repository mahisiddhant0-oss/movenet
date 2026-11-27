import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  createMyTruck,
  getMyTruck,
  listMyTrucks,
  updateMyTruck
} from "./truck.controller.js";

export const truckRouter = Router();

truckRouter.use(requireAuthentication, requireRoles("AGENCY"));
truckRouter.use(apiRateLimiter);

truckRouter.post("/", createMyTruck);
truckRouter.get("/", listMyTrucks);
truckRouter.get("/:truckId", getMyTruck);
truckRouter.patch("/:truckId", updateMyTruck);
