import OpenAI from "openai";
import {
  toResponseInputItems
} from "openai/lib/responses/ResponseInputItems";

import type {
  LlmCompletionRequest,
  LlmCompletionResponse,
  LlmProvider,
  LlmToolCall,
  LlmTurn,
  LlmUsage
} from "./llm.types.js";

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
    maxRetries: 0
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
  ): Promise<LlmTurn> {
    if (
      !Number.isSafeInteger(request.maxOutputTokens) ||
      request.maxOutputTokens <= 0
    ) {
      throw new Error("Invalid requested token limit");
    }

    const input: OpenAI.Responses.ResponseInput =
      request.messages.map((message) => ({
        role: message.role,
        content: message.content
      }));

    const tools: OpenAI.Responses.FunctionTool[] =
      (request.tools ?? []).map((tool) => ({
        type: "function",
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
        strict: true
      }));

    const sendRequest = async (
      requestInput: OpenAI.Responses.ResponseInput,
      allowToolCalls: boolean
    ) => {
      const body: OpenAI.Responses.ResponseCreateParamsNonStreaming = {
        model: this.model,
        input: requestInput,
        max_output_tokens: Math.min(
          request.maxOutputTokens,
          this.maxOutputTokens
        ),
        store: false
      };

      if (tools.length > 0) {
        body.tools = tools;
        body.parallel_tool_calls = false;
        body.tool_choice = allowToolCalls ? "auto" : "none";
      }

      return this.client.responses.create(body, {
        signal: request.signal
      });
    };

    const firstResponse = await sendRequest(input, true);

    const toolCalls = firstResponse.output.filter(
      (item) => item.type === "function_call"
    );

    if (toolCalls.length === 0) {
      return this.toFinalResponse(firstResponse);
    }

    if (toolCalls.length !== 1) {
      throw new Error("Multiple tool calls are not supported yet.");
    }

    const toolCall = toolCalls[0];

    if (!toolCall) {
      throw new Error("Tool call is missing.");
    }

    if (
      firstResponse.status !== "completed" ||
      toolCall.status === "incomplete"
    ) {
      throw new Error("Tool call did not complete.");
    }

    if (!toolCall.call_id.trim()) {
      throw new Error("Tool call ID is missing.");
    }

    if (
      !tools.some((tool) => tool.name === toolCall.name)
    ) {
      throw new Error("The model requested an unavailable tool.");
    }

    let parsedArguments: unknown;

    try {
      parsedArguments = JSON.parse(toolCall.arguments);
    } catch {
      throw new Error("The model returned invalid tool arguments.");
    }

    const previousOutput =
      toResponseInputItems(firstResponse.output);

    let resumed = false;

    const firstUsage = this.getUsage(firstResponse);

    const toolTurn: LlmToolCall = {
      text: "",
      model: firstResponse.model,
      finishReason: "tool_call",
      name: toolCall.name,
      input: parsedArguments,

      ...(firstUsage !== undefined
        ? { usage: firstUsage }
        : {}),

      resume: async (
        toolOutput: string
      ): Promise<LlmCompletionResponse> => {
        if (resumed) {
          throw new Error("Tool call has already been resumed.");
        }

        resumed = true;

        const secondResponse = await sendRequest(
          [
            ...input,
            ...previousOutput,
            {
              type: "function_call_output",
              call_id: toolCall.call_id,
              output: toolOutput
            }
          ],
          false
        );

        return this.toFinalResponse(secondResponse);
      }
    };

    return toolTurn;
  }

  private getUsage(
    response: OpenAI.Responses.Response
  ): LlmUsage | undefined {
    if (!response.usage) {
      return undefined;
    }

    return {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      totalTokens: response.usage.total_tokens
    };
  }

  private toFinalResponse(
    response: OpenAI.Responses.Response
  ): LlmCompletionResponse {
    const usage = this.getUsage(response);

    if (
      response.status !== "completed" &&
      !(
        response.status === "incomplete" &&
        response.incomplete_details?.reason === "max_output_tokens"
      )
    ) {
      throw new Error("LLM request did not complete.");
    }

    if (
      response.output.some(
        (item) => item.type === "function_call"
      )
    ) {
      throw new Error("The model requested another tool call.");
    }

    if (!response.output_text.trim()) {
      throw new Error("The model returned an empty response.");
    }

    return {
      text: response.output_text,
      model: response.model,
      finishReason:
        response.status === "completed"
          ? "stop"
          : "length",
      ...(usage ? { usage } : {})
    };
  }
}
