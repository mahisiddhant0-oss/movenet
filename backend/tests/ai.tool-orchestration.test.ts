import { z } from "zod";
import { describe, expect, it, vi } from "vitest";

import type {
  LlmCompletionRequest,
  LlmCompletionResponse,
  LlmProvider,
  LlmToolCall,
  LlmTurn
} from "../src/integrations/llm/llm.types.js";

import { AiService } from "../src/modules/ai/ai.service.js";
import type { AiUserContext } from "../src/modules/ai/ai.types.js";
import { AiToolExecutor } from "../src/modules/ai/tools/ai-tool.executor.js";
import type { AiTool } from "../src/modules/ai/tools/ai-tool.types.js";

class MockToolProvider implements LlmProvider {
  readonly requests: LlmCompletionRequest[] = [];
  readonly toolOutputs: string[] = [];

  async complete(
    request: LlmCompletionRequest
  ): Promise<LlmTurn> {
    this.requests.push(request);

    const finalResponse: LlmCompletionResponse = {
      text: "You currently have one open shipment.",
      model: "mock-model",
      finishReason: "stop",
      usage: {
        inputTokens: 20,
        outputTokens: 10,
        totalTokens: 30
      }
    };

    const toolCall: LlmToolCall = {
      text: "",
      model: "mock-model",
      finishReason: "tool_call",
      name: "get_my_loads",
      input: {
        page: 1,
        pageSize: 5,
        status: "open"
      },
      usage: {
        inputTokens: 15,
        outputTokens: 5,
        totalTokens: 20
      },
      resume: async (output: string) => {
        this.toolOutputs.push(output);
        return finalResponse;
      }
    };

    return toolCall;
  }
}

const shipperContext: AiUserContext = {
  userId: "shipper-user-123",
  role: "SHIPPER"
};

const agencyContext: AiUserContext = {
  userId: "agency-user-456",
  role: "AGENCY"
};

const createTestTool = (
  execute: AiTool["execute"]
): AiTool => ({
  name: "get_my_loads",

  description:
    "Retrieve the authenticated shipper's own loads.",

  allowedRoles: ["SHIPPER"],

  definition: {
    name: "get_my_loads",
    description:
      "Retrieve the authenticated shipper's own loads.",
    parameters: {
      type: "object",
      properties: {
        page: {
          type: "integer",
          minimum: 1
        },
        pageSize: {
          type: "integer",
          minimum: 1
        },
        status: {
          type: ["string", "null"],
          enum: ["open", "cancelled", "booked", null]
        }
      },
      required: ["page", "pageSize", "status"],
      additionalProperties: false
    }
  },

  inputSchema: z
    .object({
      page: z.number().int().min(1),
      pageSize: z.number().int().min(1),
      status: z
        .enum(["open", "cancelled", "booked"])
        .nullable()
    })
    .strict(),

  execute
});

describe("AI tool orchestration", () => {
  it("executes a requested tool and resumes the model", async () => {
    const provider = new MockToolProvider();

    const executeTool = vi.fn(async () => ({
      pagination: {
        page: 1,
        pageSize: 5,
        total: 1,
        totalPages: 1
      },
      loads: [
        {
          status: "OPEN",
          cargoCategory: "GENERAL",
          requiredCapacityKg: 2_500
        }
      ]
    }));

    const tool = createTestTool(executeTool);
    const executor = new AiToolExecutor([tool]);

    const service = new AiService(provider, executor);

    const response = await service.chat(
      "Show me my open loads.",
      shipperContext
    );

    expect(response.text).toBe(
      "You currently have one open shipment."
    );

    expect(response.finishReason).toBe("stop");

    expect(executeTool).toHaveBeenCalledWith(
      {
        page: 1,
        pageSize: 5,
        status: "open"
      },
      shipperContext
    );

    expect(provider.requests).toHaveLength(1);
    expect(provider.toolOutputs).toHaveLength(1);

    expect(JSON.parse(provider.toolOutputs[0] ?? "")).toMatchObject({
      pagination: {
        total: 1
      }
    });

    expect(response.usage).toEqual({
      inputTokens: 35,
      outputTokens: 15,
      totalTokens: 50
    });
  });

  it("does not advertise shipper tools to an agency", async () => {
    const provider = new MockToolProvider();

    const executeTool = vi.fn(async () => ({
      loads: []
    }));

    const tool = createTestTool(executeTool);
    const executor = new AiToolExecutor([tool]);

    const service = new AiService(provider, executor);

    provider.complete = async (
      request: LlmCompletionRequest
    ): Promise<LlmCompletionResponse> => {
      provider.requests.push(request);

      return {
        text: "General logistics guidance.",
        model: "mock-model",
        finishReason: "stop"
      };
    };

    const response = await service.chat(
      "Explain vehicle capacity.",
      agencyContext
    );

    expect(response.text).toBe(
      "General logistics guidance."
    );

    expect(provider.requests[0]?.tools).toBeUndefined();
    expect(executeTool).not.toHaveBeenCalled();
  });
});
