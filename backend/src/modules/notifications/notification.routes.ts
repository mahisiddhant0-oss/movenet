import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { apiRateLimiter } from "../../middleware/rate-limit.js";
import {
  listMyNotifications,
  readAllMyNotifications,
  readMyNotification
} from "./notification.controller.js";

export const notificationRouter = Router();

notificationRouter.use(requireAuthentication);
notificationRouter.use(apiRateLimiter);
notificationRouter.get("/", listMyNotifications);
notificationRouter.patch("/read-all", readAllMyNotifications);
notificationRouter.patch("/:notificationId/read", readMyNotification);
