import "dotenv/config";
import { OpenAIProvider } from "../src/integrations/llm/llm.provider.js";

async function main() {
  const provider = new OpenAIProvider();
  const start = performance.now();

  const response = await provider.complete({
    messages: [
      {
        role: "system",
        content: "You are MoveNet's logistics assistant.",
      },
      {
        role: "user",
        content: "Explain freight consolidation in one sentence.",
      },
    ],
    maxOutputTokens: 100,
  });

  console.log({
    response: response.text,
    model: response.model,
    finishReason: response.finishReason,
    usage: response.usage,
    latencyMs: Math.round(performance.now() - start),
  });
}

main().catch((error) => {
  console.error("LLM smoke test failed:", error.message);
  process.exitCode = 1;
});