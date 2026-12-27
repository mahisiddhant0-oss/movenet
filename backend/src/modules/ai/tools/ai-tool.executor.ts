import { AppError } from "../../../shared/errors/app-error.js";
import type {
  AiTool,
  AiToolExecutionResult
} from "./ai-tool.types.js";

export class AiToolExecutor {
  private readonly toolsByName: ReadonlyMap<string, AiTool>;

  constructor(tools: readonly AiTool[]) {
    this.toolsByName = new Map(tools.map((tool) => [tool.name, tool]));
  }

  async execute(
    toolName: string,
    input: unknown,
    context: Parameters<AiTool["execute"]>[1]
  ): Promise<AiToolExecutionResult> {
    const tool = this.toolsByName.get(toolName);

    if (!tool) {
      throw new AppError({
        code: "VALIDATION_ERROR",
        message: "The requested AI tool is not available.",
        statusCode: 400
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
