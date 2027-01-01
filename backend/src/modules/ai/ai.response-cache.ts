import { createHash } from "node:crypto";

import {
  getJsonCache,
  setJsonCache
} from "../../integrations/redis/cache.js";
import type { LlmCompletionResponse } from "../../integrations/llm/llm.types.js";
import type { AiUserRole } from "./ai.types.js";

const CACHE_VERSION = "ai-response-v1";

const responseCacheKey = (input: Readonly<{
  role: AiUserRole;
  message: string;
  model: string;
}>): string => {
  const digest = createHash("sha256")
    .update(JSON.stringify({
      version: CACHE_VERSION,
      ...input
    }))
    .digest("hex");

  return `movenet:v1:ai:response:${digest}`;
};

export interface AiResponseCache {
  get(input: Readonly<{
    role: AiUserRole;
    message: string;
    model: string;
  }>): Promise<LlmCompletionResponse | null>;
  set(
    input: Readonly<{
      role: AiUserRole;
      message: string;
      model: string;
    }>,
    response: LlmCompletionResponse
  ): Promise<void>;
}

export class RedisAiResponseCache implements AiResponseCache {
  constructor(private readonly ttlSeconds = 3_600) {}

  get(input: Readonly<{
    role: AiUserRole;
    message: string;
    model: string;
  }>): Promise<LlmCompletionResponse | null> {
    return getJsonCache<LlmCompletionResponse>(responseCacheKey(input));
  }

  set(
    input: Readonly<{
      role: AiUserRole;
      message: string;
      model: string;
    }>,
    response: LlmCompletionResponse
  ): Promise<void> {
    return setJsonCache(
      responseCacheKey(input),
      response,
      this.ttlSeconds
    );
  }
}
