import express, {
  type ErrorRequestHandler,
  type Request,
  type Response
} from "express";
import request from "supertest";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import type {
  LlmCompletionRequest,
  LlmCompletionResponse,
  LlmProvider
} from "../src/integrations/llm/llm.types.js";
import { AiService } from "../src/modules/ai/ai.service.js";
import { createAiRouter } from "../src/modules/ai/ai.routes.js";
import { createApp } from "../src/app.js";
import { prisma } from "../src/integrations/prisma/client.js";
import { isAppError } from "../src/shared/errors/app-error.js";
import { clearTestDatabase } from "./database-cleanup.js";

class MockLlmProvider implements LlmProvider {
  readonly requests: LlmCompletionRequest[] = [];
  shouldFail = false;

  async complete(requestData: LlmCompletionRequest): Promise<LlmCompletionResponse> {
    this.requests.push(requestData);

    if (this.shouldFail) {
      throw new Error("mock provider failure");
    }

    return {
      text: "Mocked endpoint response",
      model: "mock-model",
      finishReason: "stop",
      usage: {
        inputTokens: 10,
        outputTokens: 4,
        totalTokens: 14
      }
    };
  }
}

const createMockAiApp = (provider: MockLlmProvider) => {
  const app = express();
  app.use(express.json());
  app.use(
    "/api/v1/ai",
    createAiRouter(() => new AiService(provider))
  );

  const errorHandler: ErrorRequestHandler = (
    error,
    _request: Request,
    response: Response,
    _next
  ) => {
    if (isAppError(error)) {
      response.status(error.statusCode).json({
        success: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details ? { details: error.details } : {})
        }
      });
      return;
    }

    response.status(500).json({
      success: false,
      error: { code: "INTERNAL_SERVER_ERROR" }
    });
  };

  app.use(errorHandler);
  return app;
};

const apiApp = createApp();
const password = "secure-passphrase-for-ai-tests";

const registerAndGetToken = async (
  role: "shipper" | "agency" = "shipper"
): Promise<string> => {
  const response = await request(apiApp).post("/api/v1/auth/register").send({
    fullName: "AI Endpoint Test User",
    email: `ai-${role}-${Date.now()}@example.com`,
    password,
    role
  });

  expect(response.status).toBe(201);
  return response.body.data.accessToken as string;
};

beforeEach(async () => {
  await clearTestDatabase();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("MoveNet AI chat endpoint", () => {
  it("rejects unauthenticated requests before invoking the provider", async () => {
    const provider = new MockLlmProvider();
    const app = createMockAiApp(provider);

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .send({ message: "Hello" });

    expect(response.status).toBe(401);
    expect(provider.requests).toHaveLength(0);
  });

  it("rejects invalid input after authentication", async () => {
    const provider = new MockLlmProvider();
    const app = createMockAiApp(provider);
    const accessToken = await registerAndGetToken();

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ message: "" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
    expect(provider.requests).toHaveLength(0);
  });

  it("uses the authenticated shipper role and returns the mocked response", async () => {
    const provider = new MockLlmProvider();
    const app = createMockAiApp(provider);
    const accessToken = await registerAndGetToken("shipper");

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ message: "How do I review bids?" });

    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({
      success: true,
      data: {
        message: "Mocked endpoint response",
        model: "mock-model",
        finishReason: "stop"
      }
    });
    expect(provider.requests[0]?.messages[0]?.content).toContain(
      "AUTHENTICATED USER ROLE: SHIPPER"
    );
  });

  it("maps provider failures to a safe 503 response", async () => {
    const provider = new MockLlmProvider();
    provider.shouldFail = true;
    const app = createMockAiApp(provider);
    const accessToken = await registerAndGetToken("agency");

    const response = await request(app)
      .post("/api/v1/ai/chat")
      .set("Authorization", `Bearer ${accessToken}`)
      .send({ message: "Find suitable loads" });

    expect(response.status).toBe(503);
    expect(response.body).toEqual({
      success: false,
      error: {
        code: "AI_UNAVAILABLE",
        message: "The AI assistant is temporarily unavailable."
      }
    });
  });
});
