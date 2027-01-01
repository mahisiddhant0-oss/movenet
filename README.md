# MoveNet

MoveNet is a full-stack logistics marketplace for shippers and transport agencies.
It is designed around a practical problem in freight operations: helping shippers
find suitable transport capacity while helping agencies discover compatible loads
for their available trucks.

The project is also a hands-on engineering project. It focuses on building the
parts of a logistics platform that are easy to get wrong in practice: identity,
ownership, geospatial data, matching decisions, booking consistency, caching, and
safe API boundaries.

> Smarter routes. Better loads. Fewer empty miles.

## Current implementation

MoveNet currently includes a working local frontend and backend foundation with:

- Role-based registration and login for shippers, agencies, and administrators.
- Short-lived JWT access tokens with rotating, revocable refresh sessions.
- Argon2id password hashing and optional Google, Microsoft, and Brevo email flows.
- Agency profiles, trucks, drivers, and published truck availability.
- Shipper-owned load creation, listing, retrieval, and updates.
- PostgreSQL and PostGIS-backed location data and nearby-load queries.
- Geocoding and route-estimate adapters with clearly marked development output.
- Explainable matching based on capacity, cargo, time windows, route compatibility,
  detour estimates, and profitability.
- Agency offers, shipper offer review, and booking acceptance.
- Idempotent booking transactions with durable shipment events.
- Redis caching, versioned invalidation, atomic rate limiting, and cache metrics.
- User notifications and protected administrator oversight endpoints.
- A role-aware AI logistics assistant for authenticated shippers and agencies.
- A responsive frontend chatbot at `/assistant` with conversation support.
- A provider-independent OpenAI Responses API integration with normalized usage
  reporting, timeout handling, disabled retries, and server-side credentials.
- A typed, allowlisted, read-only AI tool layer with role and ownership checks.
- Authorized tools for loads, bookings, booking details, received offers, and
  agency availability.
- A complete RAG pipeline covering Markdown knowledge sources, heading-aware
  chunking, OpenAI embeddings, PostgreSQL vector storage, cosine-similarity
  retrieval, audience filtering, source status filtering, and bounded context
  injection.
- Redis-backed AI conversation history, response-cache preparation, daily usage
  quotas, and process-local token/latency observability metrics.
- Prompt-injection protections, output validation, credential-leak detection,
  safe tool result projections, and mocked AI/RAG security tests.
- Frontend dashboard shells and marketplace views for the main user roles.

The project is intended to run locally at present. It should not be treated as a
live production logistics service until hosting, secrets, provider configuration,
monitoring, and deployment verification have been completed.

## Architecture

```text
React + TypeScript + Vite frontend
                |
                | REST API with bearer access token
                v
Express + TypeScript backend
  |        |         |          |
  |        |         |          +-- OpenAI Responses API and embeddings adapters
  |        |         +------------- Redis cache and rate limits
  |        +----------------------- PostgreSQL / PostGIS
  +-------------------------------- Authentication and authorization
```

The backend is organized as a modular monolith. Each feature owns its routes,
controllers, schemas, services, repositories, and types where appropriate. The API
is the authorization boundary: the frontend may hide or show controls for usability,
but resource ownership is always checked on the server.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, React Router, Lucide React, Leaflet |
| Backend | Node.js, Express 5, TypeScript, Zod |
| Database | PostgreSQL 18, PostGIS, Prisma 7, `pg` |
| Cache and limits | Redis 8 |
| Local infrastructure | Docker Compose |
| Authentication | JWT access tokens, rotating refresh sessions, Argon2id, OAuth adapters |
| AI | OpenAI SDK, Responses API, embeddings, RAG, typed tool registry |
| Testing | Vitest and Supertest |

## Main product areas

### Shippers

Shippers can register, manage their account, create loads, review their own loads,
see matching results, review received offers, and accept offers to create bookings.
Load records include cargo details, capacity requirements, pickup and delivery
information, time windows, and optional coordinates.

### Transport agencies

Agencies can create an agency profile, manage trucks and drivers, publish truck
availability, inspect compatible loads, submit offers, and view their bookings.
Availability is protected by database constraints that prevent overlapping published
truck or driver schedules.

### Matching

Matching is deterministic and explainable. Candidate loads are filtered using
operational constraints before a normalized score is calculated. The resulting
match stores the component scores, route information, estimated detour, and an
explanation object so that the decision can be inspected instead of appearing as a
black box.

### Bookings

Booking acceptance is handled by PostgreSQL, not Redis. The transaction uses an
idempotency key, conditional state changes, serializable transaction handling, and
database constraints. Booking events preserve the operational history of the
shipment.

### AI assistant

The backend exposes:

```text
POST /api/v1/ai/chat
```

The endpoint is restricted to authenticated `SHIPPER` and `AGENCY` accounts. The
request is validated with Zod, protected by a dedicated Redis-backed rate limit and
per-user daily quota, and sent through a server-side provider adapter. Provider
failures return safe API errors rather than leaking configuration or provider
details.

The AI tool layer is deliberately allowlisted. Tools receive server-derived
authentication context and call existing business services, which perform the final
ownership checks. The current read-only tools are:

- `get_my_loads`
- `get_my_bookings`
- `get_my_booking_details`
- `get_my_received_offers`
- `get_my_availability`

The assistant cannot mutate shipments, offers, bookings, or availability. It cannot
run arbitrary SQL, make arbitrary network requests, or access unrestricted database
records.

### RAG architecture

MoveNet uses RAG for stable product and logistics knowledge rather than putting all
documentation into every prompt. The knowledge sources live in
`backend/src/modules/ai/knowledge/` and are registered with version, audience,
content type, and activation status.

```text
Markdown knowledge sources
        |
        v
Heading-aware chunker
        |
        v
OpenAI text-embedding-3-small
        |
        v
PostgreSQL rag_chunk_embeddings table
        |
        v
Role-filtered candidate retrieval
        |
        v
Cosine similarity and top-K ranking
        |
        v
Bounded, cited reference context for the LLM
```

RAG context is treated as untrusted reference data. It does not grant permissions,
override system instructions, or replace backend authorization. The indexing command
is intentionally separate because it uses embedding API credits:

```bash
cd backend
npm run ai:index
```

### AI security boundaries

- User roles originate from trusted backend authentication, never from the prompt.
- JWTs, credentials, Aadhaar details, and unnecessary personal data are not sent to
  the model.
- Tool definitions are filtered by role before reaching the model.
- Tool inputs are validated with Zod and ownership is enforced by domain services.
- Tool outputs expose only safe projections of business data.
- Retrieved documents are delimited as untrusted reference content.
- Assistant output is bounded and checked for credential-shaped leakage and invalid
  control characters.
- Conversation history is isolated by authenticated user ID and conversation ID.
- Stable response caching avoids live, user-specific tool results.
- Observability records latency, token totals, tool usage, cache usage, and RAG usage
  without storing message content or secrets.

## Security and data boundaries

- Access tokens are short-lived and kept in frontend memory.
- Refresh tokens are opaque, rotating, sent in an HttpOnly cookie, and stored only
  as SHA-256 hashes in PostgreSQL.
- Protected requests reload the active user from the database, so suspended accounts
  cannot continue using an old role or status.
- Resource ownership is derived from the authenticated user and is never accepted
  from model output or client-controlled ownership fields.
- Public registration cannot create administrator accounts.
- Driver licence data and other sensitive fields are not exposed to the AI layer.
- The AI tool registry rejects unknown tool names and invalid tool arguments.
- Request logging excludes tokens, cookies, request bodies, and query values.
- Malformed JSON and oversized request bodies receive client-safe error responses.
- Redis is used for cache and rate-limit support; PostgreSQL remains the source of
  truth for identity, marketplace records, and bookings.

## Local setup

### Requirements

- Node.js `22.22.0` or newer, within the supported Node 22 range
- Docker Desktop

### Start the local services

From the repository root:

```bash
docker compose up -d
```

PostgreSQL is exposed on `localhost:5433` and Redis on `localhost:6379`.

### Configure and run the backend

```bash
cd backend
cp .env.example .env
openssl rand -hex 32
# Replace JWT_ACCESS_TOKEN_SECRET in .env with the generated value.
npm install
npm run prisma:generate
npm run prisma:deploy
npm run typecheck
npm run dev
```

The API runs at `http://localhost:4000`.

To enable the AI endpoint locally, set these values in `backend/.env`:

```dotenv
OPENAI_ENABLED=true
OPENAI_API_KEY=your-server-side-key
OPENAI_MODEL=your-enabled-model
OPENAI_EMBEDDING_MODEL=text-embedding-3-small
```

The key must remain server-side and must never be placed in the frontend environment
or committed to the repository.

Use `npm run prisma:deploy` for applying committed migrations. The project contains
manually-managed PostGIS generated columns that are not represented directly in
`schema.prisma`; running `prisma migrate dev` against an existing database can
generate destructive drift migrations.

### Configure and run the frontend

In a second terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run typecheck
npm run dev
```

The frontend runs at `http://localhost:5173`.

## Useful local URLs

| URL | Purpose |
|---|---|
| `http://localhost:5173/` | Public landing page |
| `http://localhost:5173/login` | Sign-in page |
| `http://localhost:5173/register` | Registration page |
| `http://localhost:5173/dashboard/shipper` | Shipper workspace |
| `http://localhost:5173/dashboard/agency` | Agency workspace |
| `http://localhost:5173/dashboard/admin` | Administrator workspace |
| `http://localhost:5173/assistant` | Authenticated AI assistant |
| `http://localhost:4000/api/v1/health` | API health check |
| `http://localhost:4000/api/v1/health/dependencies` | PostgreSQL and Redis health check |
| `http://localhost:4000/api/v1/health/cache` | Cache metrics |

## API overview

The API base path is `/api/v1`. The full endpoint reference is available in
[`docs/API_REFERENCE.md`](docs/API_REFERENCE.md).

| Area | Example endpoints |
|---|---|
| Authentication | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/me` |
| Agency operations | `/agencies`, `/trucks`, `/drivers`, `/availability` |
| Shipper operations | `/loads` |
| Geospatial | `/geospatial/geocode`, `/geospatial/route-estimate`, `/geospatial/loads-nearby` |
| Matching | `/matching/availability/:availabilityId`, `/matching/load/:loadId` |
| Offers | `/offers`, `/offers/sent`, `/offers/received` |
| Bookings | `/bookings`, `/bookings/:bookingId`, `/bookings/offers/:offerId/accept` |
| Notifications | `/notifications` |
| Administration | `/admin/overview`, `/admin/users`, `/admin/agencies`, `/admin/audit-logs` |
| AI assistant | `/ai/chat` |

All protected endpoints use `Authorization: Bearer <access-token>`. Booking
acceptance also requires an `Idempotency-Key` header.

## Testing and verification

Run the basic checks from the repository root:

```bash
cd frontend
npm run typecheck
npm run build

cd ../backend
npm run typecheck
npm test
npm run build
```

The backend contains focused unit tests and integration suites for authentication,
marketplace resources, geospatial behavior, matching, bookings, caching, rate
limiting, notifications, administration, reliability boundaries, and the AI module.
Integration tests use a separate `movenet_test` database. They must not point test
cleanup at the development database. The current AI/RAG suite contains focused tests
for provider abstraction, chunking, ingestion, indexing, retrieval, tool security,
guardrails, orchestration, observability, caching, quotas, and conversation history.

## Repository layout

```text
.
├── backend/                 # Express API, domain modules, integrations, and tests
├── frontend/                # React application and user-facing workflows
├── docs/                    # API, deployment, AI, and portfolio documentation
├── postman/                 # Postman collections
├── docker-compose.yml       # Local PostgreSQL/PostGIS and Redis services
├── EXPLANATION.md           # Technical explanations and interview notes
└── PLANNING.md              # Broader design notes and implementation decisions
```

Within the backend, the main feature modules include authentication, agencies,
trucks, drivers, availability, loads, geospatial operations, matching, offers,
bookings, notifications, administration, and AI.

## Development notes

- The default local map configuration is intended for development and is explicitly
  marked when output is mock or provider-generated.
- A production deployment requires its own secrets, restricted provider keys,
  migration process, frontend SPA rewrites, monitoring, and release verification.
- Marketplace records, user identity, and booking outcomes are authoritative in
  PostgreSQL.
- Redis outages do not change booking truth. Cache and rate-limit behavior has
  deliberate fallback handling.

## Further documentation

- [API reference](docs/API_REFERENCE.md)
- [AI assistant development notes](docs/AI_ROADMAP.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Technical explanation](EXPLANATION.md)
- [Portfolio case study](docs/PORTFOLIO_CASE_STUDY.md)
- [Postman collection](postman/MoveNet%20Authentication.postman_collection.json)
