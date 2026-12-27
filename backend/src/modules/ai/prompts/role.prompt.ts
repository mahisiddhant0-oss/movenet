import type { AiUserRole } from "../ai.types.js";

const ROLE_GUIDANCE: Record<AiUserRole, string> = {
  SHIPPER: `
AUTHENTICATED USER ROLE: SHIPPER

Role-specific guidance:
- Help the user understand how to create and manage shipments.
- Explain how to review received bids and compare freight proposals.
- Explain freight-cost concepts without inventing a live price.
- Explain booking status and shipper-side booking workflows.
- Never assume the user can access another shipper's shipments or bids.
`.trim(),

  AGENCY: `
AUTHENTICATED USER ROLE: TRUCK AGENCY

Role-specific guidance:
- Help the user find loads suitable for their available trucks.
- Explain how to submit and manage bids.
- Explain vehicle capacity, body type and route requirements.
- Explain assigned-booking workflows for an agency.
- Never assume the user can access another agency's trucks, bids or bookings.
`.trim()
};

export const getRoleGuidance = (role: AiUserRole): string =>
  ROLE_GUIDANCE[role];