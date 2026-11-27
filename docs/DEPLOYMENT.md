# MoveNet Deployment Guide

> Status: configuration prepared; no public deployment has been created or claimed.

## Target architecture

```mermaid
flowchart LR
    Browser --> Vercel["Vercel: React / Vite SPA"]
    Vercel -->|HTTPS REST API| Render["Render: Express API"]
    Render --> Postgres["Managed PostgreSQL + PostGIS"]
    Render --> Redis["Managed Redis"]
    Render --> Maps["Google Maps Platform"]
```

The browser uses `VITE_API_BASE_URL` to call the API. `FRONTEND_ORIGIN` on the API
must be the exact deployed Vercel origin, with no path or trailing route. PostgreSQL
remains authoritative for accounts, marketplace data, and bookings. Redis is used only
for cached derived values and rate-limit counters.

## 1. Provision managed dependencies

Before creating the web services, provision:

1. A managed PostgreSQL instance that explicitly supports the PostGIS extension.
2. A managed Redis instance with TLS connection details if the provider requires it.
3. A restricted Google Maps server-side key with the Geocoding and Routes services
   enabled. Restrict it to the backend provider where possible; never expose it to Vite.

Record only the connection URLs in the provider dashboards. Do not commit or paste
production secrets into this repository.

## 2. Deploy the API to Render

The repository includes [render.yaml](../render.yaml). Create a Render Blueprint from
the GitHub repository and supply values for the environment variables marked `sync:
false`:

- `DATABASE_URL`: managed PostgreSQL connection string.
- `REDIS_URL`: managed Redis connection string.
- `FRONTEND_ORIGIN`: exact deployed Vercel origin.
- `GOOGLE_MAPS_API_KEY`: restricted server-side Maps key.

`preDeployCommand` runs `npm run prisma:deploy` before the release. Render documents
that pre-deploy commands are available for paid web services, private services, and
background workers; keep the configured `starter` plan or run the migration through a
controlled release operation before changing plans.

After the first successful API deployment:

```bash
# Run from a controlled operator environment, never from the public API.
cd backend
npm run admin:promote -- administrator@example.com
```

The account must be registered first. The command creates an audit-log entry and the
administrator must sign in again to get an access token with the updated role.

Verify:

```bash
curl -f https://YOUR-API-HOST/api/v1/health
curl -f https://YOUR-API-HOST/api/v1/health/dependencies
```

## 3. Deploy the frontend to Vercel

In Vercel, import the same GitHub repository and set the project Root Directory to
`frontend`. The included [frontend/vercel.json](../frontend/vercel.json) defines the
Vite output directory and SPA fallback for direct visits to routes such as
`/dashboard/shipper`.

Set this production environment variable in Vercel:

```text
VITE_API_BASE_URL=https://YOUR-API-HOST/api/v1
```

Deploy after the API URL is known, then update `FRONTEND_ORIGIN` on Render to the exact
Vercel production origin. Redeploy the API after changing that value so credentialed
CORS requests are accepted only from the frontend.

## 4. Release verification checklist

- `GET /api/v1/health` returns 200.
- `GET /api/v1/health/dependencies` confirms PostgreSQL/PostGIS and Redis.
- Direct visits to `/login` and `/dashboard/shipper` load the Vercel SPA.
- Register a shipper and agency account, then verify login/logout and refresh-session
  restoration over HTTPS.
- Confirm mock routing is disabled in production (`MAPS_PROVIDER=google`) and Maps
  responses do not claim mock data.
- Run a controlled load → match → offer → booking test with non-production records.
- Verify the admin overview only works for an administrator account.
- Inspect Render logs for request IDs and absence of tokens, cookies, passwords, or
  Maps keys.

## Known deployment blocker

The frontend production dependency audit is clean. The backend production audit reports
three high-severity advisories in Prisma's tooling dependency tree. Its automatic fix
would make a breaking Prisma downgrade, so it was not applied automatically. Resolve
or explicitly risk-accept that dependency finding before a public launch.

## Sources

- [Render Blueprint YAML reference](https://render.com/docs/blueprint-spec)
- [Render deployment commands](https://render.com/docs/deploys)
- [Vercel configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Vercel Vite SPA rewrite guidance](https://vercel.com/i/react-typescript-vite)
