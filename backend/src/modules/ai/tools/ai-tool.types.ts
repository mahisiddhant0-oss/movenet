import type { ZodType } from "zod";

import type {
  AiUserContext,
  AiUserRole
} from "../ai.types.js";

export type AiToolDefinition = {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
};

export type AiTool = {
  name: string;
  description: string;
  allowedRoles: readonly AiUserRole[];
  definition: AiToolDefinition;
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