import OpenAI from "openai";

import type {
  LlmProvider,
  LlmCompletionRequest,
  LlmCompletionResponse,
} from "./llm.types.ts";

export function createOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;

  if (process.env.OPENAI_ENABLED !== "true") {
    throw new Error("AI functionality is disabled");
  }

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY is not configured");
  }

  const timeout = Number(
    process.env.OPENAI_TIMEOUT_MS ?? "30000"
  );

  if (!Number.isFinite(timeout) || timeout <= 0) {
    throw new Error("Invalid OpenAI timeout configuration");
  }

  return new OpenAI({
    apiKey,
    timeout,
    maxRetries: 0,
  });
}

export class OpenAIProvider implements LlmProvider {
  private readonly client: OpenAI;
  private readonly model: string;
  private readonly maxOutputTokens: number;

  constructor() {
    this.client = createOpenAIClient();

    const model = process.env.OPENAI_MODEL;

    if (!model) {
      throw new Error("OPENAI_MODEL is not configured");
    }

    this.model = model;

    this.maxOutputTokens = Number(
      process.env.OPENAI_MAX_OUTPUT_TOKENS ?? "500"
    );

    if (
      !Number.isSafeInteger(this.maxOutputTokens) ||
      this.maxOutputTokens <= 0
    ) {
      throw new Error("Invalid output token limit");
    }
  }

  async complete(
    request: LlmCompletionRequest
  ): Promise<LlmCompletionResponse> {
    if (
      !Number.isSafeInteger(request.maxOutputTokens) ||
      request.maxOutputTokens <= 0
    ) {
      throw new Error("Invalid requested token limit");
    }

    const response = await this.client.responses.create(
      {
        model: this.model,

        input: request.messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),

        max_output_tokens: Math.min(
          request.maxOutputTokens,
          this.maxOutputTokens
        ),

        store: false,
      },
      {
        signal: request.signal,
      }
    );

    if (
      response.status !== "completed" &&
      response.status !== "incomplete"
    ) {
      throw new Error("LLM request did not complete");
    }

    return {
      text: response.output_text,
      model: response.model,

      finishReason:
        response.status === "completed"
          ? "stop"
          : response.incomplete_details?.reason ===
              "max_output_tokens"
            ? "length"
            : "unknown",

      ...(response.usage
  ? {
      usage: {
        inputTokens: response.usage.input_tokens,
        outputTokens: response.usage.output_tokens,
        totalTokens: response.usage.total_tokens,
      },
    }
  : {}),
    };
  }
}