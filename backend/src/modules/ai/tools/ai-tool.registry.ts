import { AiToolExecutor } from "./ai-tool.executor.js";
import { getMyBookingDetailsTool } from "./get-my-booking-details.tool.js";
import { getMyBookingsTool } from "./get-my-bookings.tool.js";
import { getMyLoadsTool } from "./get-my-loads.tool.js";

export const aiToolExecutor = new AiToolExecutor([
  getMyLoadsTool,
  getMyBookingsTool,
  getMyBookingDetailsTool
]);
