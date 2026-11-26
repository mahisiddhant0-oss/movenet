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

MoveNet is not yet a live logistics marketplace. Core marketplace and geospatial
foundations are implemented locally; matching, offers, bookings, Redis optimization,
administration, and production deployment remain planned stages.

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
- Role-scoped dashboard data reads for shipper loads and agency profile/fleet/driver/
  availability summaries. Admin dashboard data is intentionally not implemented.
- PostGIS geography generated columns and GIST indexes for load pickup/delivery and
  truck-availability origin/destination points.
- Authenticated geocoding, route-estimate, and agency-only nearby-open-load endpoints.
  The default deterministic mock provider returns `isMock: true`; it never represents
  mock distances or coordinates as real-world values.
- Redis-backed, cache-aside storage for derived geocoding and route responses. Redis
  cache failure falls back to the selected routing provider; it is not a booking source
  of truth. Cache metrics and rate limiting remain Stage 8 work.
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
| Testing | Vitest and Supertest for authentication, agency-profile, truck, and driver integration tests; broader test coverage is planned |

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
| `POST http://localhost:4000/api/v1/loads` | Authenticated shipper load creation |
| `GET http://localhost:4000/api/v1/loads` | Authenticated shipper-owned load list |
| `POST http://localhost:4000/api/v1/geospatial/geocode` | Authenticated geocode through the selected provider |
| `POST http://localhost:4000/api/v1/geospatial/route-estimate` | Authenticated route estimate through the selected provider |
| `GET http://localhost:4000/api/v1/geospatial/loads-nearby` | Agency-only PostGIS nearby-open-load lookup |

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
- Agency-profile, truck, driver, availability, and load ownership are enforced now.
  Availability and loads accept optional coordinates, and Stage 5 adds PostGIS nearby
  filtering plus adapter-based routing. Offers and bookings do not yet exist, so their
  resource-level authorization remains future work.
- PostgreSQL is planned as the source of truth for future bookings; Redis will not be
  used as booking authority.
- Route matching, Google Maps integration, and PostGIS proximity logic are not
  implemented yet.

## Documentation

- [Technical explanation and interview notes](EXPLANATION.md)
- [Development plan and architecture roadmap](PLANNING.md)
- [Postman API collection](postman/MoveNet%20Authentication.postman_collection.json)

## Notes

- Values in `docker-compose.yml` and `.env.example` are for local development only.
- Local `.env` files, `node_modules`, build output, and the private LinkedIn posting
  plan are excluded from Git.
- Deployment is not complete. A future hosted frontend must include an SPA rewrite so
  direct visits to every React route—including public pages, authentication pages,
  and protected dashboard shells—resolve to the React application.
