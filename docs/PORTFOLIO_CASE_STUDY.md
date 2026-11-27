# MoveNet — Portfolio Case Study

> Smarter Routes. Better Loads. Fewer Empty Miles.

## Project summary

MoveNet is a full-stack logistics marketplace designed around a practical freight
problem: trucks often complete a delivery and return with unused capacity, while
shippers still discover available transport through calls, spreadsheets, and personal
networks. The application gives shippers a way to post loads and transport agencies a
way to publish available routes, then produces explainable return-trip recommendations
instead of opaque suggestions.

The delivered local build uses a React and TypeScript SPA with an Express modular
monolith. PostgreSQL is the source of truth for users, fleet data, loads, offers, and
bookings; PostGIS narrows geographically compatible candidates; Redis caches derived
route/geocode and match-list reads and protects API routes with rate limits. The
matching engine first applies mandatory capacity, cargo, time-window, and detour rules,
then ranks eligible candidates using configurable route, profitability, time, and
capacity-utilization components. Each match stores an explanation of the decision.

The booking workflow is intentionally designed as a correctness boundary: accepting an
offer uses a serializable database transaction, conditional state transitions, durable
idempotency keys, and append-only shipment events. The platform also includes role and
resource authorization, rotating refresh sessions, notifications, administration,
audit logging, and a polished responsive interface. It has been verified locally with
48 automated tests; it is deployment-prepared, not yet publicly launched.

## Problem and product value

| Stakeholder | Problem | MoveNet value |
|---|---|---|
| Shipper | Finding compatible transport can be fragmented and slow. | Structured loads, offers, booking history, and clear route context. |
| Transport agency | Empty return journeys waste fleet capacity. | Published availability and explainable compatible-load discovery. |
| Platform operator | Marketplace safety needs oversight. | Verification, moderation, reporting, notifications, and audit history. |

## Architecture

```mermaid
flowchart LR
    UI["React + TypeScript SPA"] --> API["Express modular monolith"]
    API --> Auth["JWT + rotating refresh sessions"]
    API --> Services["Feature services"]
    Services --> Prisma["Prisma relational access"]
    Services --> PostGIS["PostgreSQL + PostGIS"]
    Services --> Redis["Cache + rate limits"]
    Services --> Maps["Google Maps adapter / labelled mock adapter"]

    subgraph Services
      direction TB
      Marketplace["Loads, availability, matching"]
      Commercial["Offers, bookings, shipment events"]
      Operations["Notifications, admin, audit logs"]
    end
```

### System-design choices that stand out

- **Modular monolith with hexagonal boundaries:** HTTP, Prisma/PostgreSQL, Redis, and
  Maps details sit at the edges, while business services coordinate rules. This keeps
  booking transactions simple today and makes later extraction possible without paying
  early microservice complexity.
- **PostGIS before expensive route calls:** spatial filtering cuts the candidate set
  before matching invokes the route adapter. The design separates proximity from real
  road routing and explicitly labels development mock results.
- **Booking correctness over cache speed:** Redis never decides a booking outcome.
  PostgreSQL serializable transactions, unique constraints, conditional updates, and
  idempotency keys defend against duplicate and concurrent acceptance.
- **Versioned cache invalidation:** matching-related writes advance a Redis version key,
  making old list entries unreachable without unsafe broad key scans.
- **Production-minded operational boundaries:** request IDs, safe logs, strict CORS,
  payload limits, dependency health checks, audit logs, and a controlled admin
  bootstrap workflow are part of the implementation rather than afterthoughts.

## Verified technology stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite, Tailwind CSS, React Router, Lucide React |
| Backend | Node.js, Express, TypeScript, Zod |
| Data | PostgreSQL, PostGIS, Prisma, parameterized PostgreSQL queries |
| Performance and safety | Redis, cache-aside reads, versioned invalidation, atomic rate limits |
| Local infrastructure | Docker Compose |
| Testing | Vitest, Supertest, isolated PostgreSQL/PostGIS test database |
| Deployment target | Vercel frontend, Render API, managed PostgreSQL/PostGIS, managed Redis |

## Local verification evidence

- Backend type check and production build passed.
- Frontend type check and production build passed.
- 48 backend automated tests across 15 files passed locally.
- Test coverage includes authentication, resource authorization, marketplace CRUD,
  PostGIS filtering, matching rules, booking concurrency/idempotency, Redis behavior,
  notifications, administration, and malformed/oversized request boundaries.
- A development-only health baseline recorded 1.45 ms median and 1.85 ms p95 across
  30 sequential local health checks. This is not a production throughput claim.

## Resume bullets

- Built MoveNet, a full-stack logistics marketplace that matches shipper loads with
  compatible return-trip truck availability using React, Express, PostgreSQL/PostGIS,
  Prisma, and Redis.
- Designed a modular-monolith backend with adapter boundaries for persistence, caching,
  and route providers; implemented explainable rule-based matching with spatial
  filtering, capacity, cargo, time-window, detour, and profitability checks.
- Implemented transaction-safe offer acceptance using serializable PostgreSQL
  transactions, idempotency keys, conditional state transitions, and append-only
  shipment events to prevent conflicting bookings.
- Added production-oriented reliability controls: Argon2id and JWT/refresh sessions,
  role/resource authorization, Redis rate limits, cache invalidation, audit logs,
  request IDs, and 48 verified backend tests.

## Honest project status

MoveNet is deployment-prepared but not yet publicly launched. No logistics customers,
revenue, real-world empty-mile reduction, live Maps results, or production performance
improvements are claimed. Google Maps is represented through an adapter; local mock
route results are visibly marked and must never be presented as real journey data.

## Useful links

- [Deployment guide](DEPLOYMENT.md)
- [API reference](API_REFERENCE.md)
- [Living technical explanation](../EXPLANATION.md)
- [Development roadmap](../PLANNING.md)
