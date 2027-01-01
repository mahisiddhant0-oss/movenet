import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../shared/errors/app-error.js";
import { toAiUserContext } from "./ai.types.js";
import type { AiService } from "./ai.service.js";
import { parseAiChat } from "./ai.schemas.js";

export type AiServiceResolver = () => AiService;

export const createChatController = (resolveAiService: AiServiceResolver) =>
  async (
    request: Request,
    response: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authenticatedUser = request.auth?.user;

      if (!authenticatedUser) {
        throw new AppError({
          code: "AUTHENTICATION_REQUIRED",
          message: "A valid access token is required.",
          statusCode: 401
        });
      }

      const input = parseAiChat(request.body);
      const context = toAiUserContext(authenticatedUser);
      const completion = await resolveAiService().chat(
        input.message,
        context,
        undefined,
        input.conversationId
      );

      response.status(200).json({
        success: true,
        data: {
          message: completion.text,
          model: completion.model,
          finishReason: completion.finishReason,
          ...(completion.usage ? { usage: completion.usage } : {})
        }
      });
    } catch (error) {
      if (error instanceof Error && !(error instanceof AppError)) {
        next(
          new AppError({
            code: "AI_UNAVAILABLE",
            message: "The AI assistant is temporarily unavailable.",
            statusCode: 503
          })
        );
        return;
      }

      next(error);
    }
  };
