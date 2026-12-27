import { AiToolExecutor } from "./ai-tool.executor.js";
import { getMyLoadsTool } from "./get-my-loads.tool.js";

export const aiToolExecutor = new AiToolExecutor([
  getMyLoadsTool
]);
