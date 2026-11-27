# MoveNet — Project Explanation

> **Current status:** Stages 0 through 10 are complete and verified locally. The API
> includes core marketplace workflows, PostGIS-supported route-aware matching, offers,
> transaction-safe bookings, Redis cache/rate-limit infrastructure, notifications,
> administration, and reliability boundaries. Deployment remains explicitly planned.

## 1. Project introduction

MoveNet is a planned logistics marketplace connecting shippers who need goods moved
with transport providers who have trucks and routes. Its main goal is to help providers
find suitable shipments for trucks that might otherwise return empty.

The planned application uses a React and TypeScript frontend, a Node.js and Express
API, PostgreSQL with PostGIS, and Redis for selected caching and rate-limiting work.
This document records the intended design and confirmed implementation status.

## 2. Real-world problem

A transport provider may deliver cargo far from its base and then return without
another shipment. The return trip still consumes fuel, driver time, vehicle capacity,
and other operating resources. Empty running can reduce earnings and fleet utilization.

Shippers also need a way to find providers that can carry a shipment at the right time
and along a suitable route. Manual discovery can take time and may miss return-trip
opportunities.

## 3. Proposed solution

MoveNet is planned as a marketplace with three main roles:

- **Shippers** create and manage shipment requests.
- **Transport providers** manage agencies, trucks, drivers, and availability.
- **Administrators** oversee accounts and platform operations.

The matching workflow will first reject candidates that fail required constraints,
such as capacity, cargo compatibility, time-window feasibility, or route order. It
will then rank eligible candidates using a configurable, deterministic score.

A recommendation is an opportunity to review, not a guarantee of profitability or
operational feasibility.

## 4. Technology stack

| Technology | Planned role |
|---|---|
| React | Frontend UI and dashboards |
| TypeScript | Static typing in frontend and backend |
| Vite | Frontend development and build tooling |
| Tailwind CSS | Responsive styling and shared design tokens |
| React Router | Frontend navigation |
| Lucide React | UI icons |
| Node.js | Backend runtime |
| Express | REST API and middleware |
| Zod | Runtime validation for incoming data |
| PostgreSQL | Durable relational data and transactions |
| PostGIS | Indexed geographic queries |
| Prisma | Routine relational access and migrations |
| Redis | Selected caching and rate-limit state; not booking authority |
| Google Maps Platform | Opt-in geocoding and route estimates through a backend adapter |
| Docker Compose | Local PostgreSQL/PostGIS and Redis services |
| Vitest | API integration test runner |
| Supertest | Express API integration tests |
| Git and GitHub | Version tracking and collaboration |
| Vercel | Planned frontend hosting |
| Render or equivalent | Planned Node.js API hosting |

### Backend setup versions for Stage 1

These exact versions are configured in `backend/package.json`:

| Package | Version |
|---|---:|
| Node.js runtime target | >=22.18.0 <25 |
| Express | 5.3.0 |
| Zod | 4.6.7 |
| dotenv | 18.0.10 |
| pg | 8.23.1 |
| redis | 6.3.1 |
| TypeScript | 7.0.2 |
| tsx | 4.23.15 |
| @types/express | 5.0.6 |
| @types/node | 22.20.5 |

The project was verified locally with Node.js 22.23.4.

### Planned environment configuration

Local environment variables will be kept outside tracked source files. Expected names:

- `NODE_ENV`
- `PORT`
- `FRONTEND_ORIGIN`
- `DATABASE_URL`
- `REDIS_URL`
- `JWT_ACCESS_TOKEN_SECRET`
- `JWT_ACCESS_TOKEN_TTL_SECONDS`
- `REFRESH_TOKEN_TTL_DAYS`
- `AUTH_COOKIE_SECURE`
- `TEST_DATABASE_URL`
- `SHADOW_DATABASE_URL` for local `prisma migrate dev` only

Stage 5 adds `MAPS_PROVIDER`, `GOOGLE_MAPS_API_KEY`, and
`ROUTING_CACHE_TTL_SECONDS`. The default `mock` provider is deterministic development
data only; production secrets must be set in the deployment environment.

### Stage 1 verification results

- Backend TypeScript check passed with `npm run typecheck`.
- Frontend TypeScript check passed with `npm run typecheck`.
- The Express API health endpoint returned a successful response.
- The dependency health endpoint successfully reached PostgreSQL/PostGIS and Redis.
- Docker Compose reported PostgreSQL/PostGIS and Redis as healthy.
- A PostGIS query confirmed PostGIS 3.7.0, and Redis returned `PONG`.

### Stage 2 implementation status

The first five Stage 2 batches are implemented in the frontend:

- Shared MoveNet design tokens, global accessibility defaults, and reusable button
  styling.
- A responsive public landing page with a navigation menu and footer.
- Client-side browser routes for `/`, `/how-it-works`, `/solutions/shippers`,
  `/solutions/agencies`, `/about`, `/login`, and `/register`.
- Shared routed marketing navigation and footer across public pages.
- Truthful public pages explaining the planned workflow and shipper/agency product
  direction without presenting unbuilt marketplace behavior as live.
- Reusable `FormField`, `StatusBadge`, generic `DataTable`, `Modal`, `Toast`, and
  loading-skeleton components, alongside reusable loading, empty, and error states.
- Polished UI-only login and registration screens with native field validation,
  password visibility controls, and client-side password-match feedback.
- A catch-all route that redirects unknown frontend paths to the landing page.
- Responsive dashboard-shell previews for shippers, transport agencies, and
  administrators at their own frontend routes.
- Reusable loading, empty, and error components, with a local state switcher to
  verify the interface states without inventing marketplace data.

Stage 2 delivered the original interface-only authentication screens. Stage 3 now
connects them to real backend registration and login flows. The frontend keeps the
short-lived access token in memory only, while the browser carries the opaque refresh
token in an HttpOnly cookie. The application does not write either token to local or
session storage.

Dashboard shells now require an authenticated browser session and redirect users away
from dashboards that do not match their current role. This is a user-experience guard;
the Express API remains the authority for server-side authentication and authorization.
The Stage 4 dashboard connection now displays read-only, role-scoped shipper loads and
agency profile/fleet/driver/availability data from the local API. Creation and editing
remain API-first in the current UI; matching, booking, revenue, and admin data are not
implemented.

The About-page contact experience is deliberately local-only: submitting it displays
an honest notice that no message was sent or stored. No business email or form service
has been integrated yet.

### Stage 2 verification results

- `npm run typecheck` passed in `frontend` after Batches 1–5.
- `npm run build` passed in `frontend` after Batches 1–5 and produced a production
  bundle.
- Browser verification confirmed shipper and agency dashboard preview routes plus the
  loading, empty, and error state selector.
- The project owner visually reviewed and approved the completed Stage 2 interface.
- No end-to-end test against a live marketplace API is claimed yet.

### Stage 3 implementation status

Stage 3 now provides the complete authentication boundary required before marketplace
modules begin:

- Prisma 7 uses the PostgreSQL `pg` adapter and migrations for `users` and
  `refresh_sessions`. A user has a UUID, normalized unique email, Argon2id password
  hash, role, status, and timestamps. A refresh session belongs to a user and stores
  only a SHA-256 token hash, token family identifier, expiry, and revocation time.
  User creation and initial refresh-session creation happen in one transaction.
- Public registration accepts only `shipper` and `agency` roles. The request schema
  normalizes email, requires a 12–128 character password, and rejects attempts to
  self-create an administrator.
- `POST /api/v1/auth/register` and `POST /api/v1/auth/login` issue a short-lived JWT
  access token and set an HttpOnly, `SameSite=Lax`, path-scoped refresh cookie.
- `POST /api/v1/auth/refresh` rotates opaque refresh tokens. Replay of a rotated token
  revokes the token family. `POST /api/v1/auth/logout` revokes the current session and
  clears its cookie. `GET /api/v1/auth/me` returns the authenticated user.
- JWTs contain stable identity only. Authentication middleware verifies the token and
  then fetches the current user from PostgreSQL, so suspended accounts and current
  database roles win over stale token claims.
- The React provider restores a session through the refresh cookie, deduplicates the
  initial refresh request in React Strict Mode, coordinates rotation across browser
  tabs with Web Locks (and a non-sensitive lease fallback), and holds the access token
  only in memory. Login, registration, role-protected dashboards, and logout are real
  flows.
- CORS allows credentials only from `FRONTEND_ORIGIN`; browser requests from other
  origins receive no approval headers. Requests without an `Origin` header remain
  available for local command-line health and API tooling.

This completes the Stage 3 authentication boundary, not the full Stage 4 marketplace
schema. Agency-profile, truck, and driver ownership are implemented in Stage 4
Batches 1–3; ownership checks for loads, offers, and bookings will be added as those
resources are introduced.

### Stage 3 verification results

- Prisma Client generation completed successfully with Prisma 7.10.1, and the two
  Stage 3 identity/session migrations applied to local PostgreSQL.
- Backend `npm run typecheck`, `npm run test:auth`, and `npm run build` passed. The
  authentication suite has 10 integration tests and uses a separate `movenet_test`
  database.
- Frontend `npm run typecheck` and `npm run build` passed.
- The integration suite covered registration; browser verification completed sign-in,
  role-specific route protection, refresh-cookie restoration after a reload, logout,
  and post-logout dashboard protection. The disposable verification account was
  removed afterward.

### Stage 4 Batch 1 implementation status

The first Stage 4 slice establishes a real transport-provider organization boundary
without prematurely mixing in fleet or geospatial concerns:

- The `Agency` Prisma model and `AgencyVerificationStatus` enum are migrated to both
  the local development and isolated test databases.
- An `Agency` has a UUID, business name, contact phone, optional description,
  verification status, and audit timestamps. `ownerUserId` is unique, so one agency
  account can own at most one profile.
- The foreign key uses `ON DELETE RESTRICT`. This preserves an agency profile rather
  than silently deleting it if an owner deletion is ever attempted; a future account
  deletion workflow must resolve the relationship deliberately.
- `POST /api/v1/agencies`, `GET /api/v1/agencies/me`, and
  `PATCH /api/v1/agencies/me` require a current authenticated `AGENCY` user. The API
  derives ownership from the bearer token and never accepts owner, record ID, or
  verification status in a profile request body.
- Zod uses strict request objects, the database unique constraint handles concurrent
  creates, and known database conflicts are returned as safe `409` API errors.
- Browser CORS preflight now explicitly allows `PATCH` for the configured frontend
  origin.

The frontend dashboard has not been connected to these endpoints yet. Truck APIs are
added in Batch 2; drivers, availability, loads, and dashboard integration are deferred
to following Stage 4 batches.

### Stage 4 Batch 1 verification results

- `npm run prisma:migrate -- --name add_agency_profiles` created and applied the
  agency migration locally.
- `npm run typecheck` and `npm run build` passed in `backend`.
- `npm run test:agencies` passed 6 agency-profile integration tests against the
  isolated `movenet_test` database.
- `npm run test:auth` continued to pass all 10 authentication integration tests.
- The prepared combined backend suite passed 16 tests across both files.

### Stage 4 Batch 2 implementation status

Batch 2 establishes a secure fleet boundary without adding route availability or
booking behavior too early:

- The `Truck` model belongs to an `Agency` through a restrictive foreign key. It
  stores a globally unique normalized registration number, body type, integer payload
  capacity in kilograms, operational status, and audit timestamps.
- Prisma migrations add the truck table, a database `CHECK (capacity_kg > 0)`, a
  unique registration-number constraint, a filtered-fleet index, and an index matching
  the default newest-first fleet list.
- `POST /api/v1/trucks`, `GET /api/v1/trucks`,
  `GET /api/v1/trucks/:truckId`, and `PATCH /api/v1/trucks/:truckId` require a
  current authenticated agency with a real agency profile.
- The API derives the agency from the bearer token. Every single-truck read or update
  scopes by both truck ID and agency ID, returning `TRUCK_NOT_FOUND` rather than
  revealing another agency's vehicle.
- Registration numbers are normalized to uppercase alphanumeric form before storage.
  A bounded page-number list supports optional status filtering. Truck capacity must
  be a JSON number and a positive whole number; booleans and numeric strings are
  rejected.
- The public API retires a truck with `PATCH { "status": "retired" }` instead of
  hard-deleting it. This preserves a stable record for future availability, offers,
  and booking history.

### Stage 4 Batch 2 verification results

- `add_trucks` and `add_truck_list_index` migrations applied to local development
  and isolated test databases.
- `npm run typecheck` and `npm run build` passed in `backend`.
- `npm run test:trucks` passed 6 truck integration tests, including cross-agency
  access isolation, duplicate registrations, pagination, invalid input, and
  status-based retirement.
- The prepared combined backend suite passed 22 tests across authentication, agency,
  and truck API files.

### Stage 4 Batch 3 implementation status

Batch 3 adds a secure driver-management boundary without assigning drivers to truck
availability before that operational workflow exists:

- The `Driver` model belongs to an `Agency` through a restrictive foreign key. It
  stores a driver's name, phone number, normalized globally unique licence number,
  licence-expiry date, active/inactive status, and audit timestamps.
- The `add_drivers` migration creates the `drivers` table, global licence-number
  uniqueness, and indexes that support agency-scoped status filtering and a stable
  newest-first list.
- `POST /api/v1/drivers`, `GET /api/v1/drivers`,
  `GET /api/v1/drivers/:driverId`, and `PATCH /api/v1/drivers/:driverId` require a
  current authenticated agency with an existing agency profile.
- Every read and update scopes by both driver ID and agency ID, returning
  `DRIVER_NOT_FOUND` rather than revealing another agency's driver.
- Strict Zod objects reject injected agency IDs. Licence numbers are normalized before
  persistence, licence expiry is accepted only as a real non-expired `YYYY-MM-DD`
  calendar date, and the API uses `PATCH { "status": "inactive" }` rather than
  hard deletion.
- The current-date validation is intentionally in the application layer. PostgreSQL
  `CHECK` constraints cannot safely use `CURRENT_DATE` because that expression is not
  immutable; future bookings must also re-check licence validity at assignment time.

### Stage 4 Batch 3 verification results

- `add_drivers` applied to local development and isolated test databases.
- `npm run typecheck` passed in `backend`.
- `npm run test:drivers` passed 6 driver integration tests covering lifecycle,
  cross-agency isolation, current-role checks, invalid/expired data, duplicate
  licences under concurrent requests, pagination, and status filtering.

### Stage 4 Batch 4 implementation status

Batch 4 introduces planned truck availability without falsely treating location labels
as geocoded route data:

- A published availability belongs to one agency and truck, optionally assigns one
  active driver, stores origin/destination labels and timezone-aware start/end times,
  and is cancelled through status rather than hard deletion.
- PostgreSQL validates end-after-start and uses GiST exclusion constraints to prevent
  overlapping published windows for the same truck or assigned driver—even under
  concurrent requests. Adjacent windows are allowed.
- The API requires an active truck and, when assigned, an active driver owned by the
  current agency. It provides agency-scoped create, list, retrieve, update, and
  cancellation routes at `/api/v1/availability`.

### Stage 4 Batch 4 verification results

- `add_truck_availability` applied to local development and isolated test databases.
- `npm run typecheck` and `npm run test:availability` passed locally. The availability
  suite covers lifecycle, ownership, invalid windows, foreign resources, and concurrent
  overlap rejection.

### Stage 4 Batch 5 implementation status

The final Stage 4 batch completes the first marketplace records and connects the
existing dashboard shell to authorized API data:

- The `Load` model belongs to a shipper `User` through a restrictive foreign key. It
  stores cargo description, required payload capacity, pickup and delivery labels,
  optional coordinates, time windows, status, and audit timestamps.
- `POST /api/v1/loads`, `GET /api/v1/loads`, `GET /api/v1/loads/:loadId`, and
  `PATCH /api/v1/loads/:loadId` require a current shipper. Reads and updates scope the
  load to that user; records cannot be edited after cancellation or booking.
- Strict Zod validation checks coordinate bounds, positive integer capacity, and the
  ordering of pickup and delivery time windows. Loads use status-based cancellation,
  not a public hard-delete route.
- Shipper and agency dashboard routes now make authenticated read-only API calls. The
  administrator workspace remains intentionally unavailable until Stage 9.

### Stage 4 Batch 5 verification results

- The `add_loads_and_location_coordinates` migration applied to the local development
  and isolated test databases.
- `npm run test:loads` passed the load lifecycle and cross-shipper ownership test.
- Frontend `npm run typecheck` and `npm run build` passed after dashboard API wiring.

### Stage 5 implementation status

Stage 5 adds a bounded geospatial foundation without claiming a matching engine:

- Optional latitude/longitude coordinates are modeled on loads and truck availability.
  PostGIS generated `geography(Point, 4326)` columns and GIST indexes support pickup,
  delivery, origin, and destination proximity filtering.
- `GET /api/v1/geospatial/loads-nearby` is restricted to agencies. It runs a
  parameterized PostGIS `ST_DWithin` query and uses KNN ordering to return nearby open
  load pickups by distance. It does not calculate road routes or create matches.
- `POST /api/v1/geospatial/geocode` and
  `POST /api/v1/geospatial/route-estimate` are authenticated integration endpoints.
  A maps adapter isolates a deterministic mock provider from the opt-in Google Maps
  provider. Mock responses explicitly return `provider: "mock"` and `isMock: true`.
- Derived geocode and route responses use Redis cache-aside storage with a configured
  TTL. Redis failures fall back to the selected provider; Redis is not a source of
  truth and cache metrics/rate limiting remain Stage 8 work.

### Stage 5 verification results

- The PostGIS migration applied to local development and the isolated test database.
- `npm run test:geospatial` passed mock-response labeling and a nearby-open-load
  PostGIS query end to end.
- The full backend suite passed 33 integration tests; backend typecheck and build
  also passed.

### Stage 6 implementation and verification status

Stage 6 delivers a deterministic, single-load matching workflow. Parameterized PostGIS
proximity queries reduce the candidate set before capacity, cargo-body compatibility,
ordered time-window, and detour filters run. Eligible candidates receive a configurable
normalized score from route, profitability, time, and capacity components. Scores and
rejection reasons are persisted as explainable match records. Development routing is
always labelled `isMockRoute: true`; mock output is never real-world route data.

`npm run test:matching-engine` passed 2 rule/scoring tests and
`npm run test:matching` passed its integration workflow locally.

### Stage 7 implementation and verification status

Agencies can create or withdraw offers only for their active matches, and shippers can
view or reject offers only for their own loads. Offer acceptance requires a shipper
`Idempotency-Key`. A serializable PostgreSQL transaction conditionally reserves the
load and availability, accepts one offer, rejects competing pending offers, creates a
booking, and writes its first shipment event together. Booking transitions are
role-scoped and events remain append-only.

`npm run test:bookings` passed idempotency, concurrent-acceptance, authorization, and
shipment-event coverage locally.

### Stage 8 implementation and verification status

Route/geocode and match-list reads use Redis cache-aside storage with bounded TTLs.
Match, load, availability, offer, and booking mutations increment a versioned cache
scope, making old keys unreachable without unsafe broad key scans. The cache health
endpoint exposes process-local counters which reset on API restart. Authentication and
protected API routes use atomic Redis fixed-window rate limits and deliberately fail
open with an infrastructure log if Redis is unavailable.

`npm run test:cache` passed cache hit/miss/write/invalidation plus malformed-cache
fallback coverage, and `npm run test:rate-limit` passed limit/header coverage. After
test-database preparation, the complete backend suite passed **43 tests across 12
files** locally.

### Frontend deployment note

Vite serves the React application correctly during local development. Before a
production deployment, frontend hosting must be configured with an SPA rewrite so a
direct request to any public, authentication, or dashboard route serves the React
`index.html` entry point.

## 5. System architecture

```mermaid
flowchart TD
    Browser[React + TypeScript frontend]
    API[Express REST API]
    Middleware[Validation, authentication, authorization, errors]
    Services[Application services]
    DB[(PostgreSQL + PostGIS)]
    Redis[(Redis)]
    Maps[Google Maps adapter]
    Mock[Development mock routing adapter]

    Browser -->|HTTPS REST requests| API
    API --> Middleware
    Middleware --> Services
    Services --> DB
    Services <--> Redis
    Services --> Maps
    Services --> Mock
```

The mock routing adapter supports development when Google Maps credentials are
unavailable. Its output must be identified as simulated and must never be presented as
a real-world distance or travel time.

### Request lifecycle

1. The browser sends an HTTP request to an Express route.
2. Middleware performs applicable parsing, authentication, authorization, and Zod
   validation.
3. A controller translates between HTTP and application code.
4. A service applies the relevant business rules.
5. The service reads or writes PostgreSQL using Prisma or an isolated, parameterized
   PostGIS query.
6. Redis may be used for eligible short-lived cached data or rate-limit state.
7. The API returns a consistent success or error response.
8. The frontend renders the result, loading state, empty state, or error state.

### Architecture choice

MoveNet is planned as a **modular monolith**: one backend application organized into
feature modules. This keeps early deployment and transactions straightforward while
retaining clear boundaries. Microservices are not planned unless measured needs
justify them.

## 6. Database architecture

The database is relational and normalized around users, agencies, trucks, drivers,
availability, and shipper loads. Matches, offers, bookings, events, and notifications
remain future entities for later stages.

### Initial entities and relationships

- **User** stores account identity, password hash, role, and account state.
- **Agency** represents a transport provider organization and has one owner account;
  this profile model is implemented in Stage 4 Batch 1.
- **Truck** belongs to an agency and records a unique registration number, body type,
  positive integer payload capacity, and operational status; this model is implemented
  in Stage 4 Batch 2.
- **Driver** belongs to an agency. Availability can identify its planned driver.
- **TruckAvailability** represents a truck’s planned route and time window. It may
  store geographic endpoints and a route line.
- **Load** represents a shipper’s request, cargo details, capacity needs, and
  pickup/drop-off windows.
- **Match** records a load and availability candidate produced by matching.
- **Offer** represents a provider’s commercial offer for a candidate shipment.
- **Booking** records the confirmed agreement and current lifecycle state.
- **ShipmentEvent** records important booking status changes as history.
- **Notification** records a user-facing platform event.

```mermaid
erDiagram
    USER ||--o| AGENCY : owns
    AGENCY ||--o{ TRUCK : operates
    AGENCY ||--o{ DRIVER : employs
    TRUCK ||--o{ TRUCK_AVAILABILITY : publishes
    DRIVER o|--o{ TRUCK_AVAILABILITY : may_drive
    USER ||--o{ LOAD : posts
    LOAD ||--o{ MATCH : considered_for
    TRUCK_AVAILABILITY ||--o{ MATCH : considered_for
    MATCH ||--o{ OFFER : receives
    OFFER ||--o| BOOKING : may_create
    BOOKING ||--o{ SHIPMENT_EVENT : records
    USER ||--o{ NOTIFICATION : receives
```

The initial diagram uses a one-to-one User/Agency ownership relationship. If multiple
agency members are needed, we can introduce an explicit membership relationship.

### Data rules to implement

- Use primary keys, foreign keys, unique constraints, and useful indexes.
- Add GiST spatial indexes for geography columns used in proximity queries.
- Store money as fixed-precision decimal values, never floating-point values.
- Store timezone-aware timestamps and use UTC application conventions.
- Use transactions and concurrency controls for booking operations.
- Preserve booking and shipment event history.
- Check both role permissions and resource ownership.
- Use parameterized SQL for custom PostGIS operations.

A candidate match is derived data. It is not the same thing as a confirmed booking.
PostgreSQL remains the durable source of truth.

## 7. API architecture

The backend exposes REST endpoints grouped by feature module. Authentication,
agency-profile, truck, and driver modules are implemented; other marketplace paths
are documented only when they are implemented.

Current endpoints:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Application liveness response |
| `GET` | `/api/v1/health/dependencies` | PostgreSQL/PostGIS and Redis connectivity response |
| `POST` | `/api/v1/auth/register` | Register a shipper or agency and start a session |
| `POST` | `/api/v1/auth/login` | Authenticate with a generic invalid-credentials response |
| `POST` | `/api/v1/auth/refresh` | Rotate a valid refresh session and return a new access token |
| `POST` | `/api/v1/auth/logout` | Revoke the current refresh session and clear its cookie |
| `GET` | `/api/v1/auth/me` | Return the current active user for a valid bearer token |
| `POST` | `/api/v1/agencies` | Create the current agency account's profile |
| `GET` | `/api/v1/agencies/me` | Return the current agency account's profile |
| `PATCH` | `/api/v1/agencies/me` | Update permitted fields on the current agency account's profile |
| `POST` | `/api/v1/trucks` | Register a truck for the current agency profile |
| `GET` | `/api/v1/trucks` | Paginate the current agency's fleet, optionally filtered by status |
| `GET` | `/api/v1/trucks/:truckId` | Retrieve a truck only when the current agency owns it |
| `PATCH` | `/api/v1/trucks/:truckId` | Update permitted truck fields or retire the truck |
| `POST` | `/api/v1/drivers` | Create a driver for the current agency profile |
| `GET` | `/api/v1/drivers` | Paginate the current agency's drivers, optionally filtered by status |
| `GET` | `/api/v1/drivers/:driverId` | Retrieve a driver only when the current agency owns it |
| `PATCH` | `/api/v1/drivers/:driverId` | Update permitted fields or deactivate the driver |
| `POST` | `/api/v1/availability` | Publish truck availability for the current agency |
| `GET` | `/api/v1/availability` | Paginate current-agency availability records |
| `GET` | `/api/v1/availability/:availabilityId` | Retrieve current-agency availability only |
| `PATCH` | `/api/v1/availability/:availabilityId` | Update or cancel current-agency availability |
| `POST` | `/api/v1/loads` | Create a shipment load for the current shipper |
| `GET` | `/api/v1/loads` | Paginate the current shipper's loads |
| `GET` | `/api/v1/loads/:loadId` | Retrieve a load only when the current shipper owns it |
| `PATCH` | `/api/v1/loads/:loadId` | Update or cancel a current-shipper load |
| `POST` | `/api/v1/geospatial/geocode` | Geocode with the configured maps adapter |
| `POST` | `/api/v1/geospatial/route-estimate` | Estimate a route with the configured maps adapter |
| `GET` | `/api/v1/geospatial/loads-nearby` | Agency-only PostGIS nearby-open-load filter |

Planned API areas:

- Account profile beyond the current agency boundary.
- Match discovery and explanations.
- Offers and booking lifecycle.
- Notifications.
- Administrative review and reports.
- Health checks.

Routes map HTTP methods and paths. Controllers handle HTTP translation. Services own
business rules. Prisma handles ordinary data access; parameterized SQL handles
focused PostGIS queries. Middleware handles shared concerns.

List endpoints will use bounded pagination. Errors will have a consistent client-safe
shape and will not expose stack traces or secrets.

## 8. Authentication and security

The implemented authentication system uses Argon2id password hashing, signed
short-lived JWT access tokens, rotating opaque refresh tokens, and role-based
authorization. Authentication identifies the caller; authorization checks whether that
caller can perform an action on the specific resource.

The frontend sends credentials only to the configured API endpoint. It keeps the
access token in React memory and cannot read the refresh token because that cookie is
HttpOnly. The backend stores only a hash of the refresh token, not its raw value.
Refreshing a session replaces the old token and reuse of an old token revokes its
family. This reduces the usefulness of a stolen older refresh token, although no
browser-session design removes all account-compromise risk.

Security rules:

- Validate external data with Zod at API boundaries.
- Never store plaintext passwords, raw refresh tokens, or hardcoded real secrets.
- Verify JWT issuer, audience, algorithm, expiry, and subject before looking up the
  active user record. Do not trust a mutable role or status captured in a token.
- Enforce ownership for agency, truck, driver, availability, and load resources; add
  the same checks when future offers and bookings are added.
- Validate required environment settings at application startup.
- Allow credentialed CORS only for the exact configured frontend origin; do not use a
  wildcard with credentials.
- Do not log passwords, access tokens, refresh tokens, or sensitive request data.
- Use `Secure` cookies in production. The local development cookie is intentionally
  non-secure only because local HTTP is used.
- Keep access tokens short-lived and rotate/revoke refresh sessions.
- Return safe errors to clients without exposing internals.

A valid JWT does not grant access to every record and does not replace authorization
checks or expiry planning.

## 9. Geospatial architecture

PostGIS supports geographic filtering through generated geography points and GIST
indexes on load and availability coordinates. The current nearby-load endpoint filters
open load pickups around an agency-supplied point; it is not a road-route matcher.

Google Maps is accessed through a backend adapter for geocoding and route estimates.
Provider-specific details remain inside that integration layer. Local development uses
a deterministic mock adapter whose response advertises `isMock: true`.

The development mock adapter returns simulated data. It must be labeled as such.
Straight-line proximity can filter rough candidates, but it is not the same as road
distance or driving time.

A route match has two parts:

1. **Geographic candidate filtering:** check whether shipment points are close enough
   to a route or configured corridor.
2. **Route cost evaluation:** estimate the additional distance or time needed to serve
   the load using routing data.

Provider outages, quotas, invalid coordinates, and incomplete responses need explicit
handling.

## 10. Matching algorithm

The first matching version will be deterministic and rule-based.

### Planned filtering sequence

1. Find truck availability records that overlap the load’s time window.
2. Reject trucks that lack payload capacity or cargo compatibility.
3. Check that pickup and drop-off are served in the correct route order.
4. Reject candidates exceeding configured proximity or detour limits.
5. Estimate remaining time and detour cost when route data is available.
6. Score eligible candidates and return a reason for the recommendation.

Initial illustrative score:

```text
Score =
    0.35 × RouteCompatibility
  + 0.25 × Profitability
  + 0.20 × TimeCompatibility
  + 0.20 × CapacityUtilization
```

Each component must be normalized to a documented scale. Weights are configurable
assumptions, not a mathematically optimal formula. A score ranks candidates; it does
not guarantee profit, safety, or schedule feasibility.

For `n` prefiltered candidates with constant-time checks, a simple filter-and-score
pass is approximately `O(n)`. Spatial indexes reduce the number of candidates that
need application-level evaluation. External route calls may dominate latency and
cost.

Multiple loads, multiple stops, and route sequencing are future work, after the
single-load workflow is dependable.

## 11. Redis caching

Redis caches derived geocoding, route-estimate, and match-list responses with bounded
TTLs. PostgreSQL remains authoritative. Versioned invalidation makes stale match-list
keys unreachable after relevant writes while old keys expire naturally.

A cache-aside read checks Redis, loads from the database or provider on a miss, then
stores the result with a configured TTL. Mutations must invalidate or refresh affected
cache keys. The relevant keys and rules will be defined with each feature.

If Redis is unavailable, safe cache reads should fall back to the authoritative source.
Authentication and protected API routes use atomic Redis fixed-window counters. Redis
unavailability is intentionally fail-open, with an application log entry, so cache or
rate-limit infrastructure does not make bookings unavailable. No cache performance
improvement has been measured.

## 12. Booking consistency

Booking is a critical write and uses PostgreSQL transactions and database-backed state
transitions, not Redis locks as the source of truth.

The implemented first version:

- Defines permitted offer and booking status transitions.
- Makes offer acceptance and availability reservation atomic inside a serializable
  transaction.
- Uses conditional updates so competing requests cannot both claim the same single-load
  availability record.
- Adds uniqueness constraints for booking conflicts represented in the schema.
- Uses durable shipper-scoped idempotency keys for retryable booking creation.
- Preserves shipment events for history.

A unique booking per availability may not prevent conflicts if overlapping availability
records exist for one truck. That case needs an explicit database-level conflict rule.

## 13. Development stages

| Stage | Scope | Status | Tested |
|---|---|---|---|
| 0 | Architecture and project planning | Completed | Not applicable; planning only |
| 1 | Vite frontend, Express API, health endpoint, Docker services, configuration | Completed | Verified locally: TypeScript checks, API health checks, PostgreSQL/PostGIS, and Redis |
| 2 | Design system, public pages, routing, authentication screens, dashboard shells, reusable UI | Completed — Batches 1–5 implemented; dashboards remain clearly labeled UI previews | Frontend TypeScript check and production build passed for Batches 1–5; dashboard browser-preview verification and project-owner visual review completed |
| 3 | Registration, login, password hashing, JWT, role authorization, protected routes, and session lifecycle | Completed | Backend typecheck, 10 authentication integration tests, backend build, frontend typecheck/build, browser-flow verification, and project-owner confirmation completed |
| 4 | PostgreSQL schema/migrations and core marketplace APIs | Completed — Batches 1–5 | Agency, truck, driver, availability, and load migrations plus protected APIs are implemented; role-scoped read-only dashboard data is connected. Full backend suite passed 33 integration tests locally. |
| 5 | Location model, PostGIS, geocoding, route adapter, geographic queries | Completed | Generated geography columns, GIST indexes, nearby-open-load PostGIS query, mock/Google adapters, Redis route/geocode cache, and geospatial integration test are verified locally. |
| 6 | Candidate filters, detour/time checks, scoring, explanations, and tests | Completed | Matching unit and integration tests passed locally. |
| 7 | Offers, bookings, transactions, idempotency, and shipment events | Completed | Booking integration tests passed locally, including concurrency and idempotency. |
| 8 | Redis caching, invalidation, rate limiting, metrics, and tests | Completed | Cache and rate-limit integration tests passed; full suite: 43 tests across 12 files. |
| 9 | Notifications, administration, verification, reports, and audit logging | Completed | Notification/admin APIs, durable records, audit logs, protected reporting, and live admin overview are implemented and tested locally. |
| 10 | Broader tests, security review, and measured performance work | Completed locally | 48 tests across 15 files passed locally; request/error boundaries and development-only health baseline are documented. Frontend audit is clean; backend Prisma tooling-tree advisories require a deliberate pre-deployment resolution. |
| 11 | Production configuration and deployment preparation | Prepared — not deployed | Vercel SPA config, Render Blueprint, environment inventory, migration/release runbook, and health-check checklist are documented. No public deployment is claimed. |
| 12 | Portfolio materials and interview preparation from verified implementation | In progress | Portfolio case study and API reference are written from verified implementation. Real screenshots and a hosted demo URL remain dependent on a genuine deployment. |

A feature is only marked completed after its agreed implementation scope is done.
Testing status changes only after actual results are provided.

## 14. Engineering decisions

| Decision | Planned choice | Reason and trade-off |
|---|---|---|
| Primary database | PostgreSQL | Relational constraints and transactions suit marketplace and booking relationships. |
| Geographic queries | PostGIS | Provides spatial types and indexed operations; application-only calculations do not efficiently filter large datasets. |
| Application architecture | Modular monolith | Keeps early deployment and transaction flows simpler than microservices while preserving feature boundaries. |
| API style | REST | Fits the resource-oriented workflows and standard HTTP tooling. |
| Matching | Deterministic rules and configurable score | Explainable and testable without training data, but weights are assumptions. |
| Cache | Redis for selected derived data and counters | Can reduce repeated work but adds invalidation and failure-handling complexity. |
| Data access | Prisma plus focused parameterized SQL | Prisma handles routine operations; SQL supports advanced PostGIS queries. |
| Routing | Google Maps behind an adapter | Isolates vendor details; quotas, latency, and provider cost remain considerations. |
| Money | Fixed-precision decimal | Avoids binary floating-point currency errors; rounding and currency rules still need definition. |
| Booking authority | PostgreSQL | Transactions and durable constraints protect booking state. Redis is not authoritative. |
| Agency profile ownership | One profile per agency account | A unique owner foreign key gives a simple, enforceable organization boundary now; supporting multiple agency members later requires a dedicated membership table. |
| Agency verification | Independent verification status | Business verification is distinct from account suspension. Administrator-controlled transitions are intentionally deferred to Stage 9. |
| Truck capacity | Integer kilograms plus database check | Payload is a discrete operational quantity; strict JSON validation and a positive-capacity `CHECK` constraint prevent invalid values. |
| Truck removal | Status-based retirement | A vehicle will need stable references once availability and booking records exist, so the public API retires rather than hard-deletes it. |
| Driver licence expiry | Application-level date validation plus assignment-time re-check | PostgreSQL `CHECK` constraints require immutable expressions, so a dynamic `CURRENT_DATE` expiry rule is unsuitable. |
| Notifications | Durable PostgreSQL rows with best-effort post-commit creation | Notification failure cannot roll back a committed booking; a transactional outbox is a future delivery-guarantee upgrade. |
| Administrator bootstrap | Operator-only promotion script | Avoids public admin signup; promotion requires deployment access and is written to audit logs. |

## 15. Problems encountered and solutions

| Problem | Root cause | Resolution | Verification |
|---|---|---|---|
| The initial PostGIS image could not run on Apple Silicon. | The selected image had no `linux/arm64/v8` manifest. | Replaced it with the pinned ARM64-compatible Kartoza PostGIS image. | Docker Compose reported PostgreSQL/PostGIS healthy and a PostGIS 3.7.0 query succeeded. |
| Dependency audit flagged Zod 4.6.5. | That release was affected by a high-severity memory-exhaustion advisory. | Updated the direct dependency to Zod 4.6.7. | The frontend install reported zero vulnerabilities; backend package configuration now pins the patched version. |
| A CORS test received approval headers for an unexpected browser origin. | The initial static CORS-origin configuration always emitted the configured origin header rather than explicitly deciding whether the request origin was trusted. Browsers would reject the mismatch, but the server policy was not as clear or strict as intended. | Replaced the static configuration with an exact-origin callback: the configured frontend origin and requests without an `Origin` header are accepted; untrusted browser origins receive no CORS approval. | The CORS integration test now passes alongside the remaining 9 authentication tests. |
| Logout arrived on the sign-in page even though the dashboard tried to navigate home. | Clearing authentication while still on a protected dashboard triggered the protected-route redirect before the dashboard's second navigation could win. | Made the intended successful logout destination `/login`, which aligns with the protected-route behavior. | Browser verification signed in, signed out, and then confirmed a direct dashboard URL redirected to `/login`. |
| The generated Prisma Client did not yet expose the new `Agency` model after migration. | TypeScript was checking a client generated from the prior schema. | Explicitly ran Prisma Client generation after the migration. | Backend typecheck and production build passed. |
| Concurrent agency-profile creation initially returned a generic 500 error. | Prisma 7's PostgreSQL adapter reports the unique-constraint name through nested driver metadata instead of the older `meta.target` shape. | Mapped only the known agency-owner constraint name to the safe duplicate-profile response; other unique failures remain unexpected errors. | The concurrency test now produces one `201` and one `409`. |
| Generic numeric coercion would accept invalid JSON capacity values. | Boolean and string inputs can be coerced into numbers by generic parsers. | Truck payloads use strict JSON number validation; query-string pagination alone uses coercion. | Truck tests reject `true` and numeric-string capacity values. |
| A hard delete would erase a future truck history boundary. | Availability, offers, and bookings will need to preserve their truck reference. | Removed the public delete endpoint and retire trucks with an explicit status update. | The truck lifecycle test confirms scoped retirement. |
| MoveNet's PostGIS container could not start on the default host port. | Another local project already owned port 5432. | Mapped only MoveNet's PostgreSQL container to host port 5433 and aligned the local example URLs. | MoveNet PostGIS became healthy on 5433; the other project container was left untouched. |
| A licence-expiry database check was considered. | PostgreSQL check constraints require immutable expressions, so `CURRENT_DATE` cannot be used safely. | Validate expiry at the API boundary and re-check it when future driver assignments are created. | Driver tests reject expired dates and accept valid future calendar dates. |
| Stage 9 parsed filters failed TypeScript checking. | `exactOptionalPropertyTypes` distinguishes omitted query filters from properties explicitly set to `undefined`. | Represented parsed optional filters precisely in module types. | Backend typecheck, notification, and admin integration tests passed. |

## 16. Performance benchmarks

On 27 November 2026, 30 sequential local `GET /api/v1/health` requests against the
Node development server measured 1.45 ms median, 1.85 ms p95, and 28.25 ms maximum.
This development-only baseline excludes database work, external providers, concurrent
traffic, and network latency; it is not a production-performance claim. Matching
quality, database-query, and concurrent-load benchmarks remain future work.

### Dependency-security review

On 27 November 2026, `npm audit --omit=dev` reported zero frontend production
vulnerabilities. The backend audit reported three high-severity advisories through the
Prisma tooling dependency tree (`effect <= 3.22.0`). Its automated suggestion would
downgrade Prisma across a major version boundary, so it was not applied automatically.
This must be reviewed and resolved or explicitly risk-accepted before deployment.

## 17. Interview explanation

These drafts distinguish the current verified authentication implementation from the
planned marketplace. The implemented frontend includes public pages, real
registration/login, protected dashboard shells, and safe session restoration;
marketplace workflows remain planned work.

### 30-second project pitch

> MoveNet is a logistics marketplace concept focused on reducing empty return
> journeys. It connects shippers with transport providers and is designed to rank
> shipment opportunities against truck routes, capacity, and available time. Its
> planned stack is React and TypeScript, an Express API, and PostgreSQL with PostGIS.
> The first matching version is intended to be rule-based and explainable.

### 60-second project pitch

> MoveNet addresses a logistics inefficiency: trucks may complete a delivery and
> return without cargo, while shippers need suitable transport. The product is
> designed as a marketplace where shippers post loads and providers publish truck
> availability. A backend workflow filters candidates by route order, capacity,
> cargo compatibility, and time, then ranks the remaining opportunities. The planned
> architecture is a modular monolith with a React frontend, an Express REST API,
> PostgreSQL/PostGIS for durable and spatial data, and Redis for selected caching and
> rate limiting. Secure account flows are already implemented with Argon2id password
> hashing, short-lived JWTs, rotating refresh sessions, and current-user checks. Booking
> correctness is planned around PostgreSQL transactions.

### 2-minute technical explanation

> I planned MoveNet as a modular monolith because the first version needs clear
> boundaries but does not need microservices. The React frontend calls an Express
> REST API. Requests pass through validation and authorization middleware before
> controllers call services. Services own business rules and use Prisma for routine
> persistence. Spatial filtering uses PostGIS, with parameterized SQL for queries
> that benefit from database-specific functions.
>
> The first implemented module is authentication. Zod validates inputs, Argon2id
> hashes passwords, a short-lived JWT identifies the caller, and an opaque refresh
> token rotates in an HttpOnly cookie. The API stores only the refresh-token hash. On
> protected requests it looks up the current PostgreSQL user after JWT verification so
> a suspended account or changed role cannot rely on stale token claims.
>
> The key workflow matches shipment requests to planned truck availability. It first
> applies hard constraints: capacity, cargo compatibility, time-window overlap, route
> order, and configured proximity or detour limits. Only surviving candidates receive
> a configurable score. I would describe that score as a ranking aid, not a proven
> optimum. Google Maps route estimates are isolated behind a backend adapter, and a
> development mock must be labeled as simulated.
>
> Bookings are more sensitive than recommendations. PostgreSQL remains the source of
> truth, and accepting an offer must use a transaction and concurrency strategy so
> competing requests cannot reserve the same capacity. Redis can accelerate selected
> reads and hold shared rate-limit counters, but it cannot create or lose a booking.
> I would update this explanation with actual implementation and test evidence as
> each stage is completed.

### 5-minute system design walkthrough

1. **Users and workflows:** Shippers create loads; providers manage agencies, trucks,
   drivers, and availability; administrators oversee operations.
2. **Request path:** The browser calls REST endpoints. Express middleware validates
   input and checks identity and role. Controllers delegate business logic to
   module services.
3. **Persistence:** PostgreSQL stores accounts, marketplace data, offers, bookings,
   and event history. Foreign keys and constraints enforce durable relationships.
   PostGIS adds spatial types, indexes, and geographic filtering.
4. **Matching:** The service narrows candidates using time, capacity, cargo, route
   order, and proximity. It estimates detour and time when route data is available,
   then calculates a configurable score with an explanation.
5. **External routing:** A backend adapter calls Google Maps, validates provider
   responses, handles failures and quotas, and allows a deterministic development
   mock. Mock values are identified as simulated.
6. **Booking correctness:** PostgreSQL transactions and conditional state changes
   protect bookings from races. Idempotency supports safe retries. The schema must
   also prevent conflicting availability for the same truck.
7. **Performance:** PostGIS indexes reduce geographic scans. Redis may cache suitable
   derived reads and hold rate-limit counters with measured TTLs and explicit
   invalidation. PostgreSQL remains authoritative.
8. **Security and operations:** Passwords are hashed with Argon2id; JWTs support
   authentication; role checks are paired with resource ownership checks. Secrets
   stay outside source control. Health checks, logs, and tests are added as work
   progresses.
9. **Trade-offs and scaling:** A modular monolith reduces early operational
   complexity. If measured bottlenecks emerge, optimize queries, scale API instances,
   or isolate a module. Do not introduce distributed systems without evidence.

## 18. Interview questions

These answers distinguish verified authentication behavior from marketplace plans and
should be revised again as future stages are tested.

1. **Why PostgreSQL instead of MongoDB?** Marketplace entities have important
   relationships; PostgreSQL constraints and transactions express them directly.
2. **Why PostGIS?** It adds geographic types, spatial operations, and indexes to
   PostgreSQL, so proximity filtering can run in the database.
3. **Does PostGIS calculate a driving route?** No. It supports spatial operations;
   road distance and travel time need routing data from a provider.
4. **How does matching work?** It filters hard constraints first, then ranks eligible
   candidates with a configurable score.
5. **Why rule-based matching first?** It is deterministic, explainable, and testable
   without training data.
6. **Are the score weights optimal?** No. They are starting assumptions that need
   validation against business outcomes.
7. **What is matching complexity?** A basic pass over `n` prefiltered candidates is
   approximately `O(n)` if per-candidate checks are constant time.
8. **How would you improve matching performance?** Reduce candidates with indexes,
   avoid repeated routing calls, batch bounded requests, and profile the workflow.
9. **How do you calculate route deviation?** Compare a shipment against the planned
   route using routing estimates; straight-line distance is only a rough filter.
10. **Why a modular monolith?** It preserves clear feature boundaries with simpler
    deployment and transaction handling than microservices.
11. **Why REST instead of GraphQL?** The workflows are resource-oriented and do not
    yet need GraphQL's flexible query model.
12. **What does Express do?** It routes HTTP requests and composes middleware;
    services keep business rules separate.
13. **Why Zod if TypeScript is used?** TypeScript types disappear at runtime. Zod
    validates untrusted request data when it enters the API.
14. **How do you prevent access to another user's load?** Authenticate the caller,
    then check role and resource ownership for that specific record.
15. **How are passwords stored?** With Argon2id hashes in PostgreSQL; plaintext
    passwords never persist in the application database or browser storage.
16. **What does a JWT not do?** It does not automatically enforce ownership, revoke a
    stolen token, or replace current account-state checks. MoveNet verifies it, then
    loads current user status and role from PostgreSQL.
17. **How do refresh tokens work?** MoveNet uses a random opaque token in an HttpOnly,
    `SameSite=Lax` cookie. PostgreSQL stores only its SHA-256 hash. Each refresh rotates
    the token, and replay of an old token revokes its family.
18. **Why Redis?** It can hold short-lived cached data and shared rate-limit counters.
    It is not the durable marketplace or booking store.
19. **What if Redis goes down?** Safe cache reads can fall back to the source. Rate
    limiting needs an explicit policy and monitoring.
20. **How do you invalidate availability cache?** Mutations must invalidate or
    refresh the keys used by availability searches and affected recommendations.
21. **How do you avoid overbooking?** Use a PostgreSQL transaction with a lock or
    conditional state transition so competing requests cannot both reserve a trip.
22. **Why might a unique booking constraint be insufficient?** Separate availability
    records for one truck could overlap; the schema needs a conflict rule for that.
23. **What is idempotency?** A repeated request with the same key returns its original
    result instead of creating a duplicate booking.
24. **Why use a transaction for booking?** Acceptance and reservation must succeed or
    fail together rather than leave partially updated data.
25. **Why Prisma plus raw SQL?** Prisma handles ordinary relational access; focused
    parameterized SQL can express advanced PostGIS operations.
26. **What if Google Maps is unavailable?** Handle failures at the adapter boundary
    and do not present stale or simulated estimates as real.
27. **How do you distinguish mock routing?** Include an explicit source/mode and label
    the result as simulated in API and UI output.
28. **How does Docker Compose help?** It can provide repeatable local database and
    Redis services without embedding them in application code.
29. **How could MoveNet scale to 100,000 users?** Measure first, then tune queries,
    indexes, pools, caching, API instances, and background work based on actual loads.
30. **What are likely bottlenecks?** Geographic scans, routing calls, booking
    contention, poor indexes, and unbounded list endpoints are risks to measure.
31. **How should list endpoints scale?** Use bounded pagination, stable sorting,
    suitable indexes, and avoid fetching unused fields.
32. **How would you test matching?** Unit-test capacity, cargo, order, time, detours,
    score normalization, and ranking; add database spatial integration coverage.
33. **How would you test concurrent booking?** Send competing requests against
    PostgreSQL and assert at most one reservation succeeds.
34. **How should API errors look?** Return a consistent client-safe shape and log
    internal details without exposing secrets or stack traces.
35. **What would you monitor?** API health/latency, database and pool errors, routing
    quotas, Redis health/cache counts, rate-limit activity, and booking conflicts.

## 19. Resume and LinkedIn

Do not present MoveNet as a completed product or claim performance results before
implementation and measurement.

### Truthful project description while in progress

**MoveNet — Logistics Marketplace (in progress)**
Built a responsive React and TypeScript frontend with protected role-scoped dashboard
summaries, secure shipper/agency authentication, and an Express API backed by local
PostgreSQL/PostGIS and Redis services. Implemented agency, truck, driver, availability,
and load APIs with ownership checks and database constraints, plus PostGIS nearby-load
filtering and clearly marked mock/Google routing adapters. Matching and bookings remain
future stages.

Only use this wording if it accurately describes work personally completed. Replace
planning language with specific shipped features and verified outcomes as they are
implemented.

### LinkedIn project description draft

MoveNet is a full-stack logistics marketplace project in development. It includes a
responsive React and TypeScript interface, secure shipper/agency authentication,
role-scoped dashboard data, and protected Express APIs for agency, fleet, driver,
availability, and load records. PostGIS indexes power nearby-open-load filtering, and
the maps integration isolates Google Maps behind an adapter with explicitly labeled
development mock responses. Route-aware matching, offers, and bookings are the next
product stages; measured outcomes will be added only when they exist.

## 20. Future improvements

Possible future work, after a dependable single-load workflow exists:

- Multiple loads per trip and multi-stop sequencing.
- More detailed truck, cargo, and driver constraints.
- Better time-window scheduling and traffic-aware estimates.
- Feedback on recommendation quality.
- Billing and settlement if the business requires them.
- Secure document upload and verification.
- Agency membership and permissions.
- Background jobs for slow route calculations or notifications.
- Operational metrics and alerting.
- Measured query, cache, and deployment improvements.

These are possibilities, not committed features. Prioritize them based on user needs,
safety, implementation evidence, and measured system behavior.
