import { z } from "zod";

import { AppError } from "../../shared/errors/app-error.js";

const chatSchema = z
  .object({
    message: z
      .string()
      .trim()
      .min(1, "Message cannot be empty.")
      .max(2_000, "Message cannot exceed 2,000 characters."),
    conversationId: z.string().uuid().optional()
  })
  .strict();

export const parseAiChat = (
  value: unknown
): { message: string; conversationId?: string } => {
  const result = chatSchema.safeParse(value);

  if (result.success) {
    return {
      message: result.data.message,
      ...(result.data.conversationId
        ? { conversationId: result.data.conversationId }
        : {})
    };
  }

  const details: Record<string, string[]> = {};
  for (const issue of result.error.issues) {
    const key = typeof issue.path[0] === "string" ? issue.path[0] : "form";
    (details[key] ??= []).push(issue.message);
  }

  throw new AppError({
    code: "VALIDATION_ERROR",
    message: "The AI chat request is invalid.",
    statusCode: 400,
    details
  });
};
