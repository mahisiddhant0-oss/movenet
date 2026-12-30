import { OpenAIProvider } from "../../integrations/llm/llm.provider.js";
import { AiService } from "./ai.service.js";
import { aiToolExecutor } from "./tools/ai-tool.registry.js";

let aiService: AiService | undefined;

export const getAiService = (): AiService => {
  aiService ??= new AiService(
    new OpenAIProvider(),
    aiToolExecutor
  );

  return aiService;
};