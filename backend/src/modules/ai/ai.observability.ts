import type { AiUserRole } from "./ai.types.js";
import type { LlmFinishReason, LlmUsage } from "../../integrations/llm/llm.types.js";

export type AiRequestObservation = Readonly<{
  role: AiUserRole;
  model: string;
  finishReason: LlmFinishReason;
  durationMs: number;
  usage?: LlmUsage;
  ragResultCount: number;
  cacheHit: boolean;
  toolUsed: boolean;
  success: boolean;
}>;

export type AiObservabilitySnapshot = Readonly<{
  requests: number;
  successfulRequests: number;
  failedRequests: number;
  cacheHits: number;
  toolCalls: number;
  ragRequests: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalTokens: number;
  averageDurationMs: number;
}>;

class AiObservability {
  private readonly observations: AiRequestObservation[] = [];

  record(observation: AiRequestObservation): void {
    this.observations.push({
      ...observation,
      durationMs: Math.max(0, observation.durationMs)
    });

    if (this.observations.length > 1_000) {
      this.observations.shift();
    }
  }

  snapshot(): AiObservabilitySnapshot {
    const requests = this.observations.length;
    const successfulRequests = this.observations.filter(
      (item) => item.success
    ).length;
    const totalDuration = this.observations.reduce(
      (total, item) => total + item.durationMs,
      0
    );

    return {
      requests,
      successfulRequests,
      failedRequests: requests - successfulRequests,
      cacheHits: this.observations.filter((item) => item.cacheHit).length,
      toolCalls: this.observations.filter((item) => item.toolUsed).length,
      ragRequests: this.observations.filter(
        (item) => item.ragResultCount > 0
      ).length,
      totalInputTokens: this.observations.reduce(
        (total, item) => total + (item.usage?.inputTokens ?? 0),
        0
      ),
      totalOutputTokens: this.observations.reduce(
        (total, item) => total + (item.usage?.outputTokens ?? 0),
        0
      ),
      totalTokens: this.observations.reduce(
        (total, item) => total + (item.usage?.totalTokens ?? 0),
        0
      ),
      averageDurationMs: requests === 0 ? 0 : totalDuration / requests
    };
  }

  reset(): void {
    this.observations.length = 0;
  }
}

export const aiObservability = new AiObservability();
