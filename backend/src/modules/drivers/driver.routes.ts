import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import {
  createMyDriver,
  getMyDriver,
  listMyDrivers,
  updateMyDriver
} from "./driver.controller.js";

export const driverRouter = Router();

driverRouter.use(requireAuthentication, requireRoles("AGENCY"));

driverRouter.post("/", createMyDriver);
driverRouter.get("/", listMyDrivers);
driverRouter.get("/:driverId", getMyDriver);
driverRouter.patch("/:driverId", updateMyDriver);
