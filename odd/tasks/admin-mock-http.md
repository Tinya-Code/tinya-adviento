# Mock HTTP completo del admin engine

Serve every HTTP call the admin engine (`@tinya-code/gas-admin-ui`, `driver: 'rest'`) makes from
inside the app while `environment.useMocks` is true, so the whole admin renders and is debuggable
against fixtures **before** the NestJS API exists. Branch `feat/migracion-angular` (no push) ·
delivery **stacked to main** (strategy carried from this branch's established delivery) · runner
`npx ng test --watch=false` + `npx tsc --noEmit -p tsconfig.app.json` +
`npx ng build --configuration development`.

## Specs

- **S1 — Complete coverage, no partial solution.** Anchor (verbatim): *"si vamos con eso pero
  quiero una solucion completa no parcial y que siga las buenas practicas y no importa el coste"*.
  Acceptance: with `useMocks: true` and no API running, every request the engine issues under
  `driver: 'rest'` is answered in-app with zero network: `GET /admin/dashboard`;
  `GET|PUT /admin/campaigns/current`; `GET|POST /admin/campaigns/current/days` and
  `GET|PUT|DELETE …/days/{key}`; `POST /admin/campaigns/current/apply-deadline`;
  `GET /admin/campaigns/current/coupons` (+`/{key}`);
  `GET /admin/campaigns/current/redemptions` (+`/{key}`); `GET …/redemptions.csv`;
  `GET|POST /super/tenants` and `GET|PUT|DELETE /super/tenants/{key}`;
  `GET|POST /super/admins` and `GET|PUT|DELETE /super/admins/{key}`;
  `POST /admin/upload-signature` + the FormData POST to its `upload_url`;
  `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`. A request under `apiUrl` that matches no
  route answers a `404` error envelope (gaps surface loudly instead of hitting the network);
  requests outside `apiUrl` pass through to the real backend untouched.
- **S2 — The mock IS the future API contract.** Acceptance: fixtures live under
  `src/app/data/mocks/json/admin/` as one JSON file per resource, each the exact response body the
  NestJS API will serve (same rule as `json/README.md`); list responses are
  `{ items, total, hasMore }`; every error is HTTP 200 with body
  `{ error: { status, message, path, code, errors? } }` (the exception is S5's plain 401);
  `POST`-created resources answer 201, `DELETE` answers 204, everything else 200; request/response
  shapes match `doc/api-nestjs-firebase.md` endpoints 1, 3, 4, 10–34 (admin DTO for coupons maps
  `validFrom→issuedAt`, `validUntil→expiresAt`, `redeemedAt→usedAt`).
- **S3 — In-memory state with faithful mutation semantics.** Acceptance: the store is seeded from
  the fixtures on first use, resets on reload, and serves deep clones (callers cannot corrupt
  state); create/update/delete mutate the seeded state and later GETs observe the change;
  `PUT /admin/campaigns/current` shallow-merges top-level keys into the stored config and rejects
  bodies containing `canje.pin`, `canje.secreto` or `fechaSimulada` with a 400 envelope while the
  stored data hash stays unchanged (AC-4.3); `day` is immutable on day update and a `day` outside
  1–31 (or missing) on create answers a 422 envelope whose `errors` are `[{ path, message }]`
  (the `ErrorMapperService` shape), also leaving state unchanged.
- **S4 — Session contract.** Acceptance: tokens use the exact format the orchestrator already
  seeds, `mock-jwt-${role}-${id}`; `POST /auth/login` validates against `MOCK_AUTH_USERS`
  (`json/auth/users.json`) and answers 201 `{ token, user }`, or a 401 envelope with
  `code: AUTH_INVALID` for bad credentials; `GET /auth/me` with a valid Bearer answers
  `{ user }`, with a malformed/unknown token answers a 401 envelope `code: AUTH_EXPIRED`
  (AC-1.2), and after `POST /auth/logout` the previous token is rejected (AC-1.4); role gates
  mirror the backend: `/admin/**` requires `admin` or `superadmin`, `/super/**` requires
  `superadmin` (otherwise a 403 envelope with `code: FORBIDDEN`, AC-7.1).
- **S5 — Bootstrap must not hijack anonymous visitors.** Acceptance: a request to `/admin/**` or
  `/super/**` with **no** `Authorization` header fails as a **plain HTTP 401** (`HttpErrorResponse`,
  no `{error}` envelope), so `applyAuthCode` never runs and the `ConfigService` app-initializer
  fetches (`GET /admin/dashboard`, `GET /admin/campaigns/current`, fired for every visitor on every
  route) do not navigate anonymous users to `/login`; a request **with** a Bearer token that the
  store rejects answers the AUTH_EXPIRED envelope instead (a dead session must navigate). Verified
  chain: `api-error.interceptor` calls `applyAuthCode` only for envelope bodies, and
  `applyAuthCode('AUTH_REQUIRED'|'AUTH_EXPIRED'|'AUTH_INVALID')` → `clear()` + `goLogin()`.
- **S6 — Custom actions.** Acceptance: `POST /admin/campaigns/current/apply-deadline` sets `vence`
  to the campaign's `config.canje.vence` on every `tipo: 'cupon'` day whose `vence` differs and
  returns `{ updated: N }` where N counts only the days that changed (AC-5.3), leaving non-coupon
  days untouched; `GET /admin/campaigns/current/redemptions.csv` returns a CSV **string** with the
  header row `id,couponId,redeemedBy,at` and one row per redemption with ISO 8601 `at` (AC-6.3 at
  the download level: `admin-actions.ts` wraps it in a `text/csv` Blob).
- **S7 — Upload flow.** Acceptance: `POST /admin/upload-signature` answers
  `{ api_key, timestamp, signature, folder, allowed_formats, upload_url }` with `upload_url`
  pointing under `apiUrl` so the mock also intercepts the engine's FormData POST and answers
  `{ secure_url }` with a usable placeholder image URL.
- **S8 — Wiring and isolation.** Acceptance: the functional interceptor is registered in
  `app.config.ts` **after** `apiErrorInterceptor` and **only** when `environment.useMocks` is true
  (`environment.prod.ts` keeps `useMocks: false`, so production is untouched); zero changes inside
  `@tinya-code/gas-admin-ui`.
- **S9 — Verification.** Acceptance: test-first with observed RED before the implementation GREEN;
  `npx tsc --noEmit -p tsconfig.app.json`, `npx ng test --watch=false` (the existing 234 tests plus
  the new suite, all green) and `npx ng build --configuration development` all pass; the new spec
  covers, through `HttpClient` with `[apiErrorInterceptor, mockAdminInterceptor]` in place: every
  S1 endpoint, S2 shapes/statuses, S3 mutations + rejection-invariants (data unchanged after
  rejected commands), S4 session matrix, S5 plain-401-vs-envelope (asserting `Router.navigate` is
  NOT called for anonymous bootstrap failures), S6 results, S7 fields, and S1's pass-through of a
  non-`apiUrl` request; docs updated (`json/README.md` table + the three `doc/api-nestjs-firebase.md`
  corrections listed in T4).

### Assumptions (flagged, not user-confirmed)

- **A1**: the mock serves one campaign and performs no tenant isolation — data scoping by
  `tenantId` (AC-4.2, AC-4.4) is a backend concern the single-tenant dev fixtures cannot exercise.
- **A2**: `GET /admin/dashboard` answers a static fixture whose numbers are internally coherent
  (AC-4.1: `redemptionRate = totalRedemptions / totalOpens * 100`, 1 decimal) instead of computing
  live metrics, because opens are tracked by the separate public mock store.
- **A3**: list endpoints ignore query parameters — the engine's list view filters client-side
  (`setQuery`/`setFilter` are local signals; `api.list(schema.endpoint)` sends no payload).
- **A4**: `GET /admin/campaigns/current` serves `{ id, slug, status, ...config }` of
  `json/campaigns/aviento.json` (identity at top level + the flattened config), because the engine's
  form reads `record[groupKey][fieldKey]` directly from the response and PUT sends that same flat
  shape back as "full config body" (endpoint 12).

## Tasks

- **T1** · S1, S9 · inline · **done** — authored `src/app/data/mocks/mock-admin-http.spec.ts`
  first; RED observed (`Could not resolve "./mock-admin-http.interceptor"` + `TS2307`).
- **T2** · S1–S7 · inline · **done** — fixtures `src/app/data/mocks/json/admin/*.json`,
  `mock-admin.store.ts` (seed + CRUD + auth + actions + upload) and
  `mock-admin-http.interceptor.ts` (route table, envelopes, auth gates, pass-through) until T1
  was GREEN (31 tests).
- **T3** · S8, S9 · inline · **done** — interceptor registered in `app.config.ts` behind
  `environment.useMocks`, after `apiErrorInterceptor`; `tsc` ✓, `ng test` 265/265 ✓,
  `ng build --configuration development` ✓.
- **T4** · S2, S6, S9 · inline · **done** — docs: `json/README.md` (admin fixtures table + mock
  contract) and `doc/api-nestjs-firebase.md` — (a) endpoint 4 `POST /auth/me` → `GET /auth/me`
  (the engine's `buildAuthRequest` special-cases GET), (b) endpoint 23 / AC-6.3 wire format: the
  body is a JSON-encoded string (the engine requests `responseType: 'json'`; a raw `text/csv`
  body fails `JSON.parse`) while the downloaded file stays `text/csv`, (c) §4 note:
  unauthenticated bootstrap calls must fail as plain HTTP 401 without the error envelope or every
  anonymous visitor is redirected to `/login`.

Commits: `feat(admin-mock)` = spec + fixtures + store + interceptor + wiring + feature doc;
`docs(admin-mock)` = `json/README.md` + `doc/api-nestjs-firebase.md` (also carries the previously
pending uid-vs-email section).

## Log

- **L1** (2026-12-11, user): *"si vamos con eso pero quiero una solucion completa no parcial y que
  siga las buenas practicas y no importa el coste"* — building the complete admin mock HTTP layer
  before the LoginForm extraction. Prior turn established the approach: Angular interceptor +
  fixtures JSON (no json-server/MSW), zero package changes, same shapes the future NestJS serves.
- **L2** (evidence, parent + explorer session `ses_d9c408aa1ffeP9JlEZtpNYRZqU`): bootstrap fires
  `GET /admin/dashboard` + `GET /admin/campaigns/current` (ConfigService via
  `provideAppInitializer`, singletons with `endpoint.get`) and `GET /auth/me` with Bearer
  (`AuthService.restore`); `apiErrorInterceptor` is registered twice (app.config + provideGasAdmin)
  and is idempotent (`ApiError` → rethrow); errors are HTTP 200 envelopes; `sendRest` never sets
  `responseType`, so Angular's default `'json'` parsing makes a raw `text/csv` body fail (XHR →
  `HttpErrorResponse`, fetch → throw) — the CSV contract must be a JSON-encoded string;
  `applyAuthCode` navigates to `/login` for `AUTH_EXPIRED|AUTH_REQUIRED|AUTH_INVALID` only when the
  body is an envelope, which makes an envelope 401 on the bootstrap singletons redirect anonymous
  visitors — hence S5's plain-401 rule; `ErrorMapperService` reads `errors[]` as `{path, message}`;
  lists paginate from `{items, total, hasMore}`; search/filter in the list view is client-side;
  `config.dias` is a dict keyed by day number; `config.canje.vence = '2026-12-31'` (apply-deadline
  target); `admin-actions.ts` expects `string | Blob` from `exportCsv` and `{updated?: number}`
  from `applyDeadline`.
- **L3** (delivery): forecast ≈ 1000+ authored lines across fixtures/store/interceptor/spec/docs —
  above the ~400-line heuristic. Kept as **two** work units instead of three because the RED spec
  and its implementation are one inseparable behavior (the test cannot run without the module):
  commit 1 = spec + fixtures + store + interceptor + wiring; commit 2 = docs.
- **L4** (2026-12-11, evidence): RED observed, then GREEN at 31/31 new tests; full suite
  265/265 (234 baseline + 31), `tsc --noEmit` and `ng build --configuration development` green.
  Three findings worth keeping:
  (i) `provideHttpClient()` (Angular 22) provides `HttpBackend` → `FetchBackend`, and
  `provideGasAdmin()` calls it too — so `provideHttpClientTesting()` must be registered **after**
  `provideGasAdmin()` or the testing backend is overridden and pass-through requests silently hit
  the real network (`expectOne` finds none);
  (ii) the plain-401 path still yields an `ApiError`, because `apiErrorInterceptor` wraps any
  `HttpErrorResponse` — but it only calls `applyAuthCode()` for envelope bodies, which is exactly
  what keeps S5's anonymous bootstrap from navigating;
  (iii) `DELETE /super/admins/:key` revokes the caller's own session when they deactivate their
  own uid, so the AC-7.3 test must read the deactivated row with a *second* superadmin session
  before killing the first one.
  Spec adjustments made during T2 (decided, not user-prompted): every `/admin/**` and `/super/**`
  call carries a Bearer token (the gates require a session), the day roundtrip runs on day 30
  because the seed occupies all 31 days, and AC-4.3 now also rejects `modo`.
