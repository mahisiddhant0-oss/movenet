import { describe, expect, it } from "vitest";

import { aiObservability } from "../src/modules/ai/ai.observability.js";

describe("AI observability", () => {
  it("aggregates safe request metrics without storing message content", () => {
    aiObservability.reset();

    aiObservability.record({
      role: "SHIPPER",
      model: "mock-model",
      finishReason: "stop",
      durationMs: 20,
      usage: { inputTokens: 10, outputTokens: 5, totalTokens: 15 },
      ragResultCount: 2,
      cacheHit: false,
      toolUsed: true,
      success: true
    });
    aiObservability.record({
      role: "AGENCY",
      model: "mock-model",
      finishReason: "stop",
      durationMs: 40,
      ragResultCount: 0,
      cacheHit: true,
      toolUsed: false,
      success: true
    });

    expect(aiObservability.snapshot()).toEqual({
      requests: 2,
      successfulRequests: 2,
      failedRequests: 0,
      cacheHits: 1,
      toolCalls: 1,
      ragRequests: 1,
      totalInputTokens: 10,
      totalOutputTokens: 5,
      totalTokens: 15,
      averageDurationMs: 30
    });
  });
});
