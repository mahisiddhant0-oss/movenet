# MoveNet AI Logistics Assistant Roadmap

## Purpose

Build an authenticated, read-only AI assistant inside MoveNet that can:

- answer approved MoveNet help questions;
- retrieve the current user's authorized logistics records;
- explain stored matching results without inventing live GPS data or ETAs;
- support `SHIPPER` and `AGENCY` users while excluding `ADMIN` from the MVP;
- preserve the existing backend as the source of truth.

The implementation is split into small modules. Each module must be understood,
manually added, and verified before the next module begins.

## MVP boundaries

Included:

- authenticated chat for `SHIPPER` and `AGENCY`;
- five read-only tools backed by existing services;
- document retrieval for approved platform help;
- role checks, ownership checks, validation, quotas, safe errors, and telemetry;
- Redis caching only for approved documentation retrieval.

Not included:

- autonomous booking, offer creation, status changes, or other mutations;
- real-time GPS tracking or invented ETAs;
- admin access through the assistant;
- arbitrary SQL, arbitrary HTTP requests, or a generic database tool;
- OAuth, MCP, fine-tuning, durable chat history, or a vector database in the MVP.

## Existing architecture confirmed from the repository

| Layer | Current MoveNet implementation |
| --- | --- |
| Frontend | React, Vite, TypeScript, Tailwind-based UI |
| API | Express 5 with `/api/v1` routes |
| Validation | Zod schemas at module boundaries |
| Authentication | Bearer JWT access token, rotating refresh sessions, active-user lookup |
| Authorization | `requireRoles(...)` plus resource ownership inside services/repositories |
| Data | PostgreSQL/PostGIS through Prisma |
| Cache | Redis cache and rate-limit integrations |
| Tests | Vitest and Supertest suites |

## Security boundary already present

The request identity is server-derived:

1. `requireAuthentication` reads the Bearer token.
2. `verifyAccessTokenSubject` verifies the token subject.
3. `getActiveUser` reloads the active user from the database.
4. The authenticated user is stored at `request.auth.user`.
5. `requireRoles` checks the current database-backed role.
6. Controllers pass the authenticated `user.id` and `user.role` into services.
7. Services and repositories scope records to the shipper user or owned agency.

The AI module must reuse this chain. It must never accept a user ID, agency ID,
or role supplied by the model or by the chat request.

## Planned request flow

```mermaid
flowchart TD
    A[React chat panel] --> B[POST /api/v1/ai/chat]
    B --> C[JWT authentication and role check]
    C --> D[Zod request validation]
    D --> E[AI orchestration service]
    E --> F{Question type}
    F -->|Platform help| G[Approved document retrieval]
    F -->|Live logistics data| H[Authorized read-only tool]
    G --> I[LLM provider adapter]
    H --> I
    I --> J[Answer, sources, request ID]
```

## Five read-only tools for the MVP

| Tool name | Role | Existing service to reuse | Ownership rule | Example question |
| --- | --- | --- | --- | --- |
| `get_my_bookings` | `SHIPPER`, `AGENCY` | `listBookings(userId, role, input)` | Booking repository scopes by shipper user or owned agency | “Show my active shipments.” |
| `get_my_booking_details` | `SHIPPER`, `AGENCY` | `getBooking(userId, role, bookingId)` | Booking must belong to the shipper or agency | “Where is booking 123?” |
| `get_my_loads` | `SHIPPER` | `listLoads(shipperUserId, input)` | Loads are filtered by authenticated shipper ID | “Show my open loads.” |
| `get_my_received_offers` | `SHIPPER` | `listShipperOffers(shipperUserId, input)` | Offers are reached only through loads owned by the shipper | “Show offers received for my loads.” |
| `get_my_availability_matches` | `AGENCY` | `listAvailabilityMatches(ownerUserId, availabilityId)` | Availability must belong to the authenticated user's agency | “Why did my truck match this load?” |

All tool results will be reduced to the minimum fields required for the answer.
Driver licence numbers, authentication data, raw personal records, and unrelated
database fields must not be exposed to the model.

## Live-data rules

- Booking tracking is event-based using stored `ShipmentEvent` records.
- The assistant must describe events and booking status, not claim live GPS tracking.
- Match explanations must use stored scores and the stored explanation object.
- If `isMockRoute` is true, the answer must clearly state that route estimates are mocked.
- The assistant must ask for a booking or availability ID when a request is ambiguous.
- Empty results must produce a helpful answer, not fabricated records.

## Module plan

### Module 1 - Architecture and MVP freeze

Goal: understand the current trust boundaries and document exactly what the AI
assistant is allowed to do before adding AI code.

Files inspected:

- `backend/src/app.ts`
- `backend/src/middleware/authentication.ts`
- `backend/src/middleware/authorization.ts`
- `backend/src/types/express.d.ts`
- `backend/src/modules/bookings/booking.service.ts`
- `backend/src/modules/loads/load.service.ts`
- `backend/src/modules/offers/offer.service.ts`
- `backend/src/modules/availability/availability.service.ts`
- `backend/src/modules/matching/matching.service.ts`
- `backend/prisma/schema.prisma`

Deliverables:

- [x] MVP scope frozen.
- [x] JWT and role flow mapped.
- [x] Participant and resource ownership checks identified.
- [x] Five read-only tools defined.
- [x] One-page request flow documented.
- [x] No AI calls or schema changes added.
- [ ] User has reviewed and can explain the request flow.
- [ ] Local dependency-backed test baseline has been rerun with PostgreSQL and Redis available.

Baseline recorded on 20 December 2026:

- `cd backend && npm run typecheck`: passed.
- `cd backend && npm test`: infrastructure-limited baseline, not green.
- Result: 1 test file passed and 14 failed; 2 tests passed and 46 failed.
- Observed blockers: unavailable PostgreSQL/Redis, Redis timeouts, and restricted
  `127.0.0.1` listen permission in the execution environment.
- No application code was changed to hide or work around these failures.

Verification gate:

Before Module 2, the developer should be able to explain why authentication,
role authorization, tool allowlisting, and resource ownership are separate checks.

### Module 2 - LLM provider adapter

Planned files:

- `backend/src/integrations/llm/llm.types.ts`
- `backend/src/integrations/llm/llm.provider.ts`
- `backend/src/config/env.ts`
- provider unit test file to be selected after inspecting the existing test style

The provider will remain server-side, expose a small interface, enforce timeout
and output limits, and fail safely when credentials are missing. No provider SDK
will be selected until its current official documentation, tool-calling support,
pricing, and spending controls are verified.

### Module 3 - Authenticated chat endpoint

Planned files:

- `backend/src/modules/ai/ai.routes.ts`
- `backend/src/modules/ai/ai.controller.ts`
- `backend/src/modules/ai/ai.schemas.ts`
- `backend/src/modules/ai/ai.service.ts`
- `backend/src/app.ts`

Planned endpoint: `POST /api/v1/ai/chat`, protected by existing authentication,
AI-specific rate limits, and `requireRoles("SHIPPER", "AGENCY")`.

### Module 4 - Role-aware system prompts

Planned file: `backend/src/modules/ai/ai.prompts.ts`.

The prompt will define MoveNet scope, event-based tracking limitations,
grounding rules, concise responses, refusals, and role-aware behavior.

### Module 5 - Typed tool registry and bounded execution loop

Planned file: `backend/src/modules/ai/ai.tools.ts`.

The server will validate every tool name and argument, apply a role allowlist,
limit tool iterations, and reject arbitrary database or network access.

### Modules 6-8 - Existing service integration

- booking and shipment-event tools;
- shipper load and received-offer tools;
- agency availability-match explanations.

### Modules 9-12 - Retrieval, authorization review, and guardrails

- approved-document lexical retrieval first;
- optional semantic retrieval only after lexical retrieval works;
- source IDs in responses;
- cross-user and cross-role tests for every tool;
- input, history, tool-call, and output limits;
- sensitive-field filtering and safe error messages.

### Modules 13-16 - Quotas, caching, routing, and UI

- dedicated per-user AI quota and provider timeout;
- Redis cache only for versioned approved-document retrieval;
- no caching of live booking, offer, or match results in the AI layer;
- [TODO] add prompt-versioned response caching for stable informational answers with a short TTL; never cache tool-backed live data;
- lightweight help-versus-live-data routing;
- role-aware React dashboard chat panel.

### Modules 17-20 - Observability, evaluation, deployment, and evidence

- request IDs, latency, token usage, tool outcomes, and redacted errors;
- at least 12 repeatable evaluation cases;
- local and preview deployment verification;
- documentation, demo flows, measured results, and truthful resume bullets.

## Manual implementation protocol

For every implementation module after Module 1:

1. State the exact directory, filename, and whether it is new or existing.
2. Explain the concept and how the file fits into the request flow.
3. Provide one small code block at a time.
4. The developer manually creates or edits the file.
5. Review the pasted result and run a focused type-check or test.
6. Stop at the module verification gate before continuing.

The assistant should not directly write implementation code into the repository
unless the developer explicitly changes this workflow.

## Module 1 learning check

Answer these before starting Module 2:

1. Why must the server derive `user.id` and `role` from the verified JWT context?
2. Why is `requireRoles("SHIPPER", "AGENCY")` not enough by itself?
3. Why do live bookings use tools while platform instructions use retrieval?
4. Why must the assistant call existing services instead of Prisma directly?
5. Why must a mock route be identified in a match explanation?

