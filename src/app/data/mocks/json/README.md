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
