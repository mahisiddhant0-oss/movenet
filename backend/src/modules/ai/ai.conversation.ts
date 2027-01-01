import { getJsonCache, setJsonCache } from "../../integrations/redis/cache.js";

export type AiConversationMessage = Readonly<{
  role: "user" | "assistant";
  content: string;
}>;

export interface AiConversationStore {
  getRecent(
    userId: string,
    conversationId: string,
    limit: number
  ): Promise<readonly AiConversationMessage[]>;
  append(
    userId: string,
    conversationId: string,
    messages: readonly AiConversationMessage[]
  ): Promise<void>;
}

const conversationKey = (
  userId: string,
  conversationId: string
): string =>
  `movenet:v1:ai:conversation:${userId}:${conversationId}`;

export class RedisAiConversationStore implements AiConversationStore {
  private readonly ttlSeconds: number;

  constructor(ttlSeconds = 86_400) {
    this.ttlSeconds = ttlSeconds;
  }

  async getRecent(
    userId: string,
    conversationId: string,
    limit: number
  ): Promise<readonly AiConversationMessage[]> {
    const messages = await getJsonCache<AiConversationMessage[]>(
      conversationKey(userId, conversationId)
    );

    return messages?.slice(-limit) ?? [];
  }

  async append(
    userId: string,
    conversationId: string,
    messages: readonly AiConversationMessage[]
  ): Promise<void> {
    const key = conversationKey(userId, conversationId);
    const existing = await getJsonCache<AiConversationMessage[]>(key) ?? [];
    const next = [...existing, ...messages].slice(-20);

    await setJsonCache(key, next, this.ttlSeconds);
  }
}
