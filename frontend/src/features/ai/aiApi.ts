import { authenticatedApiRequest } from "../../lib/api";

export type AiChatResponse = {
  finishReason: "stop" | "length" | "unknown";
  message: string;
  model: string;
  usage?: {
    inputTokens: number;
    outputTokens: number;
    totalTokens: number;
  };
};

export const sendAiMessage = (
  accessToken: string,
  message: string,
  conversationId: string
): Promise<AiChatResponse> =>
  authenticatedApiRequest<AiChatResponse>(accessToken, "/ai/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, conversationId })
  });
