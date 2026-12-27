import { OpenAIProvider } from "../../integrations/llm/llm.provider.js";
import { AiService } from "./ai.service.js";

let aiService: AiService | undefined;

/** Creates the provider only when an authenticated AI request reaches the app. */
export const getAiService = (): AiService => {
  aiService ??= new AiService(new OpenAIProvider());
  return aiService;
};
