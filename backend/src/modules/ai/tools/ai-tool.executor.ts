import { AppError } from "../../../shared/errors/app-error.js";
import type {
  AiUserContext,
  AiUserRole
} from "../ai.types.js";
import type {
  AiTool,
  AiToolExecutionResult
} from "./ai-tool.types.js";

export class AiToolExecutor {
  private readonly toolsByName: ReadonlyMap<string, AiTool>;

  constructor(tools: readonly AiTool[]) {
    this.toolsByName = new Map(
      tools.map((tool) => [tool.name, tool])
    );

    if (this.toolsByName.size !== tools.length) {
      throw new Error("Duplicate AI tool name detected.");
    }
  }

  definitionsFor(role: AiUserRole) {
    return [...this.toolsByName.values()]
      .filter((tool) => tool.allowedRoles.includes(role))
      .map((tool) => tool.definition);
  }

  async execute(
    toolName: string,
    input: unknown,
    context: AiUserContext
  ): Promise<AiToolExecutionResult> {
    const tool = this.toolsByName.get(toolName);

    if (!tool) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "The requested AI tool is not available.",
        statusCode: 400
      });
    }

    if (!context.userId.trim()) {
      throw new AppError({
        code: "AUTHENTICATION_REQUIRED",
        message: "A valid authenticated user is required.",
        statusCode: 401
      });
    }

    if (!tool.allowedRoles.includes(context.role)) {
      throw new AppError({
        code: "ACCESS_DENIED",
        message: "This tool is not available for your role.",
        statusCode: 403
      });
    }

    const parsedInput = tool.inputSchema.safeParse(input);

    if (!parsedInput.success) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "The AI tool input is invalid.",
        statusCode: 400
      });
    }

    return {
      toolName: tool.name,
      data: await tool.execute(parsedInput.data, context)
    };
  }
}