# MoveNet — Living Technical Explanation

> **Implementation status:** Stages 1 through 10 are complete locally and verified
> through builds and tests, with a documented backend dependency-audit follow-up before
> deployment.
> The project now includes core marketplace workflows, PostGIS-supported matching,
> offers, transaction-safe bookings, Redis cache/rate-limit infrastructure, user
> notifications, and administration. This document separates verified implementation
> from future design so it is described truthfully in interviews and portfolios.

For the detailed delivery order and architecture roadmap, see
[PLANNING.md](PLANNING.md).

## 1. Project introduction

MoveNet is a full-stack logistics marketplace in development. It aims to help a
shipper find suitable transport capacity and help a transport provider find a useful
load for a planned return journey.

The project begins with a reliable web and infrastructure foundation, then grows into
secure accounts, marketplace data, geographic filtering, explainable matching, and
safe booking flows.

## 2. Real-world problem

A truck may complete a delivery but travel home with unused capacity. That empty
return trip still consumes fuel, driver time, and vehicle availability. At the same
time, a shipper may be trying to find a carrier along a compatible route through
phone calls, spreadsheets, or personal contacts.

MoveNet explores a structured alternative: record the shipment need and a truck's
planned availability, then explain when they may fit each other. It does not claim to
have already reduced empty miles or optimized logistics at scale.

## 3. Proposed solution

MoveNet is designed for three roles:

- **Shippers** post and manage transportation needs.
- **Transport agencies** manage trucks, drivers, and planned availability.
- **Administrators** oversee accounts, verification, and platform operations.

The intended workflow is:

1. A shipper records cargo, pickup, delivery, timing, and capacity needs.
2. A transport provider publishes a truck's planned route and availability.
3. The matching engine excludes invalid candidates first.
4. It ranks remaining candidates with a transparent, configurable score.
5. Providers can make offers, and accepted offers later become safe, auditable
   bookings.

## 4. Technology stack

| Area | Technology | Current use |
|---|---|---|
| Frontend | React, TypeScript, Vite | Implemented foundation and public routes |
| Styling | Tailwind CSS | Implemented tokens, responsive layout, and reusable UI styling |
| Navigation | React Router | Implemented public routes, protected dashboards, and role-aware redirects |
| Icons | Lucide React | Implemented accessible interface icons |
| Backend | Node.js, Express, TypeScript | Health, authentication, agency, truck, driver, availability, load, and geospatial API modules |
| Validation | Zod | Request validation for all implemented APIs |
| Database | PostgreSQL + PostGIS | Migrated identity and core marketplace schema with PostGIS generated geography columns and indexes |
| Cache | Redis | Cache-aside storage for derived geocoding, routing, and match lists; rate-limit state, never booking authority |
| Data access | Prisma + parameterized SQL | Prisma 7 for relational resources; parameterized SQL for PostGIS proximity filtering |
| Routing data | Google Maps adapter plus mock adapter | Implemented; mock responses are explicitly labeled |
| Testing | Vitest and Supertest | 48 local unit/integration tests against a separate PostGIS test database |
| Infrastructure | Docker Compose | Implemented for local PostgreSQL/PostGIS and Redis |

### Why this stack

React and TypeScript provide a typed, component-based frontend. Express keeps the
backend lightweight while allowing modular feature boundaries. PostgreSQL is a good
fit for durable marketplace relationships and transactions. PostGIS brings spatial
types and indexed geographic queries close to the data. Redis is intended for
short-lived derived data and shared rate-limit state, not critical booking truth.

## 5. System architecture

```mermaid
flowchart TD
    Browser[React + TypeScript frontend]
    Router[Client-side routing]
    API[Express REST API]
    Middleware[Validation, auth, authorization, errors]
    Services[Feature services]
    DB[(PostgreSQL + PostGIS)]
    Redis[(Redis)]
    Maps[Google Maps adapter]
    Mock[Development mock routing adapter]

    Browser --> Router
    Router --> API
    API --> Middleware
    Middleware --> Services
    Services --> DB
    Services <--> Redis
    Services --> Maps
    Services --> Mock
```

### Current request path

The frontend currently has browser routes for the landing page; workflow, shipper,
agency, and about pages; real login and registration; and protected role-specific
dashboard shells. Registration and login call the Express API. The frontend keeps the
access token in memory only and uses the browser's HttpOnly cookie for refresh-session
restoration. Shipper and agency dashboard pages now read only the marketplace records
authorized for the active account; administrator records remain deferred to Stage 9.

The About-page contact form is a local interaction preview only: it shows an honest
notice that no message was sent or stored. Public workflow and solution copy describes
planned capabilities and does not claim active matching, booking, or optimization.

The existing backend exposes health endpoints plus `auth`, `agencies`, `trucks`,
`drivers`, `availability`, `loads`, and `geospatial` modules.
Authentication routes validate request input, hash passwords, issue and verify
short-lived access tokens, manage refresh sessions, and return safe client errors. The
agency module lets an authenticated agency create, read, and update only its own
profile. The truck module lets that agency register, list, retrieve, and edit only its
own fleet. The dependency health endpoint checks that the API can reach
PostgreSQL/PostGIS and Redis.

### Planned request path

For future marketplace requests, Express routes will call controllers, controllers
will call services, and services will use repositories or focused data-access modules.
Zod will validate untrusted input before business logic runs. Authentication and
resource authorization will be middleware and service concerns, not frontend-only
checks.

## 6. Database architecture

### Current identity, agency, and fleet foundation

Stage 3 contains deliberately narrow, migrated Prisma `User` and `RefreshSession`
models. `User` stores a UUID, full name, normalized email protected by a unique
constraint, password-hash field, role, status, and audit timestamps. `RefreshSession`
belongs to a user and stores only a SHA-256 hash of a random opaque refresh token,
its family identifier, expiry, revocation timestamp, and audit timestamps. The raw
refresh token never appears in PostgreSQL.

Stage 4 Batch 1 adds the migrated `Agency` model. It has a UUID, a required business
name and contact phone, an optional description, an independent verification status,
and audit timestamps. Its `ownerUserId` is unique and references `User`, enforcing one
profile per agency account. The foreign key uses `ON DELETE RESTRICT`, so an owner
cannot be deleted silently while an agency profile still exists. Agency verification
is intentionally separate from `User.status`: a verified business could later have a
suspended account, and an active account can still be awaiting verification.

Stage 4 Batch 2 adds the migrated `Truck` model. A truck belongs to exactly one
agency through a restrictive foreign key and records a normalized unique registration
number, a body type, an integer payload capacity in kilograms, an operational status,
and audit timestamps. The database rejects non-positive capacities with a `CHECK`
constraint. Trucks can be marked `RETIRED` instead of being hard-deleted, which gives
future availability, offer, and booking records a stable lifecycle boundary.

Stage 4 Batch 3 adds the migrated `Driver` model. A driver belongs to exactly one
agency through a restrictive foreign key and records a name, phone number, normalized
globally unique licence number, licence-expiry date, active/inactive status, and audit
timestamps. The API enforces that an expiry date is a real, non-expired UTC calendar
date. A dynamic `CURRENT_DATE` database check is intentionally not used because
PostgreSQL check expressions must be immutable; any future driver assignment must
therefore re-check licence validity at write time.

Stage 4 Batch 4 adds a migrated `TruckAvailability` model with human-readable origin
and destination labels, optional coordinates, timezone-aware start/end times, optional
driver assignment, and published/cancelled status. PostgreSQL validates the time window and uses exclusion constraints so a truck
or assigned driver cannot have overlapping published availability—even when requests
arrive concurrently. Adjacent windows are permitted.

Stage 4 Batch 5 adds a shipper-owned `Load` model with cargo detail, integer required
capacity, pickup/delivery labels, optional coordinate pairs, time windows, lifecycle
status, and restrictive user ownership. Loads use status-based cancellation rather than
hard deletion. Stage 5 adds generated PostGIS geography points and GIST indexes for
load and availability locations, so coordinate writes automatically feed proximity
queries without application-maintained duplicate columns.

Future stages will extend this foundation with normalized relationships:

| Entity | Purpose |
|---|---|
| User | Account identity, role, password hash, and status |
| Agency | Transport-provider organization |
| Truck | Implemented agency-owned vehicle with unique registration, body type, integer payload capacity, and operational status |
| Driver | Implemented agency-owned driver with a globally unique licence number and active/inactive status |
| TruckAvailability | Implemented agency-published route/time window with optional coordinates |
| Load | Implemented shipper shipment request with optional coordinates |
| Match | A derived candidate recommendation, not a booking |
| Offer | A provider's commercial proposal |
| Booking | Confirmed agreement and lifecycle status |
| ShipmentEvent | Immutable booking/shipment history |
| Notification | User-facing platform event |

```mermaid
erDiagram
    USER ||--o| AGENCY : owns
    USER ||--o{ REFRESH_SESSION : owns
    AGENCY ||--o{ TRUCK : operates
    AGENCY ||--o{ DRIVER : employs
    TRUCK ||--o{ TRUCK_AVAILABILITY : publishes
    USER ||--o{ LOAD : posts
    LOAD ||--o{ MATCH : considered_for
    TRUCK_AVAILABILITY ||--o{ MATCH : considered_for
    MATCH ||--o{ OFFER : receives
    OFFER ||--o| BOOKING : may_create
    BOOKING ||--o{ SHIPMENT_EVENT : records
    USER ||--o{ NOTIFICATION : receives
```

Implemented rules include the unique agency-owner constraint, restrictive owner,
truck, driver, and load foreign keys, a verification-status index, positive
truck-capacity check, unique truck registration, unique driver licence number,
availability overlap exclusion constraints, and GIST indexes for spatial points.
Fixed-precision money and booking transactions remain planned.

## 7. API architecture

The Express API is organized toward a modular monolith. Intended feature modules are
`auth`, `users`, `agencies`, `trucks`, `drivers`, `loads`, `availability`,
`matching`, `offers`, `bookings`, `notifications`, and `admin`.

Current endpoints:

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/api/v1/health` | Confirms that the Express application responds |
| `GET` | `/api/v1/health/dependencies` | Confirms PostgreSQL/PostGIS and Redis connectivity |
| `POST` | `/api/v1/auth/register` | Create a shipper or agency account and session |
| `POST` | `/api/v1/auth/login` | Authenticate with generic invalid-credentials feedback |
| `POST` | `/api/v1/auth/refresh` | Rotate a valid refresh session and issue a new access token |
| `POST` | `/api/v1/auth/logout` | Revoke the current session and clear its refresh cookie |
| `GET` | `/api/v1/auth/me` | Return the current active user for a bearer access token |
| `POST` | `/api/v1/agencies` | Create the authenticated agency account's profile |
| `GET` | `/api/v1/agencies/me` | Return the authenticated agency account's profile |
| `PATCH` | `/api/v1/agencies/me` | Update permitted fields on the authenticated agency account's profile |
| `POST` | `/api/v1/trucks` | Register a truck for the authenticated agency profile |
| `GET` | `/api/v1/trucks` | Return a bounded, paginated list of the authenticated agency's trucks |
| `GET` | `/api/v1/trucks/:truckId` | Return one truck only when owned by the authenticated agency |
| `PATCH` | `/api/v1/trucks/:truckId` | Update permitted truck fields or retire the truck |
| `POST` | `/api/v1/drivers` | Create a driver for the authenticated agency profile |
| `GET` | `/api/v1/drivers` | Return a bounded, paginated list of the authenticated agency's drivers |
| `GET` | `/api/v1/drivers/:driverId` | Return one driver only when owned by the authenticated agency |
| `PATCH` | `/api/v1/drivers/:driverId` | Update permitted driver fields or deactivate the driver |
| `POST` | `/api/v1/availability` | Publish a planned availability for an active agency truck |
| `GET` | `/api/v1/availability` | Return the current agency's bounded, paginated availability list |
| `GET` | `/api/v1/availability/:availabilityId` | Return an availability only when owned by the current agency |
| `PATCH` | `/api/v1/availability/:availabilityId` | Update permitted fields or cancel an availability |
| `POST` | `/api/v1/loads` | Create a load for the current shipper |
| `GET` | `/api/v1/loads` | Return the current shipper's bounded, paginated load list |
| `GET` | `/api/v1/loads/:loadId` | Return a load only when owned by the current shipper |
| `PATCH` | `/api/v1/loads/:loadId` | Update permitted fields or cancel a load |
| `POST` | `/api/v1/geospatial/geocode` | Geocode through the configured maps adapter |
| `POST` | `/api/v1/geospatial/route-estimate` | Estimate a route through the configured maps adapter |
| `GET` | `/api/v1/geospatial/loads-nearby` | Agency-only nearby-open-load PostGIS filter |

All agency, truck, and driver endpoints require a current agency role. The server derives the
owner and agency boundary from the bearer token, rejects client-controlled IDs, and
returns `TRUCK_NOT_FOUND` for a truck outside the caller's fleet. The fleet list uses
bounded page-number pagination. Driver licences are normalized, must be non-expired,
and retain an inactive lifecycle state rather than being hard-deleted. Future errors will use a consistent, client-safe shape
and must not expose secrets or stack traces.

## 8. Authentication and security

### Implemented boundary

Stage 3 implements real registration, login, session restoration, role-aware frontend
routes, and logout. Its important security choices are:

- Passwords are hashed using Argon2id before persistence. Passwords and raw refresh
  tokens are not logged or returned in JSON responses.
- Zod validates and normalizes registration/login requests. Public registration can
  create only shipper or agency users; it cannot create an administrator.
- JWT access tokens are signed with HS256 and validated for issuer, audience,
  algorithm, expiry, and subject. They contain stable identity only.
- Authentication middleware loads the current user from PostgreSQL after JWT
  verification. A suspended account or changed database role therefore cannot keep
  using stale authorization data merely because an older access token has not expired.
- Access tokens remain only in React memory. The opaque refresh token is HttpOnly,
  `SameSite=Lax`, path-scoped to `/api/v1/auth`, and `Secure` in production.
- Refresh sessions rotate on use. The database stores only a SHA-256 token hash; reuse
  of an old refresh token revokes its entire token family.
- Registration creates the user and its initial refresh session in one database
  transaction, so a session-persistence failure cannot leave a half-created account.
- Credentialed CORS accepts only the configured `FRONTEND_ORIGIN`. It does not allow
  a wildcard origin. Local command-line requests without an `Origin` header remain
  supported.
- Agency profile routes require both authentication and the current `AGENCY` database
  role. Their strict Zod schemas reject client-supplied ownership and verification
  fields, and the database unique constraint remains the last guard against concurrent
  duplicate profile creation.
- Truck routes require the same current agency role and a real agency profile. They
  scope every read and update by both truck ID and agency ID, normalize registration
  numbers before writing, use a database constraint as the final positive-capacity
  guard, and safely map only the known registration constraint to a `409` response.
- Driver routes use the same current agency and agency-profile boundary. They scope
  every lookup and update by driver ID and agency ID, reject client-controlled agency
  fields, normalize licence numbers, validate real non-expired calendar dates, and map
  only the known licence uniqueness constraint to a safe `409` response.
- Availability routes require an agency profile, scope each record to it, and rely on
  PostgreSQL exclusion constraints as the final protection against overlapping
  published truck or driver windows.
- Load routes require a current shipper role, scope every record to that user, and
  validate capacity, coordinates, and ordered time windows before writes.
- The initial session-restore call is deduplicated in the frontend so React Strict
  Mode does not accidentally send two refresh requests and trigger replay protection.
  Browser tabs use the Web Locks API to serialize rotation; a fallback stores only an
  expiring coordination lease, never a token or user record.

### Security boundaries still planned

Agency, truck, driver, availability, and load ownership are implemented. Offers and
bookings do not exist yet, so their resource-level authorization remains future work.
Rate limiting is deliberately scheduled for Stage 8, and a production
CSRF policy must be reviewed if the product later needs cross-site cookies
(`SameSite=None`) or different browser clients.

## 9. Geospatial architecture

PostGIS is used for geographic candidate filtering. Generated `geography(Point, 4326)`
columns and GIST indexes on load and availability coordinates support a parameterized
`ST_DWithin` nearby-open-load query ordered by proximity. A spatial filter is not the
same as a road route calculation.

Google Maps is isolated behind a backend adapter for geocoding and route estimates.
The default development adapter supplies deterministic mock values, and each response
states `provider: "mock"` and `isMock: true`; those values must never be presented as
real-world travel results. Derived adapter responses use a Redis cache with a configured
TTL and fall back to the provider if Redis is unavailable.

## 10. Matching algorithm

The first matching engine is intentionally deterministic and rule-based.

1. Filter by relevant time windows.
2. Reject insufficient capacity or incompatible cargo.
3. Check pickup and delivery order against the planned route.
4. Reject excessive proximity or detour candidates.
5. Estimate travel-time and distance cost when routing data is available.
6. Score eligible candidates and return an explanation.

An illustrative, configurable score is:

```text
Score =
    0.35 × RouteCompatibility
  + 0.25 × Profitability
  + 0.20 × TimeCompatibility
  + 0.20 × CapacityUtilization
```

The weights are starting assumptions, not a mathematically proven optimum. Filtering
first keeps the first scoring pass approximately `O(n)` over already relevant
candidates, while PostGIS indexes reduce the initial search space.

## 11. Redis caching

Redis caches derived geocoding, route-estimate, and match-list responses with bounded
TTLs. The applied pattern is cache-aside:

1. Check Redis for an eligible, short-lived value.
2. On a miss, load from PostgreSQL or a routing provider.
3. Store the derived response with a bounded TTL.
4. Invalidate or refresh relevant keys when underlying data changes.

Relevant mutations increment a versioned cache scope, making stale match-list keys
unreachable without unsafe broad deletes; old keys expire naturally. The cache health
endpoint exposes process-local hit, miss, write, invalidation, and error counters.

Authentication and protected API routes use atomic Redis fixed-window counters. The
limiter deliberately fails open and logs an infrastructure error when Redis is down so
it does not turn a healthy marketplace API into an outage. PostgreSQL remains the
source of truth; Redis never decides whether a booking exists.

## 12. Booking consistency

Booking acceptance uses a serializable PostgreSQL transaction, conditional state
transitions, database constraints, and a durable shipper-scoped idempotency key.
Accepting an offer reserves the load and availability, rejects competing pending
offers, creates the booking, and records a `BOOKING_CONFIRMED` event together.
Shipment events preserve history instead of overwriting it.

## 13. Notifications and administration

Notifications are durable PostgreSQL records scoped to a single user. The API lets a
user list their records, filter unread records, mark one as read, or mark all as read.
Offer creation and booking state changes attempt to create relevant notifications after
their authoritative write completes. Notification failure is logged but cannot roll a
completed booking back after commit; a transactional outbox is a realistic later upgrade.

Administrators have a separate protected module for user lists, agency verification,
fleet/load/booking oversight, platform counts, and audit-log retrieval. Public signup
cannot create an administrator. An operator runs `npm run admin:promote -- email` only
after the target user exists; the promotion itself is audited. Account moderation and
verification status changes also create audit-log records and notify the affected owner.

## 14. Testing, security, and reliability

The backend applies strict Zod validation, role/resource checks, parameterized PostGIS
queries, safe 1 MB JSON parsing, and client-safe malformed-body responses. A request ID
is returned on every response and structured logs record only method, path, status, and
duration—never bodies, cookies, tokens, or query values.

The locally verified suite contains 48 tests across 15 files, including database-backed
integration tests for authentication, ownership, geospatial filtering, matching,
booking concurrency/idempotency, cache/rate limiting, notifications, admin access, and
error boundaries. It is not a substitute for load testing, penetration testing, or a
third-party security assessment.

On 27 November 2026, `npm audit --omit=dev` reported no frontend production
vulnerabilities. The backend audit reported three high-severity advisories through
Prisma's tooling dependency tree (`effect <= 3.22.0`); its suggested command would make
a breaking Prisma downgrade. That command was intentionally not run. Resolve or accept
this dependency-tree risk explicitly before deployment.

## 15. Development stages

| Stage | Status | Evidence |
|---|---|---|
| 0 — Architecture and planning | Completed | Architecture and roadmap documented |
| 1 — Project setup | Completed | Health checks, Docker services, and TypeScript checks verified locally |
| 2 — Premium frontend foundation | Completed | Batches 1–5 compile and production-build locally; dashboard previews were verified in the browser and the project owner approved the completed interface |
| 3 — Authentication and authorization | Completed | Migrations, auth endpoints, role middleware, protected routes, 10 integration tests, builds, browser-flow checks, and project-owner confirmation completed |
| 4 — Database and core marketplace | Completed — Batches 1–5 | Agency, truck, driver, availability, and load migrations plus protected APIs are implemented. Shipper and agency dashboards read role-scoped API data. The backend suite has 33 passing integration tests locally. |
| 5 — Geospatial foundation | Completed | PostGIS generated geography columns and GIST indexes, nearby-open-load query, mock/Google adapters, route/geocode cache, and geospatial integration test are verified locally. |
| 6 — Matching engine | Completed | Deterministic filters, scoring, explanation records, and matching tests passed locally |
| 7 — Offers and bookings | Completed | Serializable booking workflow, idempotency, events, and booking tests passed locally |
| 8 — Redis optimization | Completed | Cache/version invalidation, atomic limits, metrics, and focused tests passed locally |
| 9 — Notifications and administration | Completed | Notification/admin integration tests, protected reports, audit logs, and live admin overview passed locally |
| 10 — Testing, security, and reliability | Completed locally | 48 tests across 15 files, safe request boundaries, backend/frontend production builds, and a documented local baseline; backend Prisma tooling advisories require pre-deployment resolution. |
| 11 — Deployment | Prepared — not deployed | Vercel SPA config, Render Blueprint, environment inventory, migration/release runbook, and health-check checklist are documented. |
| 12 — Portfolio and interview preparation | In progress | Portfolio case study and API reference are written from verified implementation; genuine screenshots and a hosted demo URL await deployment. |

## 16. Engineering decisions

| Decision | Choice | Reason and trade-off |
|---|---|---|
| Architecture | Modular monolith | Easier early deployment and transactions than microservices; modules still preserve boundaries. |
| API style | REST | Fits resource-oriented marketplace flows and standard HTTP tooling. |
| Primary database | PostgreSQL | Strong relationships, constraints, and transactions for bookings. |
| Spatial support | PostGIS | Geographic types and indexes outperform application-only broad filtering. |
| Matching | Deterministic rules first | Explainable and testable without training data; weights need later validation. |
| Cache | Redis for derived data | Helps repeated reads and rate limits, but adds invalidation/failure complexity. |
| Routing provider | Google Maps adapter | Isolates vendor details; API cost, quota, and outages remain concerns. |
| Frontend router | React Router | Enables page-level UI without full browser reloads. |
| Access-token storage | React memory only | Reduces persistence exposure if browser storage is read by injected script; a page reload restores through the HttpOnly refresh cookie instead. |
| Refresh sessions | Opaque rotating database-backed tokens | Enables logout and server-side revocation; adds a database read/write at refresh time and requires replay handling. |
| Agency ownership | One agency profile per agency account | A unique owner foreign key prevents duplicate provider profiles; future multi-member agencies need a separate membership model. |
| Agency verification | Independent pending/verified/rejected status | Account suspension and business verification have distinct meanings; administrator-driven verification remains a later feature. |
| Truck capacity | Integer kilograms plus a database check | Payload capacity is a discrete operational quantity, so integer storage avoids floating-point ambiguity; API and database both reject non-positive values. |
| Truck lifecycle | Status-based retirement, not hard deletion | Future availability and booking history should retain a stable truck reference; retirement keeps the vehicle visible for audit while excluding it from later operational workflows. |
| Driver licence expiry | Application validation plus assignment-time re-check | PostgreSQL check constraints require immutable expressions, so a dynamic `CURRENT_DATE` rule is unsuitable. |
| Location storage | Optional decimal coordinates plus generated geography points | Keeps API-friendly latitude/longitude while letting PostGIS maintain indexed geography representations for proximity queries. |
| Maps integration | Adapter with explicit mock provider | Isolates Google Maps calls and costs; deterministic local data is visibly marked mock instead of being mistaken for a real route. |
| Match cache invalidation | Versioned scope keys | Avoids Redis `SCAN` and broad deletes; stale values remain only until TTL expiry. |
| Rate-limit outage policy | Fail open with logging | Preserves marketplace access if Redis fails, accepting temporarily reduced abuse protection. |
| Booking concurrency | Serializable transaction plus conditional updates | Prevents double acceptance for the v1 single-load availability workflow. |
| Notifications | Durable PostgreSQL records with best-effort post-commit delivery | Keeps a notification outage from rolling back a booking; an outbox would provide stronger delivery guarantees later. |
| Initial administrator | Operator-only promotion script | Avoids a public admin registration route; requires controlled deployment access and an audit trail. |

## 17. Problems encountered and solutions

| Problem | Cause | Resolution | Verification |
|---|---|---|---|
| Initial backend start failed because `createApp` was not exported. | The server imported a named export that the app module did not provide. | The app module and server import were aligned. | API health endpoint returned a successful JSON response. |
| Initial PostGIS Docker image did not support Apple Silicon. | The selected image lacked a `linux/arm64/v8` manifest. | Switched to a pinned ARM64-compatible Kartoza PostGIS image. | Docker service became healthy and `PostGIS_full_version()` returned PostGIS 3.7.0. |
| Frontend initially imported `App.js` from TypeScript. | The application component was saved as JavaScript while strict TypeScript expected declarations. | Converted the component to `App.tsx` and aligned the import. | Frontend typecheck passed. |
| Reusable form fields failed strict optional-property typing. | Optional props were passed explicitly as `undefined` under `exactOptionalPropertyTypes`. | Allowed explicit `undefined` for the relevant display-only props. | Frontend `npm run typecheck` passed. |
| An authentication CORS test observed headers for an unexpected browser origin. | A static CORS-origin value did not express an explicit origin-allowlist decision for each incoming request. Browser origin matching still prevented normal credentialed use, but the policy was ambiguous and the test failed. | Replaced it with an exact-origin callback that permits only `FRONTEND_ORIGIN` or requests without `Origin`. | The trusted/untrusted CORS integration test passes. |
| Logout landed on the sign-in page even though the first UI code navigated home. | Clearing authentication on a protected route triggered its redirect before the dashboard's second navigation could win. | Made `/login` the explicit post-logout target, matching the protected-route behavior. | Browser flow signed in, logged out, and confirmed the dashboard redirect. |
| The new agency model was missing from TypeScript after its database migration. | Prisma's generated client still reflected the earlier schema. | Explicitly regenerated the Prisma Client after applying the migration. | Backend typecheck and production build passed. |
| Concurrent agency-profile creation initially returned a generic 500 error. | Prisma 7's PostgreSQL adapter reports the violated unique constraint through nested driver metadata instead of the older `meta.target` shape. | Mapped only the known agency-owner constraint name to the safe duplicate-profile error; unknown unique constraints still surface as unexpected failures. | The concurrent-create integration test returns one `201` and one `409`. |
| JSON capacity coercion could have accepted `true` as one kilogram. | Generic numeric coercion treats some non-number JSON values as numbers. | Used strict numeric validation for JSON bodies and reserved coercion for query-string pagination only. | Truck tests reject boolean and string capacity values. |
| Hard truck deletion would undermine future operational history. | Availability, offers, and bookings will need to retain their truck reference. | Removed the public delete route and use the `RETIRED` truck status instead. | Truck lifecycle tests retire the vehicle through a scoped PATCH request. |
| MoveNet's PostGIS container could not start on host port 5432. | Another local project already owned the port. | Mapped only MoveNet's PostGIS container to host port 5433 and aligned its local connection examples. | PostGIS was healthy on 5433; the other project container was unchanged. |
| A dynamic database check for driver licence expiry was considered. | PostgreSQL check expressions must be immutable, so they cannot safely depend on `CURRENT_DATE`. | Validate expiry at the API boundary and re-check it on future driver assignments. | Driver tests reject expired dates and accept real future dates. |
| The full test suite failed after loads were added. | Earlier test cleanup deleted users without first deleting the new load children protected by foreign keys. | Centralized test cleanup in dependency order rather than weakening the production relationship. | The full suite now passes 33 integration tests. |
| A routing cache failure could have retried a provider call. | A broad catch covered both Redis operations and the provider operation. | Separated cache reads/writes from the provider call so Redis failures fall back once while provider errors remain visible. | Geospatial integration test and backend build pass. |
| Stage 8 test setup rejected the configured test auth threshold. | Environment validation capped `RATE_LIMIT_AUTH_MAX` below the suite's intentional high value. | Expanded the validated range without changing production defaults. | Cache and rate-limit tests now load the environment and pass. |
| Full integration verification could not reach its test database. | Docker Desktop was stopped, so local PostgreSQL/PostGIS was unavailable. | Restarted the existing local containers without resetting data. | The full suite passed 43 tests across 12 files. |
| Stage 9 filter parsing failed strict TypeScript checks. | Optional query parameters were inferred as explicitly `undefined` under `exactOptionalPropertyTypes`. | Updated internal filter types to represent optional parsed values precisely. | Backend typecheck and notification/admin tests passed. |

## 18. Performance benchmarks

Development-only baseline recorded on 27 November 2026: 30 sequential local
`GET /api/v1/health` requests against the Node development server had a median of
**1.45 ms**, p95 of **1.85 ms**, and a 28.25 ms maximum. This excludes network latency,
database work, external providers, and concurrent load; it is not a production or
scalability claim. Matching quality and throughput benchmarks remain future work.

## 19. Interview explanation

### 30-second pitch

> MoveNet is a logistics marketplace in development that aims to reduce empty truck
> return journeys. I implemented secure accounts, marketplace APIs, PostGIS-supported
> explainable matching, offers, and transaction-safe bookings on a React and Express
> foundation backed by PostgreSQL/PostGIS and Redis. Redis speeds derived reads and
> protects routes, but PostgreSQL remains authoritative for booking outcomes.

### 60-second pitch

> MoveNet addresses the gap between a truck's planned return journey and a shipper's
> need for capacity along a compatible route. Its architecture is a modular monolith:
> a React and TypeScript frontend, an Express REST API, PostgreSQL/PostGIS for durable
> and spatial data, and Redis for derived route/geocode caching. The current build
> has responsive public workflow and solution pages, real account registration/login,
> rotating refresh sessions, protected dashboards, secure agency, fleet, driver,
> availability, and load APIs, plus a verified PostGIS proximity query. The first matching version will filter
> hard constraints and then rank eligible options with an explainable score.

### 2-minute technical explanation

> I chose a modular monolith because MoveNet will need transactions around future
> bookings but does not yet benefit from microservice operational complexity. The
> frontend uses React, TypeScript, Tailwind, and React Router. Stage 2 established
> reusable UI components and routes; Stage 3 connects them to secure account flows.
> Passwords use Argon2id, access tokens are short lived, and only a hashed opaque
> refresh session is stored in PostgreSQL. The Express API validates its environment
> and input. Stage 4 now stores one agency profile per agency account and derives
> profile and truck ownership from the authenticated identity instead of trusting
> client IDs. Trucks use normalized registration numbers, integer capacity, and
> status-based retirement. PostgreSQL/PostGIS and Redis run in Docker locally.
>
> The core future workflow starts with the implemented load and truck-availability
> data. PostGIS filters nearby open-load candidates; a routing adapter can evaluate
> route estimates;
> deterministic rules will reject invalid candidates by capacity, cargo, time, and
> route ordering. PostgreSQL transactions and idempotency will later protect booking
> state, while Redis stays non-authoritative.

### 5-minute system-design walkthrough

1. Explain the empty-return problem and the two-sided marketplace.
2. Describe the React frontend, Express API, PostgreSQL/PostGIS, and Redis layout.
3. Distinguish current implementation from planned marketplace features.
4. Explain spatial filtering versus actual routing estimates.
5. Explain filter-first, score-second matching and why it is explainable.
6. Explain why PostgreSQL, not Redis, owns booking correctness.
7. Describe growth through indexes, pagination, routing-call control, and measured
   scaling rather than premature microservices.

## 20. Interview questions

1. **Why PostgreSQL instead of MongoDB?** Marketplace relationships, constraints,
   and transactions are central to future booking workflows.
2. **Why PostGIS?** It adds spatial types, geographic functions, and indexes to
   PostgreSQL.
3. **Can PostGIS calculate driving time?** No; routing-provider data is needed for
   road distance and travel time.
4. **Why a modular monolith?** It preserves feature boundaries with easier early
   deployment and transaction handling.
5. **Why REST?** The product is resource-oriented and does not need GraphQL's query
   flexibility yet.
6. **Why TypeScript if Zod exists?** TypeScript helps at compile time; Zod validates
   untrusted runtime input.
7. **What does the current health endpoint prove?** The API responds; the dependency
   endpoint separately proves current database/cache connectivity.
8. **Why have two health checks?** An API process can run while a dependency is down.
9. **What is currently implemented in the frontend?** Landing, workflow, solution,
   and about pages; real shipper/agency registration and login; protected dashboard
   shells; reusable form, feedback, table, modal, toast, and skeleton components; and
   read-only role-scoped load and agency operational summaries. The marketplace is not
   live yet because matching and bookings remain unimplemented.
10. **Do login and registration create accounts today?** Yes. They call the Express
    auth API, validate input, create only shipper/agency roles, hash passwords, and
    establish a refresh session.
11. **How are passwords stored?** With Argon2id hashes, never plaintext.
12. **What does a JWT not do?** It does not replace expiry, ownership checks, or
    current account-state checks. MoveNet verifies the token then loads current role
    and status from PostgreSQL.
13. **Why check resource ownership after authentication?** A valid identity should
    not access every shipment or truck.
14. **Why Redis?** It currently caches derived geocode and route responses; it will
    later hold rate-limit state and other non-authoritative derived data.
15. **What if Redis fails?** Geocoding and routing fall back to their provider. Rate
    limiting needs its own explicit failure policy in Stage 8.
16. **Why is Redis not booking authority?** It is not the durable transactional source
    needed for correctness.
17. **How does matching begin?** By rejecting capacity, cargo, time, route-order, and
    detour violations before scoring.
18. **Are matching weights optimal?** No; they are configurable starting assumptions.
19. **What is the basic matching complexity?** Approximately `O(n)` over prefiltered
    candidates, while spatial indexes reduce the input set.
20. **How will route deviation be calculated?** Compare the planned route with a
    route including pickup and delivery using routing estimates.
21. **Why separate match, offer, and booking?** They represent a recommendation, a
    commercial proposal, and a confirmed agreement.
22. **How will overbooking be avoided?** PostgreSQL transactions, conditional writes,
    locking/constraints, and idempotent booking requests.
23. **Why might one unique booking constraint be insufficient?** One truck can have
    overlapping availability records that need a separate conflict rule.
24. **What is idempotency?** Repeating the same request safely returns the original
    effect instead of creating duplicates.
25. **Why Docker Compose?** It makes local infrastructure repeatable across machines.
26. **What Apple Silicon issue occurred?** A PostGIS image lacked an ARM64 manifest;
    switching images resolved it.
27. **Why use a routing adapter?** It isolates Google Maps details, failures, quotas,
    and a development mock behind one boundary.
28. **How do you distinguish mock distances?** Mark the source/mode as simulated in
    API and UI output.
29. **How should list APIs scale?** Use bounded pagination, stable ordering, indexes,
    and avoid over-fetching.
30. **How would MoveNet scale further?** Measure bottlenecks first, then tune queries,
    pools, caches, API instances, and background work before splitting services.

## 21. Resume and LinkedIn

### Truthful resume bullets today

- Built a responsive React, TypeScript, Vite, and Tailwind CSS foundation for a
  logistics-marketplace project, including reusable UI components, public workflow
  and solution pages, role-specific protected dashboard shells, and accessible forms.
- Implemented secure shipper/agency registration and login using Zod validation,
  Argon2id password hashing, short-lived JWT access tokens, and rotating HttpOnly
  refresh sessions.
- Created protected Express marketplace APIs for agencies, trucks, drivers,
  availability, and shipper loads, with restrictive ownership boundaries,
  pagination, lifecycle statuses, and PostgreSQL constraints.
- Added a versioned Prisma migration for durable user identity, including roles,
  account status, unique email storage, and audit timestamps.
- Added PostGIS generated geography columns and GIST indexes, a parameterized nearby
  open-load query, and a mock/Google maps adapter that labels development estimates
  explicitly; verified the local backend with 33 integration tests.
- Built a scoped fleet API for agency-owned trucks, including normalized unique
  registration numbers, positive integer payload capacity, paginated listings, and
  status-based retirement backed by database constraints and integration tests.
- Built a scoped driver API for agencies with normalized unique licence numbers,
  non-expired calendar-date validation, pagination, status-based deactivation, and
  integration coverage for ownership and concurrent duplicate submissions.

### LinkedIn project description today

> Building MoveNet, a logistics marketplace project focused on reducing empty truck
> return journeys. The current foundation includes a responsive React and TypeScript
> interface, public workflow and solution pages, secure shipper/agency authentication,
> protected dashboard shells, and tested agency-profile, truck-fleet, and driver APIs backed
> by local PostgreSQL/PostGIS and Redis services. Route-aware matching and booking
> flows are the next implementation milestones.

Never claim user adoption, cost savings, freight volume, optimized routes, or measured
performance until those outcomes exist and can be supported with evidence.

## 22. Future improvements

- Truck availability and load schemas with secure ownership APIs.
- PostGIS proximity filters and a Google Maps routing adapter.
- Single-load rule-based matching with explanations and tests.
- Transactional offers, bookings, idempotency, and shipment events.
- Redis cache-aside logic, invalidation, and rate limiting.
- Notifications, administration, audit logs, broader test coverage, and deployment.
- Only after a dependable single-load flow: multi-load planning, multi-stop routes,
  feedback-driven matching improvements, and operational scaling work.
