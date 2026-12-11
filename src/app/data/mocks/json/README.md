# Mock REST resources

One JSON file per resource — never one big TS object. Each file is the exact
response body the future NestJS API will serve, so the same shapes move from
mock to API without a rewrite.

| File | Endpoint | Response body (domain DTO) |
| --- | --- | --- |
| `campaigns/aviento.json` | `GET /api/v1/campaigns/aviento` | `Campaign` |
| `campaigns/estacion-cafe.json` | `GET /api/v1/campaigns/estacion-cafe` | `Campaign` |
| `coupons.json` | `GET /api/v1/coupons?campaignId=…` | `Coupon[]` |
| `auth/users.json` | mock-only credential lookup behind `POST /api/v1/auth/login` | `MockUserRecord[]` |

### Admin fixtures (`admin/`)

Served by `mock-admin-http.interceptor.ts` while `environment.useMocks` is
true — the exact bodies the NestJS admin endpoints will return
(`doc/api-nestjs-firebase.md`):

| File | Endpoint | Response body |
| --- | --- | --- |
| `admin/dashboard.json` | `GET /admin/dashboard` | `{ totalOpens, totalRedemptions, redeemedToday, redemptionRate }` |
| `admin/days.json` | `GET /admin/campaigns/current/days` | `DayContent[]` — one row per day, the `config.dias` dict key materialised as `day` |
| `admin/coupons.json` | `GET /admin/campaigns/current/coupons` | admin `Coupon[]` (`issuedAt`/`expiresAt`/`usedAt`; never `validFrom`/`validUntil`) |
| `admin/redemptions.json` | `GET /admin/campaigns/current/redemptions` | `{ id, couponId, redeemedBy, at }[]` |
| `admin/tenants.json` | `GET /super/tenants` | `Tenant[]` |
| `admin/super-admins.json` | `GET /super/admins` | `AdminUser[]` (directory rows, `active` flag) |

`GET /admin/campaigns/current` is served from `campaigns/aviento.json` as
`{ id, slug, status, ...config }` (identity at top level + the flattened
config), because the engine's form reads `record[groupKey][fieldKey]` and PUTs
that same flat shape back.

Mock contract:

- **Lists** answer `{ items, total, hasMore }`; `POST` answers `201`, `DELETE`
  answers `204`, everything else `200`.
- **Errors** are HTTP `200` with `{ error: { status, message, path, code,
  errors? } }` — the shape `apiErrorInterceptor` turns into `ApiError`. The one
  exception: an unauthenticated `/admin/**` or `/super/**` call fails as a
  **plain HTTP 401 with no envelope**, so the app-initializer's bootstrap
  fetches cannot redirect anonymous visitors to `/login` (see `S5` of
  `odd/tasks/admin-mock-http.md`).
- **State is in memory**: seeded from these files on first use, deep clones are
  served, and it resets on reload. Mutations never touch the JSON files.
- **`GET …/redemptions.csv`** returns a CSV *string* (header
  `id,couponId,redeemedBy,at`). The real API must JSON-encode that string:
  the engine requests `responseType: 'json'`, so a raw `text/csv` body fails
  `JSON.parse` — the downloaded file stays `text/csv`.

Rules:

- **Campaigns are split per slug**: `GET /campaigns/:slug` reads
  `campaigns/<slug>.json`; adding a campaign means adding one file.
- Field names match `src/app/domain/campaign.types.ts` (`CampaignConfig`,
  `Campaign`) and `src/app/domain/contracts.ts` (`Coupon`) — the DTOs the
  NestJS API will serve.
- The TS mocks import these files statically (`resolveJsonModule`) so tests
  and dev builds need no server; `auth/users.json` is never exposed by the
  real API (the real login endpoint never returns passwords).
- `coupons.json` holds coupons already persisted for the `estacion-cafe`
  demo campaign; `aviento` starts with an empty wallet and issues on demand.
