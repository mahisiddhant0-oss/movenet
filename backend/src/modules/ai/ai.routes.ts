import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { requireRoles } from "../../middleware/authorization.js";
import { aiRateLimiter } from "../../middleware/rate-limit.js";
import { createChatController } from "./ai.controller.js";
import { getAiService } from "./ai.container.js";

export const createAiRouter = (resolveAiService = getAiService) => {
  const router = Router();

  router.use(requireAuthentication);
  router.use(requireRoles("SHIPPER", "AGENCY"));
  router.use(aiRateLimiter);
  router.post("/chat", createChatController(resolveAiService));

  return router;
};

export const aiRouter = createAiRouter();
