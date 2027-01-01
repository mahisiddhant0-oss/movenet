import { describe, expect, it } from "vitest";

import {
  AI_MAX_RESPONSE_CHARACTERS,
  validateAssistantText
} from "../src/modules/ai/ai.guardrails.js";

describe("AI output guardrails", () => {
  it("normalizes harmless whitespace and line endings", () => {
    expect(validateAssistantText("  First line\r\nSecond line  ")).toBe(
      "First line\nSecond line"
    );
  });

  it("rejects empty and oversized responses", () => {
    expect(() => validateAssistantText("   ")).toThrow(
      "empty response"
    );
    expect(() =>
      validateAssistantText("x".repeat(AI_MAX_RESPONSE_CHARACTERS + 1))
    ).toThrow("maximum length");
  });

  it("rejects control characters and credential-shaped output", () => {
    expect(() => validateAssistantText("safe\u0000text")).toThrow(
      "control characters"
    );
    expect(() =>
      validateAssistantText("Here is the key: sk-test_key_1234567890")
    ).toThrow("sensitive credentials");
    expect(() =>
      validateAssistantText(
        "Bearer eyJhbGciOiJIUzI1NiJ9.payload.signature"
      )
    ).toThrow("sensitive credentials");
  });

  it("allows normal logistics content", () => {
    expect(
      validateAssistantText(
        "Your load requires a truck with at least 2,500 kg capacity."
      )
    ).toBe("Your load requires a truck with at least 2,500 kg capacity.");
  });
});
