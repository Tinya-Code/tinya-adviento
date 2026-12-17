# REST Contract — Frontend ↔ API ↔ Firebase

> Source of truth: code as of this document's creation.
>
> - **Frontend**: `tinya-adviento` (Angular admin + public site), schemas in `src/app/schemas/*.ts`, engine in `gas-admin-ui` (`projects/gas-admin-ui/src/lib/`).
> - **Backend**: `adviento-api` (NestJS + Firestore), controllers/services in `src/admin`, `src/super`, `src/auth`, `src/campaigns`.
> - **Database**: Google Firestore (collections listed per resource).

---

## 1. Cross-cutting transport contract

### 1.1 Error envelope

| Channel | Shape | HTTP status |
|---|---|---|
| Real API — normal errors | `{ error: { status, message, path, code?, errors? } }` (`AdminExceptionFilter`) | Real status (400/404/409…) |
| Real API — auth errors flagged `plainUnauthorized` | `{ statusCode, message }` (**different shape**) | 401 |
| Mock (`mock-admin-http.interceptor.ts`) | `{ error: { status, message, path, … } }` wrapped in **HTTP 200** | always 200 |
| Front consumption | `apiErrorInterceptor` reads `event.body.error` → `ApiError`; also handles non-2xx real responses | — |

Consequences:

- The mock emulates the error **body** but not the **status code** (documented in the mock itself: "Backend errors travel as HTTP 200 + `{ error }` envelope"). Anything that branches on status (interceptors, retry logic, tests) behaves differently under mocks.
- `plainUnauthorized` responses (`{ statusCode, message }`) do **not** match `isErrorBody()`'s `{ error: … }` envelope, so they fall into the non-2xx path instead of the table-driven path.

### 1.2 Response unwrapping

- `campaign.schema.ts` declares `responseUnwrap: { dataKey: 'config' }`: the API returns the whole `CampaignDocument` (`{ id, slug, status, config, … }`), the engine keeps only `config`. **`id`, `slug` and top-level `status` are dropped on the front** (the API re-injects `status` *inside* `config` for this reason — see §3.1).
- `unwrapList` / `extractPagination` read the standard `{ data, meta }` envelope first (S7, `gas-admin-ui@0.2.0-alpha.56`) and fall back to the legacy shapes (`{ items, nextCursor, total }`, `metaKey`, `hasMore`, raw arrays as "no pagination") — the fallback is transition scaffolding so deploy order can never break consumers.

### 1.3 Request building

- `buildPayload` (`form-model.ts`) serializes the form tree: hidden fields (`state.hidden()`) omitted, nested `group` fields re-nested by key.
- Every mutation goes through `ApiService`: `create → POST`, `update → ` the schema's declared `updateMethod` (`PUT` by default; the five admin resources declare `PATCH` since `gas-admin-ui@0.2.0-alpha.55`), `remove → DELETE`, `customEndpoints` → declared method/path.
- All admin routes accept `?tenantId=` as an optional query param (superadmin cross-tenant access).

---

## 2. Resource-by-resource mapping

### 2.1 Campaign (singleton)

| Direction | Detail |
|---|---|
| Front GET | `GET /admin/campaigns/current` → unwrap `config` |
| API response | `{ ...campaignDoc, config: { ...sanitizedConfig, calendario: { totalDias, fechaInicio, …, preset: inferCalendarPreset(…) }, status: campaign.status } }` |
| Firebase read | `campaigns/{slug}` (via `resolveTenantCampaign` — by tenant or the superadmin's arbitrary tenant, see §4.9) |
| Front PATCH | `PATCH /admin/campaigns/current` with **flat** config body (`buildPayload` output); the `PUT` twin stays served but is deprecated (§3.1) |
| API accepts | either `{ config: { … }, status? }` **or** a direct flat config body (`body.config ?? body`) — two shapes, one endpoint |
| API validation | `assertNoForbiddenFields`, `status` must be a valid `CampaignStatus`, `calendario.preset` validated against `PRESENTACIONES` |
| API write | `mergeCampaignUpdate(existingConfig, candidate)` deep-merge → backfill placeholder days when `totalDias` grows → `campaigns/{slug}.update({ status, config })` (always `.update`, never `.set`) + `FieldValue.delete()` of legacy day subdocs that no longer apply |
| Front custom | `POST /admin/campaigns/current/apply-deadline` (`days.schema.ts`, `payloadMode: 'json'`) → `{ updated: number }`, 200 |

### 2.2 Days

| Direction | Detail |
|---|---|
| List | `GET /admin/campaigns/current/days` → `DayContent[]` — **read from `campaigns/{slug}.config.dias.*`**, filtered by `calendario.totalDias` |
| Get | `GET …/days/{key}` → `config.dias.{n}` first, **fallback** to legacy subcollection `campaigns/{slug}/days/{n}` |
| Create | `POST …/days` (201) — `CreateDayDto { day: 1..31, tipo, titulo?, icono?, texto?, …, provider?, discount?, … }`; duplicate → 400 `Day N already exists` |
| Create write | **dual write**: batch → `set campaigns/{slug}/days/{day}` **and** `update campaigns/{slug} config.dias.{day}` |
| Update | `PATCH …/days/{key}` (front; `PUT` twin kept, deprecated §3.1) — `UpdateDayDto` (partial, `stripUndefined`) → same dual write |
| Delete | `DELETE …/days/{key}` → 204; batch → delete legacy subdoc + `FieldValue.delete()` on `config.dias.{n}` |
| Read model | `config.dias` is canonical; the subcollection exists only as legacy/fallback (writes already keep both in sync) |

### 2.3 Coupons

| Direction | Detail |
|---|---|
| List | `GET /admin/campaigns/current/coupons` → `AdminCoupon[]` from `coupons.where(campaignId == campaign.id)` |
| Get | `GET …/coupons/{key}` |
| Front writes | **none** — `coupons.schema.ts` documents "coupons are issued exclusively by the public flow" |
| API writes (undeclared in front) | `PUT /admin/campaigns/current/coupons/:key` — `UpdateCouponStatusDto { status: 'issued' \| 'redeemed' }` (rejects `expired`); `POST …/coupons/redeem/:code` |
| Firebase | `coupons/{code}`: `{ code, campaignId, day, status, validFrom, validUntil?, titulo, beneficio, condiciones?, redeemedAt? }` |

### 2.4 Redemptions (derived resource)

| Direction | Detail |
|---|---|
| List | `GET /admin/campaigns/current/redemptions` → `RedemptionItem[]` |
| Export | `GET /admin/campaigns/current/redemptions.csv` (custom endpoint) → CSV string |
| Firebase | **no `redemptions` collection exists** — computed from `coupons.where(status == 'redeemed')` |

### 2.5 Dashboard

| Direction | Detail |
|---|---|
| Get | `GET /admin/dashboard` → `{ totalOpens, totalRedemptions, redeemedToday, redemptionRate }` (aggregate object, not a resource) |
| Firebase reads | all `campaigns` (scoped by tenant) + sub `opens` + `coupons.where(campaignId …)`; zero campaigns → all zeros |

### 2.6 Users (tenant clients)

| Direction | Detail |
|---|---|
| List | `GET /admin/users` → raw array `ClientUserResponse[]`, `where(role == 'usuario')` (+ `tenantId` when scoped) |
| Get | `GET /admin/users/{key}` |
| **Create** | **`POST /auth/register`** — `RegisterDto { name, phone }` only; response 201 `{ id, email: '', name, role: 'usuario' }` (**no `phone`, no `tenantId` in response**) |
| Update | `PATCH /admin/users/{key}` (front; `PUT` twin kept, deprecated §3.1) — partial `{ name?, phone? }` |
| Delete | `DELETE /admin/users/{key}` → 204 — **hard delete** (`docRef.delete()`) |
| Firebase | `users/{uid}`: `{ email, name, phone, role, tenantId?, active }` |

### 2.7 Tenants (superadmin)

| Direction | Detail |
|---|---|
| List | `GET /super/tenants` → **`{ items, nextCursor, total }`** (cursor pagination, the only paginated list) |
| Create | `POST /super/tenants` (201) — `CreateTenantDto { name, slug?, … }` |
| Update | `PATCH /super/tenants/{key}` (front; `PUT` twin kept, deprecated §3.1) |
| Delete | `DELETE /super/tenants/{key}` → 204, **logical delete**: sets `status: 'suspended'`, data survives (§3.2) |
| Firebase | `tenants/{key}`: `{ name, … }` |

### 2.8 Superadmins

| Direction | Detail |
|---|---|
| List | `GET /super/admins` → raw array from `users.where(role in ['admin','superadmin'])` |
| Create | `POST /super/admins` (201) — `CreateSuperAdminDto { email, name?, password?, role?, tenantId }`; generates password if omitted; validates tenant exists |
| Update | `PATCH /super/admins/{key}` (front; `PUT` twin kept, deprecated §3.1) — `UpdateSuperAdminDto` no longer declares `uid`: identity travels in the path and the form hides it (§3.12) |
| Delete | `DELETE /super/admins/{key}` → 204 — **soft delete**: `active: false` + `revokeRefreshTokens()` (route name says delete, behavior is deactivate) |
| Firebase | same `users` collection as §2.6 |

### 2.9 Auth

| Endpoint | Request | Response | Status |
|---|---|---|---|
| `POST /auth/login` | `{ email, password }` | `{ token, user }` | **201 CREATED** |
| `POST /auth/login/phone` | phone + scope | `AuthSessionResponse` | 200 |
| `POST /auth/register` | `{ name, phone }` | `{ id, email, name, role }` | 201 |
| `POST /auth/firebase` | Firebase token exchange | session | — |
| `POST /auth/logout` | — | — | — |
| `GET /auth/me` | Bearer | session user | 200 |
| Firebase | `sessions` collection (refresh tokens) | | |

### 2.10 Public API (no admin session)

| Endpoint | Auth | Response |
|---|---|---|
| `GET /public/campaigns/:slug` | App Check only | `{ id, slug, status, config: sanitizeCampaignConfig(…), openedDays }` |
| `POST /campaigns/:id/days/:n/open` | Bearer (`session_token` from `login/phone`) | `{ openedDays, coupon? }` → writes `campaigns/{slug}/opens/{clientId}` |
| `GET /coupons/:code`, `GET/POST /coupons/:code/redeem` | — | `PublicCoupon` |
| `GET /public/campaigns/:id/coupons` | — | coupon list |

---

## 3. REST inconsistencies & bad practices

### 3.1 `PUT` used as `PATCH` (partial update) — no `PATCH` anywhere

`updateCurrentCampaign` deep-merges the incoming config over the existing one (`mergeCampaignUpdate`). Per RFC 7231, `PUT` must replace the target resource; partial update is `PATCH`. The API ships **zero `PATCH` routes**. Same pattern on `UpdateDayDto`/`UpdateAdminUserDto` (partial DTOs accepted on `PUT`).

**Resolved (2026-12-16)**: every partial-update route now has a `PATCH` twin delegating to the same handler, DTO and validation (`admin-campaigns/current`, `days/:key`, `users/:key`, `super/admins/:key`, `super/tenants/:key`, `coupons/:key`). `PUT` keeps working unchanged during the front/API deploy transition and is **deprecated** — removing it is a breaking change for a later release. The front declares `updateMethod: 'PATCH'` on the five schemas that have an `update` endpoint (`gas-admin-ui@0.2.0-alpha.55` pins the type; default stays `PUT` for other package consumers).

### 3.2 `DELETE /super/tenants/:key` is dead by construction

The service throws **409** `Tenant cannot be deleted while it has active admins or a campaign` whenever *any* active admin or campaign exists — but `POST /super/tenants` **always provisions a campaign** (seed/`ensureDefaultCampaign`), and there is no endpoint to delete a campaign. Therefore **every tenant created through the API can never be deleted**. The front nonetheless advertises `remove: '/super/tenants/{key}'` in `tenants.schema.ts`, offering a button that can only fail with 409.

**Resolved (2026-12-16, decision "baja lógica")**: `DELETE /super/tenants/:key` is now a **logical delete** — it merge-writes `status: 'suspended'` on the tenant document and answers 204. No document is removed, so there is no cascade, no partial-write risk, and the active-admin/campaign 409 guard disappears by construction (data survives: users, campaign and coupons stay attached). 404 remains for unknown keys; the operation is idempotent and reversible with `PATCH :key { status: 'active' }`. The mock store/interceptor mirror it (no more 409 branch). Tenant admins can still sign in while suspended — suspension only changes the visible state.

### 3.3 Three different list response shapes

| Shape | Resources |
|---|---|
| `{ items, nextCursor, total }` (cursor page) | tenants |
| raw JSON array | days, users, coupons, redemptions, super-admins |
| aggregate object | dashboard |

`extractPagination` papers over this by auto-detecting, but the contract itself is inconsistent: either all lists paginate uniformly or none do.

**Resolved (2026-12-16, decision "standard envelope, full scope")**: every success response now uses one standard envelope. Lists answer `200 { "data": T[], "meta": { "total", "nextCursor" } }` with opaque cursor pagination on **all** six list resources (tenants, admins, users, days, coupons, redemptions; `limit` keeps the `listTenants` semantics, `nextCursor: null` on the last page). Singleton get / create / update answer `{ "data": T }` (the dashboard aggregate included); delete stays `204` and the error envelope (§1.1) is untouched. Shared helpers live in `adviento-api/src/common/envelope/`. The package's unwrap reads `{ data, meta }` first and falls back to the legacy shapes, so deploy order can never break consumers — that fallback is transition scaffolding, not permanent contract. The front mock mirrors the new envelope (parity).

### 3.4 Inconsistent delete semantics under the same verb

| Route | Behavior |
|---|---|
| `DELETE /admin/users/:key` | **hard delete** of the document |
| `DELETE /super/admins/:key` | **soft delete** (`active: false`, revokes tokens) — the handler is even named `deactivateAdmin` |
| `DELETE /super/tenants/:key` | guarded hard delete (unreachable, §3.2) |

Two different meanings for one HTTP method on the *same* underlying `users` collection.

**Resolved (2026-12-16)**: one verb, one meaning — `DELETE` is now the **logical delete** on all three resources: it writes `status: 'suspended'` (super-admins and tenants also revoke refresh tokens) and keeps the document. Permanent deletion exists only as an explicit confirm-guarded action: `POST /admin/users/:key/actions/destroy` and `POST /super/admins/:key/actions/destroy` remove the document (and the Firebase Auth user for super-admins, whose doc id **is** the auth uid; client-user docs are random-hex keys with no Auth identity behind them — document only). The front exposes the action as a `destroy` trigger button ("Eliminar definitivamente") on both schemas via the package's existing R3.12 mechanism; tenants stay soft-only (the cascade was rejected in §3.2/S6). This shipped together with the state unification: the boolean `active` is gone from DTOs, responses, schemas and mocks — `status: 'active' | 'suspended'` is the single state (legacy docs without `status` read as `active`; deploy order: front before API).

### 3.5 Resource creation in the auth namespace

`users.schema.ts` declares `create: '/auth/register'`. Admin-side entity creation (`POST /admin/users`) does not exist; registration doubles as user creation. The response omits `phone` and `tenantId`, so after a create the front must re-fetch to show the record it just made.

### 3.6 `POST /auth/login` returns 201

`@HttpCode(HttpStatus.CREATED)` on login. Login creates no resource representation; 200 is the correct status. `POST /auth/login/phone` correctly returns 200 — the two login paths disagree.

**Resolved (2026-12-16)**: `POST /auth/login` answers **200** (`@HttpCode(HttpStatus.OK)`), pinned together with `login/phone = 200` and `register = 201` so the codes cannot drift again.

### 3.7 Mock vs. real status codes

The mock returns HTTP **200** for every error (wrapping the real status inside the body) and e.g. **200** for login where the real API returns **201**. The mock documents this deliberately (the interceptor only learned to read the envelope), but it means green tests under mocks do not prove status-code behavior against the real API.

**Partially resolved (2026-12-16)**: the login statuses now agree — both paths answer 200 on mock and real API. The error-envelope divergence (mock answers 200-wrapped errors) remains open.

### 3.8 Two name stores, copied once, never synced

`tenants.name` and `campaigns.config.negocio.nombre` are written independently. `buildDefaultCampaign` copies the tenant name once at provisioning; afterwards renaming a tenant does not touch the campaign (and vice versa). Two sources of truth for one business fact.

**Resolved (2026-12-16, decision "sync bidireccional")**: both writers now propagate. A tenant rename (`PUT`/`PATCH /super/tenants/:key`) deep-sets `config.negocio.nombre` on that tenant's campaign (query mirrors `resolveTenantCampaign`; a tenant without a campaign still succeeds — skip silently). A campaign update that changes `negocio.nombre` writes `tenants/{tenantId}.name` (legacy campaigns without `tenantId` and missing tenants skip silently). Only `nombre` syncs — logo and every other config key stay campaign-only. Last write wins; each request propagates exactly once (neither path calls the other service). The mock mirrors both directions and gained the previously missing `PATCH` routes for campaign-tenant updates.

### 3.9 `status` draft trap on first save

The campaign form field `status` reads `config.status`. The campaign factory never writes `config.status`, and the field declares `default: 'draft'`. On the **first save** the default flows into the payload, and the API persists `status: 'draft'` — the campaign silently becomes non-public even if it was live. (The public query does not filter by status today, so the bug is latent, not yet user-visible.)

**Resolved (2026-12-16)**: the read path injects the document status into `config.status` (`getCurrentCampaign` answers `status ?? 'draft'`, so a missing status can never reach the form as `undefined`), and the mock now mirrors the full contract: extract `status` from the candidate, validate it (`draft|live|paused`, else 400 `invalid_status`) and persist it at the top level, keeping it out of the stored config. The form's `default: 'draft'` can no longer fire on load and flip a live campaign; an explicit change through the status selector still persists.

### 3.10 Superadmin tenant fallback (corrected)

**Corrected 2026-12-16 after verification** — the original version of this section claimed an arbitrary `limit(1)` tenant fallback; that does not hold on current code (`7295586`). Actual semantics of `resolveTenantCampaign`:

- Superadmin: explicit `?tenantId=` wins, otherwise the **session tenant** (deterministic).
- Plain admin: always the session tenant; the query param is ignored (cannot cross tenants).
- Neither available → **400** `tenantId is required` before any query.
- The `limit(1)` only selects *the* campaign of an already-known tenant (provisioning creates exactly one).

Pinned by characterization tests in `admin-campaign.helper.spec.ts`. Residual design note: a superadmin whose request carries no `tenantId` silently operates on their own session tenant — defensible as a default, but worth an explicit product decision if cross-tenant screens should ever require a visible selection.

### 3.11 Undeclared backend endpoint

`PUT /admin/campaigns/current/coupons/:key` exists and is fully implemented, but no schema declares it (coupons are read-only in the UI). Not a bug per se — an API surface larger than the contract the front consumes, which invites accidental misuse.

### 3.12 Redundant `uid` whitelisted in `UpdateSuperAdminDto`

The `:key` path param is authoritative; the DTO declares `uid` purely so `forbidNonWhitelisted` doesn't 400 when the form echoes it back. The contract should not carry a field the service ignores — strip it in `buildPayload` instead of legitimizing it in the API.

**Resolved (2026-12-16)**: both identity fields are gone from the contract. The front hides `super-admins.uid` and `tenants.id` in every form mode (`hiddenOn: 'always'` → `hidden()` keeps them out of `buildPayload`), and the API dropped `uid`/`id` from `UpdateSuperAdminDto`/`UpdateTenantDto` — the global `forbidNonWhitelisted` pipe now answers **400** to any update body that re-sends the key (pinned by `identity-key.rejected.probe.spec.ts`). Deploy order: front before API.

### 3.13 Ambiguous campaign update body

One endpoint, two accepted bodies: `{ config: { … }, status? }` **or** a flat config object. Self-healing for the front's flat payload, but it makes the contract under-specified (clients cannot know which shape is canonical) and forces the status-extraction dance (`body.config ?? body`, then pull `status` back out of the config).

### 3.14 Dual storage for days (canonical + legacy)

Reads prefer `campaigns/{slug}.config.dias.*` with fallback to `campaigns/{slug}/days/{n}`; writes maintain **both** (batch `set` on the subdoc + `update` on the config), and deletes clean up both. A legacy read path that never disappears keeps the write path permanently more complex than the model requires — a one-shot migration would collapse it.

### 3.15 "Redemptions" is a virtual resource

`GET …/redemptions` and the CSV export are derived from `coupons.where(status == 'redeemed')`. Fine as a query, but the URL pretends a collection that does not exist; if a coupon's status can change back (`issued` is an allowed target in `UpdateCouponStatusDto`), historical redemptions retroactively disappear from the list.

---

## 4. Select control rendering finding (`esGrupoRadio`)

### 4.1 The rule

`gas-admin-ui/src/lib/fields/select/radio-mode.ts` implements a deliberate control-selection guide (standards §Control selection):

```
2–4 static options  → radio buttons
5–7 options         → dropdown
> 7 options         → dropdown with search
`source`-backed     → always dropdown (count can change at runtime)
```

`select.ts` branches its template on `esGrupoRadio(field)`; the host label logic mirrors it.

### 4.2 Fields currently rendered as radios (2–4 static options)

| Schema | Field | Options |
|---|---|---|
| `campaign.schema.ts` | `calendario.preset` ("Paquete de días") | 3 (`PRESENTACIONES`) |
| `campaign.schema.ts` | `status` ("Estado de la campaña") | 3 |
| `coupons.schema.ts` | list filter `status` | 3 |
| `days.schema.ts` | list filter `tipo` | 4 |
| `days.schema.ts` | form `tipo` ("Tipo de contenido") | 4 |
| `days.schema.ts` | `provider` ("Plataforma") | 3 |
| `days.schema.ts` | `discount.type` | 4 |
| `super-admins.schema.ts` | `role` ("Rol") | 2 |
| `tenants.schema.ts` | `status` | 2 |

Fields with 5+ options already render as dropdowns: `diseno.tipo` (6), `intro.animacion` (5), `tema` (uses `rich-select`, unaffected).

### 4.3 Assessment

The rule follows a common UX heuristic, but it is a **global engine default** imposed on every schema — the consuming project cannot opt out per schema or per field. In this project the admin edits these fields inside dense forms where nine radio groups (several with 3–4 options each) add visual noise and vertical bulk, and the user has explicitly judged them not useful here.

### 4.4 Recommendation

Make the control selectable instead of count-inferred. Options, in order of blast radius:

1. **Per-field opt-out** (recommended): add e.g. `control?: 'radio' | 'dropdown'` to `SelectField`; `esGrupoRadio` returns `false` when the field asks for `dropdown`. Schemas then declare intent; the count heuristic remains the default. Touches `gas-admin-ui` (model + `radio-mode.ts` + `select.ts` template branch + host label logic) and the affected schemas.
2. **Global flip**: change the heuristic so static selects always render as dropdowns (or raise the radio threshold to 0). One-line-ish change but removes the capability entirely for all consumers of the package.
3. **Schema-only workaround**: pad/flatten options to ≥5 — fragile and misleading; not recommended.

This is a shared-package change (`gas-admin-ui`), so it needs its own decision + release cycle (publish → bump in `tinya-adviento`).
