import { Router } from "express";

import { requireAuthentication } from "../../middleware/authentication.js";
import { login, logout, me, refresh, register } from "./auth.controller.js";

export const authRouter = Router();

authRouter.post("/register", register);
authRouter.post("/login", login);
authRouter.post("/refresh", refresh);
authRouter.post("/logout", logout);
authRouter.get("/me", requireAuthentication, me);
