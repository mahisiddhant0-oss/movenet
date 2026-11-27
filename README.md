# MoveNet

> Smarter Routes. Better Loads. Fewer Empty Miles.

MoveNet is a full-stack logistics marketplace in development. It is being built to
help shippers discover suitable transport capacity and help transport agencies find
compatible return-trip loads, with the long-term goal of reducing empty truck
journeys.

## Project status

- **Stage 0 — Architecture and planning:** complete.
- **Stage 1 — Project setup:** complete and verified locally.
- **Stage 2 — Premium frontend foundation:** complete and reviewed.
  - Batches 1–5 are implemented.
  - Frontend TypeScript checking and the production build pass locally.
- **Stage 3 — Authentication and authorization:** complete and verified locally.
  - Real registration, login, JWT authentication, role checks, refresh-session
    rotation, protected routes, and logout are implemented.
  - Backend integration tests, frontend production build, and local browser-flow
    verification passed.
- **Stage 4 — Database and core marketplace:** complete and verified locally.
  - Agency profiles, trucks, drivers, truck availability, and shipper-owned loads
    have migrated schemas, protected CRUD APIs, ownership checks, pagination, and
    integration tests.
  - Shipper and agency workspaces read their authorized marketplace records from the
    live local API. Administrator data remains deliberately deferred to Stage 9.
- **Stage 5 — Geospatial foundation:** complete and verified locally.
  - Load and availability records support optional coordinates; PostGIS generated
    geography columns and GIST indexes support nearby-open-load filtering.
  - Backend geocoding and routing adapters support a clearly marked deterministic
    mock provider for development and an opt-in Google Maps provider for deployment.
- **Stage 6 — Matching engine:** complete and verified locally.
  - A deterministic, explainable single-load matching workflow applies PostGIS
    pre-filtering, capacity/cargo/time-window rules, route-detour estimates, and
    configurable normalized scoring.
- **Stage 7 — Offers and bookings:** complete and verified locally.
  - Agency offers, shipper acceptance, idempotent serializable booking transactions,
    state transitions, and immutable shipment events are implemented.
- **Stage 8 — Redis optimization:** complete and verified locally.
  - Versioned cache invalidation, process-local cache metrics, Redis-backed atomic
    rate limiting, and cache-failure fallbacks are implemented and tested.
- **Stage 9 — Notifications and administration:** complete and verified locally.
  - Persisted user notifications, audit logs, agency verification, account moderation,
    protected platform reporting, and a live admin overview are implemented.
- **Stage 10 — Testing, security, and reliability:** complete and verified locally.
  - Request IDs, safe JSON/body-limit errors, authorization and reliability coverage,
    isolated PostGIS integration tests, and a documented development baseline are in place.
  - The frontend production-dependency audit is clean. The backend audit reports three
    high-severity Prisma tooling-tree advisories whose only suggested fix is a breaking
    Prisma downgrade; this is documented for a deliberate dependency-resolution pass
    before deployment rather than applied automatically.

MoveNet is not yet deployed or operating as a live logistics marketplace. The core
marketplace, geospatial, matching, offer, booking, Redis, administration, and
reliability foundations are verified locally; deployment remains a planned stage.

- **Stage 11 — Deployment:** prepared, not executed.
  - Vercel SPA configuration, Render Blueprint, production environment inventory,
    migration sequencing, health checks, and release verification runbook are tracked.
  - No public URL or deployment success is claimed until hosting resources are connected.
- **Stage 12 — Portfolio and interview preparation:** in progress.
  - Portfolio case study and API reference are tracked; future screenshots must come
    from a real local or deployed workflow and will not be fabricated.

## What is implemented

### Frontend foundation

- Responsive React, TypeScript, Vite, and Tailwind CSS application.
- MoveNet design tokens, global accessibility defaults, responsive landing page, and
  reusable `Button` component.
- Shared routed marketing navigation and footer using Lucide icons.
- Client-side routes:
  - `/` — landing page
  - `/how-it-works` — planned workflow and matching-decision explanation
  - `/solutions/shippers` — shipper-focused product direction
  - `/solutions/agencies` — transport-agency-focused product direction
  - `/about` — project context and local-only contact preview
  - `/login` — real sign-in screen
  - `/register` — real shipper or transport-agency registration screen
- Protected, responsive role-specific dashboard shells for shippers, transport
  agencies, and administrators, built with a reusable dashboard layout.
- Reusable `FormField`, `StatusBadge`, generic `DataTable`, `Modal`, `Toast`, loading
  skeleton, loading, empty, and error components for future API-driven views.
- Native form validation, password visibility controls, safe error messages, and
  browser-side role routing.
- In-memory access tokens only. The frontend never stores an access token or refresh
  token in local or session storage; the browser sends the HttpOnly refresh cookie.
- Browser session restoration coordinates refresh-token rotation across tabs with the
  Web Locks API and uses non-sensitive lease metadata as a fallback.

### Backend and local infrastructure foundation

- Node.js, Express, TypeScript, and Zod API foundation.
- `GET /api/v1/health` application health endpoint.
- `GET /api/v1/health/dependencies` PostgreSQL/PostGIS and Redis connectivity check.
- PostgreSQL 18 with PostGIS 3.7 through Docker Compose.
- Redis 8 through Docker Compose.
- Prisma 7 configuration, generated client, and versioned `users` identity migration
  with user roles and account status.
- Versioned `refresh_sessions` migration with token-family, expiry, and revocation
  fields. Only a SHA-256 hash of each opaque refresh token is stored.
- Real authentication endpoints for registration, login, refresh, logout, and current
  user lookup. Passwords use Argon2id hashing, access tokens use signed JWTs, and
  protected requests load the user's current role and status from PostgreSQL.
- Registration creates the durable user and the initial refresh session in one
  PostgreSQL transaction, preventing a partial account if session creation fails.
- Versioned Prisma migration for one agency profile per agency account, with a
  pending/verified/rejected verification state separate from account status.
- Agency-profile API endpoints that derive ownership from the authenticated user and
  reject client-controlled ownership or verification fields.
- Versioned truck migrations with agency ownership, normalized globally unique
  registration numbers, integer payload capacity, operational status, and a
  database-level positive-capacity check.
- Scoped truck APIs for registration, paginated fleet listing, retrieval, and updates.
  Trucks are retired through their status rather than hard-deleted, preserving the
  lifecycle boundary needed for future availability and booking records.
- Versioned driver migration and secure agency-owned driver APIs. Licence numbers are
  normalized and globally unique; expired licences and client-controlled agency IDs are
  rejected. Drivers are deactivated by status rather than hard-deleted.
- Vitest and Supertest authentication, agency-profile, truck, and driver integration
  tests using a separate local test database.
- Published truck-availability APIs with timezone-aware start/end windows, optional
  active-driver assignment, status-based cancellation, and PostgreSQL exclusion
  constraints that prevent overlapping published truck or driver schedules.
- Shipper-owned load posting, listing, retrieval, and updates, with validated cargo
  details, payload capacity, pickup/delivery windows, optional coordinates, and
  status-based cancellation.
- Role-scoped dashboard data reads for shipper loads, agency profile/fleet/driver/
  availability summaries, and protected live admin overview totals.
- PostGIS geography generated columns and GIST indexes for load pickup/delivery and
  truck-availability origin/destination points.
- Authenticated geocoding, route-estimate, and agency-only nearby-open-load endpoints.
  The default deterministic mock provider returns `isMock: true`; it never represents
  mock distances or coordinates as real-world values.
- Explainable match records that pair one published truck availability with compatible
  open loads. Mandatory capacity, cargo, time, and detour checks run before a
  configurable normalized score is calculated; mock routes remain visibly marked.
- Agency offers with validated price/expiry and role-scoped sent/received views.
- PostgreSQL-backed booking acceptance using an idempotency key, serializable
  transaction, conditional updates, and database constraints. Booking events preserve
  lifecycle history; Redis is never the booking source of truth.
- Redis cache-aside storage for route/geocode and match-list reads, versioned
  invalidation after relevant writes, and a cache-metrics health endpoint.
- Redis-backed atomic fixed-window limits for authentication and protected API routes;
  cache/rate-limit infrastructure deliberately fails open if Redis is unavailable.
- Persistent in-app notifications for offer and booking events, with user-scoped read
  state and no notification content exposed across accounts.
- Admin-only oversight APIs for users, agencies, trucks, loads, bookings, reports, and
  audit logs. Agency verification and account-status changes write durable audit entries.
- Safe request IDs, structured request metadata without secrets, and client-safe errors
  for malformed JSON and payloads over the 1 MB API limit.
- Strict TypeScript checks for frontend and backend.

## Technology stack

| Area | Technology |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React |
| Backend | Node.js, Express, TypeScript, Zod |
| Database | PostgreSQL, PostGIS, `pg` |
| Cache | Redis |
| Local infrastructure | Docker Compose |
| Data access | Prisma for identity and future relational data; parameterized PostgreSQL queries for advanced PostGIS work |
| Testing | Vitest and Supertest: 48 locally passing unit and integration tests across auth, marketplace, maps, matching, booking, cache, admin, notifications, and reliability boundaries |

## Local setup

### Prerequisites

- Node.js `22.22.0` or later
- Docker Desktop

The project has been verified with Node.js `22.23.4`.

### 1. Start PostgreSQL/PostGIS and Redis

```bash
docker compose up -d
```

MoveNet's PostgreSQL service is exposed on `localhost:5433` because `5432` is often
already occupied by another local project. Redis remains on `localhost:6379`.

### 2. Configure and start the backend

```bash
cd backend
cp .env.example .env
# Generate a local JWT secret and replace the placeholder in .env.
openssl rand -hex 32
npm install
npm run prisma:generate
npm run prisma:deploy
npm run typecheck
npm run dev
```

The API runs at `http://localhost:4000`.

### 3. Start the frontend

Open another terminal:

```bash
cd frontend
cp .env.example .env
npm install
npm run typecheck
npm run dev
```

The frontend runs at `http://localhost:5173`.

## Local URLs

| URL | Current purpose |
|---|---|
| `http://localhost:5173/` | Public MoveNet landing page |
| `http://localhost:5173/how-it-works` | Planned workflow and matching-decision page |
| `http://localhost:5173/solutions/shippers` | Shipper solution direction page |
| `http://localhost:5173/solutions/agencies` | Transport agency solution direction page |
| `http://localhost:5173/about` | Project context and local-only contact preview |
| `http://localhost:5173/login` | Sign-in screen |
| `http://localhost:5173/register` | Shipper or transport-agency registration screen |
| `http://localhost:5173/dashboard/shipper` | Protected shipper dashboard shell |
| `http://localhost:5173/dashboard/agency` | Protected transport-agency dashboard shell |
| `http://localhost:5173/dashboard/admin` | Protected administrator dashboard shell |
| `http://localhost:4000/api/v1/health` | API health response |
| `http://localhost:4000/api/v1/health/dependencies` | PostgreSQL/PostGIS and Redis health response |
| `http://localhost:4000/api/v1/health/cache` | Process-local cache hit/miss/error metrics |
| `GET http://localhost:4000/api/v1/notifications` | Current user's persisted notifications |
| `GET http://localhost:4000/api/v1/admin/overview` | Admin-only platform overview |
| `POST http://localhost:4000/api/v1/loads` | Authenticated shipper load creation |
| `GET http://localhost:4000/api/v1/loads` | Authenticated shipper-owned load list |
| `POST http://localhost:4000/api/v1/geospatial/geocode` | Authenticated geocode through the selected provider |
| `POST http://localhost:4000/api/v1/geospatial/route-estimate` | Authenticated route estimate through the selected provider |
| `GET http://localhost:4000/api/v1/geospatial/loads-nearby` | Agency-only PostGIS nearby-open-load lookup |
| `POST http://localhost:4000/api/v1/matching/availability/:availabilityId/refresh` | Agency-only refresh of deterministic match records |
| `POST http://localhost:4000/api/v1/offers` | Agency creates an offer for an active match |
| `POST http://localhost:4000/api/v1/bookings/offers/:offerId/accept` | Shipper accepts an offer with an `Idempotency-Key` header |

## Verify the local environment

```bash
curl http://localhost:4000/api/v1/health
curl http://localhost:4000/api/v1/health/dependencies

cd frontend
npm run typecheck
npm run build

cd ../backend
npm run typecheck
npm run test:auth
npm run test:agencies
npm run test:trucks
npm run test:drivers
npm run test:availability
npm run test:loads
npm run test:geospatial
npm run test:matching-engine
npm run test:matching
npm run test:bookings
npm run test:cache
npm run test:rate-limit
npm run test:notifications
npm run test:admin
npm run test:reliability
npm test
npm run build
```

The Stage 3 integration suite prepares and migrates a separate `movenet_test`
database. It must never use the development `movenet` database for test cleanup.

## Project structure

```text
.
├── backend/                 # Express API and infrastructure integrations
├── frontend/
│   └── src/
│       ├── components/      # Reusable UI and layout components
│       ├── features/auth/   # Auth API calls, types, and protected routes
│       ├── app/providers/   # React authentication state provider
│       ├── pages/           # Public and authentication-screen routes
│       └── styles/          # Tailwind design tokens and global styles
├── docker-compose.yml       # Local PostgreSQL/PostGIS and Redis services
├── EXPLANATION.md           # Living technical explanation and interview notes
└── PLANNING.md              # Roadmap, architecture plan, and implementation status
```

## Important implementation boundaries

- Login and registration call the real local API. Passwords are sent only over the
  configured API request, never saved in browser storage, and never logged by the
  application.
- Dashboard routes are protected in the browser for user experience. The Express API
  remains the authorization authority and verifies the current account state from the
  database on protected requests.
- Shipper and agency dashboards display read-only records from their authorized APIs.
  Creation and editing remain API-first in the current build; dashboard forms and
  matching workflows are not yet implemented.
- The About-page contact experience is a **local preview**: it does not send or store
  a message.
- Public workflow and solution pages describe planned functionality, not live
  marketplace activity or results.
- Public registration supports only shipper and agency roles. Administrator accounts
  have no public registration path.
- Access tokens are short-lived and kept only in React memory. A separate opaque,
  rotating refresh token is sent in an HttpOnly, `SameSite=Lax` cookie and stored only
  as a hash in PostgreSQL.
- Agency-profile, truck, driver, availability, load, match, offer, booking, notification,
  and administration access
  is role- and resource-scoped in the API. Dashboard creation and booking controls are
  still API-first rather than complete frontend workflows.
- PostgreSQL is the booking source of truth. A booking acceptance transaction uses an
  idempotency key, conditional state changes, and durable shipment events; Redis has no
  authority over booking outcomes.
- Default map output is deterministic mock data and explicitly identified as such. A
  Google Maps key is required before any real provider responses can be used.
- Public registration cannot create administrators. Bootstrap an administrator only via
  the controlled operator command `npm run admin:promote -- user@example.com`, then
  sign in again. The promotion is written to the audit log.

## Documentation

- [Technical explanation and interview notes](EXPLANATION.md)
- [Development plan and architecture roadmap](PLANNING.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Portfolio case study](docs/PORTFOLIO_CASE_STUDY.md)
- [API reference](docs/API_REFERENCE.md)
- [Postman API collection](postman/MoveNet%20Authentication.postman_collection.json)

## Notes

- Values in `docker-compose.yml` and `.env.example` are for local development only.
- Local `.env` files, `node_modules`, build output, and the private LinkedIn posting
  plan are excluded from Git.
- Deployment is not complete. A future hosted frontend must include an SPA rewrite so
  direct visits to every React route—including public pages, authentication pages,
  and protected dashboard shells—resolve to the React application.
