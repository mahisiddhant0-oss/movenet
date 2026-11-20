import type { NextFunction, Request, Response } from "express";

import type { UserRole } from "../generated/prisma/client.js";
import { AppError } from "../shared/errors/app-error.js";

export const requireRoles = (...roles: UserRole[]) =>
  (request: Request, _response: Response, next: NextFunction): void => {
    const currentUser = request.auth?.user;

    if (!currentUser) {
      next(
        new AppError({
          code: "AUTHENTICATION_REQUIRED",
          message: "A valid access token is required.",
          statusCode: 401
        })
      );
      return;
    }

    if (!roles.includes(currentUser.role)) {
      next(
        new AppError({
          code: "ACCESS_DENIED",
          message: "You do not have permission to perform this action.",
          statusCode: 403
        })
      );
      return;
    }

    next();
  };
