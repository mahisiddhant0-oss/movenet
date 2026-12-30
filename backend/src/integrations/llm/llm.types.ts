export type LlmMessageRole = "system" | "user" | "assistant";

export type LlmMessage = {
  role: LlmMessageRole;
  content: string;
};

export type LlmToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type LlmCompletionRequest = {
  messages: readonly LlmMessage[];
  tools?: readonly LlmToolDefinition[];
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
  finishReason: "stop" | "length" | "unknown";
  usage?: LlmUsage;
};

export type LlmToolCall = {
  text: "";
  model: string;
  finishReason: "tool_call";
  name: string;
  input: unknown;
  usage?: LlmUsage;
  resume: (output: string) => Promise<LlmCompletionResponse>;
};

export type LlmTurn = LlmCompletionResponse | LlmToolCall;

export interface LlmProvider {
  complete(
    request: LlmCompletionRequest
  ): Promise<LlmTurn>;
}