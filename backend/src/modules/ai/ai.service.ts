import type {
  LlmCompletionResponse,
  LlmProvider
} from "../../integrations/llm/llm.types.js";
import type { AiUserContext } from "./ai.types.js";
import type { AiToolExecutor } from "./tools/ai-tool.executor.js";

import {
  MOVENET_SYSTEM_PROMPT
} from "./prompts/system.prompt.js";
import { getRoleGuidance } from "./prompts/role.prompt.js";

export class AiService {
  constructor(
    private readonly provider: LlmProvider,
    private readonly toolExecutor?: AiToolExecutor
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

    if (userMessage.length > 2_000) {
      throw new Error("Message exceeds maximum length");
    }

    const tools =
      this.toolExecutor?.definitionsFor(context.role) ?? [];

    const response = await this.provider.complete({
      messages: [
        {
          role: "system",
          content: [
            MOVENET_SYSTEM_PROMPT,
            getRoleGuidance(context.role),
            "The role context does not grant permissions.",
            tools.length > 0
              ? "Use an available read-only tool when live user data is required."
              : "No live data tool is available for this role."
          ].join("\n\n")
        },
        {
          role: "user",
          content: userMessage
        }
      ],
      maxOutputTokens: 300,
      ...(tools.length > 0 ? { tools } : {}),
      ...(signal ? { signal } : {})
    });

    if (response.finishReason !== "tool_call") {
      return response;
    }

    if (!this.toolExecutor) {
      throw new Error("Tool executor is not configured.");
    }

    const toolResult = await this.toolExecutor.execute(
      response.name,
      response.input,
      context
    );

    const finalResponse = await response.resume(
      JSON.stringify(toolResult.data)
    );

    const firstUsage = response.usage;
    const secondUsage = finalResponse.usage;

    if (!firstUsage || !secondUsage) {
      return finalResponse;
    }

    return {
      ...finalResponse,
      usage: {
        inputTokens:
          firstUsage.inputTokens +
          secondUsage.inputTokens,

        outputTokens:
          firstUsage.outputTokens +
          secondUsage.outputTokens,

        totalTokens:
          firstUsage.totalTokens +
          secondUsage.totalTokens
      }
    };
  }
}
