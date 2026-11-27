# MoveNet API Reference

Base URL: `https://YOUR-API-HOST/api/v1`

All non-public routes use `Authorization: Bearer <access-token>`. Booking acceptance
also requires an `Idempotency-Key` header of 8–128 characters.

## Platform and authentication

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/health` | Public | API liveness response |
| GET | `/health/dependencies` | Public | PostgreSQL/PostGIS and Redis connectivity |
| GET | `/health/cache` | Public | Process-local cache counters |
| POST | `/auth/register` | Public | Register a shipper or agency account |
| POST | `/auth/login` | Public | Sign in and set refresh cookie |
| POST | `/auth/refresh` | Refresh cookie | Rotate refresh session and issue access token |
| POST | `/auth/logout` | Refresh cookie | Revoke current refresh session |
| GET | `/auth/me` | Authenticated | Current active account |

## Marketplace resources

| Resource | Supported routes | Access |
|---|---|---|
| Agency profile | `POST /agencies`, `GET/PATCH /agencies/me` | Agency |
| Trucks | `POST/GET /trucks`, `GET/PATCH /trucks/:truckId` | Owning agency |
| Drivers | `POST/GET /drivers`, `GET/PATCH /drivers/:driverId` | Owning agency |
| Availability | `POST/GET /availability`, `GET/PATCH /availability/:availabilityId` | Owning agency |
| Loads | `POST/GET /loads`, `GET/PATCH /loads/:loadId` | Owning shipper |

All paginated lists accept `page` and `pageSize`; status filters are available where
relevant. Client-supplied ownership IDs are never accepted—the authenticated account
defines the resource boundary.

## Geospatial and matching

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/geospatial/geocode` | Authenticated | Geocode through selected Maps adapter |
| POST | `/geospatial/route-estimate` | Authenticated | Route estimate through selected Maps adapter |
| GET | `/geospatial/loads-nearby` | Agency | PostGIS nearby-open-load query |
| POST | `/matching/availability/:availabilityId/refresh` | Owning agency | Recalculate active matches |
| GET | `/matching/availability/:availabilityId` | Owning agency | Availability match list |
| GET | `/matching/load/:loadId` | Owning shipper | Load match list |

When `MAPS_PROVIDER=mock`, matching output contains `isMockRoute: true` and is only
deterministic development data.

## Offers and bookings

| Method | Path | Access | Purpose |
|---|---|---|---|
| POST | `/offers` | Agency | Create one offer for an active match |
| GET | `/offers/sent` | Agency | Paginated sent offers |
| GET | `/offers/received` | Shipper | Paginated received offers |
| PATCH | `/offers/:offerId/agency` | Owning agency | Withdraw a pending offer |
| PATCH | `/offers/:offerId/shipper` | Owning shipper | Reject a pending offer |
| POST | `/bookings/offers/:offerId/accept` | Owning shipper | Accept a pending offer safely |
| GET | `/bookings` | Agency or shipper | Paginated own bookings |
| GET | `/bookings/:bookingId` | Booking participant | Booking detail and events |
| PATCH | `/bookings/:bookingId` | Booking participant | Permitted status transition |

Booking status changes are restricted: agencies can start confirmed bookings and mark
in-transit bookings delivered; a participant may cancel only a confirmed booking before
the availability begins.

## Notifications and administration

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/notifications` | Authenticated | Current user's notification list |
| PATCH | `/notifications/:notificationId/read` | Notification owner | Mark one notification read |
| PATCH | `/notifications/read-all` | Authenticated | Mark all own notifications read |
| GET | `/admin/overview` | Admin | Platform counts and booking-status totals |
| GET | `/admin/users` | Admin | User oversight |
| PATCH | `/admin/users/:userId/status` | Admin | Activate or suspend another account |
| GET | `/admin/agencies` | Admin | Agency verification queue |
| PATCH | `/admin/agencies/:agencyId/verification` | Admin | Verify or reject an agency |
| GET | `/admin/loads`, `/admin/trucks`, `/admin/bookings` | Admin | Platform oversight lists |
| GET | `/admin/audit-logs` | Admin | Append-only administrative history |

## Error response shape

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid."
  }
}
```

Responses include an `X-Request-Id` header. Use it to find the corresponding safe
request-metadata log entry; application logs intentionally exclude tokens, cookies,
request bodies, and query values.
