import { OpenAIProvider } from "../../integrations/llm/llm.provider.js";
import { OpenAIEmbeddingProvider } from "../../integrations/embeddings/embedding.provider.js";
import { AiService } from "./ai.service.js";
import { RagRetriever } from "./rag/rag.retriever.js";
import { ragVectorStore } from "./rag/rag.vector-store.js";
import { RedisAiConversationStore } from "./ai.conversation.js";
import { RedisAiResponseCache } from "./ai.response-cache.js";
import { RedisAiUsageQuota } from "./ai.usage-quota.js";
import { env } from "../../config/env.js";
import { aiToolExecutor } from "./tools/ai-tool.registry.js";

let aiService: AiService | undefined;

const createRagRetriever = (): RagRetriever =>
  new RagRetriever({
    embeddingProvider: new OpenAIEmbeddingProvider(),
    vectorStore: ragVectorStore
  });

export const getAiService = (): AiService => {
  aiService ??= new AiService(
    new OpenAIProvider(),
    aiToolExecutor,
    createRagRetriever(),
    new RedisAiConversationStore(env.AI_CONVERSATION_TTL_SECONDS),
    new RedisAiResponseCache(env.AI_RESPONSE_CACHE_TTL_SECONDS),
    new RedisAiUsageQuota(env.AI_DAILY_REQUEST_LIMIT)
  );

  return aiService;
};
