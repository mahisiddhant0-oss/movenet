import type {
  LlmCompletionResponse,
  LlmTurn
} from "../../integrations/llm/llm.types.js";

export const AI_MAX_RESPONSE_CHARACTERS = 5_000;

const credentialPatterns = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i,
  /\bsk-[A-Za-z0-9_-]{16,}\b/,
  /\bBearer\s+eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/i
];

const hasDisallowedControlCharacter = (text: string): boolean => {
  for (const character of text) {
    const codePoint = character.codePointAt(0);

    if (
      codePoint !== undefined &&
      codePoint < 32 &&
      codePoint !== 9 &&
      codePoint !== 10 &&
      codePoint !== 13
    ) {
      return true;
    }
  }

  return false;
};

export const validateAssistantText = (
  text: string
): string => {
  const normalizedText = text.replace(/\r\n/g, "\n").trim();

  if (!normalizedText) {
    throw new Error("The assistant returned an empty response.");
  }

  if (normalizedText.length > AI_MAX_RESPONSE_CHARACTERS) {
    throw new Error("The assistant response exceeds the maximum length.");
  }

  if (hasDisallowedControlCharacter(normalizedText)) {
    throw new Error("The assistant response contains invalid control characters.");
  }

  if (credentialPatterns.some((pattern) => pattern.test(normalizedText))) {
    throw new Error("The assistant response contains sensitive credentials.");
  }

  return normalizedText;
};

export const validateAssistantTurn = (
  turn: LlmTurn
): LlmTurn => {
  if (turn.finishReason === "tool_call") {
    return turn;
  }

  const response = turn as LlmCompletionResponse;

  return {
    ...response,
    text: validateAssistantText(response.text)
  };
};

export const validateFinalAssistantResponse = (
  response: LlmCompletionResponse
): LlmCompletionResponse => ({
  ...response,
  text: validateAssistantText(response.text)
});
