import type { ZodType } from "zod";

import type { AiUserContext } from "../ai.types.js";

export type AiTool = {
  name: string;
  description: string;
  inputSchema: ZodType;
  execute: (
    input: unknown,
    context: AiUserContext
  ) => Promise<unknown>;
};

export type AiToolExecutionResult = {
  toolName: string;
  data: unknown;
};
