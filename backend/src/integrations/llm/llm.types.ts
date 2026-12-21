export type LlmMessageRole = "system" | "user" | "assistant";

export type LlmMessage = {
  role: LlmMessageRole;
  content: string;
};

export type LlmCompletionRequest = {
  messages: readonly LlmMessage[];
  maxOutputTokens: number;
  temperature?: number;
  requestId?: string;
  signal?: AbortSignal;
};

export type LlmFinishReason =
  | "stop"
  | "length"
  | "tool_call"
  | "unknown";

export type LlmUsage = {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
};

export type LlmCompletionResponse = {
  text: string;
  model: string;
  finishReason: LlmFinishReason;
  usage?: LlmUsage;
};

export interface LlmProvider {
  complete(
    request: LlmCompletionRequest
  ): Promise<LlmCompletionResponse>;
}