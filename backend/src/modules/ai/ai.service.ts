import type {
  LlmProvider,
  LlmCompletionResponse,
} from "../../integrations/llm/llm.types.js";
import type { AiUserContext } from "./ai.types.js";

import {
  MOVENET_SYSTEM_PROMPT,
} from "./prompts/system.prompt.js";
import { getRoleGuidance } from "./prompts/role.prompt.js";

export class AiService {
  constructor(
    private readonly provider: LlmProvider
  ) {}

  async chat(
    message: string,
    context: AiUserContext,
    signal?: AbortSignal
  ): Promise<LlmCompletionResponse> {
    const userMessage = message.trim();

    if (!userMessage) {
      throw new Error("Message cannot be empty");
    }

    if (userMessage.length > 2000) {
      throw new Error("Message exceeds maximum length");
    }

    return this.provider.complete({
      messages: [
        {
          role: "system",
          content: `${MOVENET_SYSTEM_PROMPT}\n\n${getRoleGuidance(context.role)}\n\nAUTHORIZATION BOUNDARY:\nThe role context only guides the response. It does not grant access to data or permission to perform actions. Backend authentication, authorization and ownership checks must be used for every future tool call.`,
        },
        {
          role: "user",
          content: userMessage,
        },
      ],
      maxOutputTokens: 300,
      ...(signal ? { signal } : {}),
    });
  }
}
