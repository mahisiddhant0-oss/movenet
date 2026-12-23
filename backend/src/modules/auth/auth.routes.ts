import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { authRateLimiter } from "../../middleware/rate-limit.js";
import { beginGoogleOAuth, beginMicrosoftOAuth, completeGoogleOAuth, completeMicrosoftOAuth, login, logout, me, refresh, register, requestVerificationEmail, verifyVerificationEmail } from "./auth.controller.js";

export const authRouter = Router();

authRouter.use(authRateLimiter);
authRouter.get("/oauth/google", beginGoogleOAuth);
authRouter.get("/oauth/google/callback", completeGoogleOAuth);
authRouter.get("/oauth/microsoft", beginMicrosoftOAuth);
authRouter.get("/oauth/microsoft/callback", completeMicrosoftOAuth);
authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.post("/email-verification/request", requireAuthentication, requestVerificationEmail);
authRouter.post("/email-verification/verify", requireAuthentication, verifyVerificationEmail);
authRouter.get("/me", requireAuthentication, me);
