# Feature: REST corrections — PATCH adoption

> Objective: apply the approved REST corrections across `adviento-api`, `gas-admin-ui` and `tinya-adviento`, adopting PATCH for partial updates ("usar el patch").
> Branches: `adviento-api` @ main · `gas-admin-ui` @ feat/multitenant-scope · `tinya-adviento` @ feat/migracion-angular
> Delivery: ask-on-risk, per-repo forecast: API ~250 lines, package ~150, front ~160 (each under the 400 budget).
> Test runners: API `npm test` · package `npx ng test --watch=false` + `npm run build` · front `npx ng test --watch=false` + `npx ng build`.
> Engram mirror: **pending** (`mem_save` fails with `foreign-project` this session; local file is the source of truth).

## Specs

S1 — PATCH for every partial update (user: "vamos con las correcciones y usar el patch" / "PUT con semántica de PATCH en todo el API (merge profundo); cero PATCH en el proyecto."):
- `adviento-api` exposes `PATCH` on every partial-update route, reusing the same handler, DTO and validation as its `PUT` twin: `PATCH /admin/campaigns/current`, `PATCH /admin/campaigns/current/days/:key`, `PATCH /admin/users/:key`, `PATCH /super/admins/:key`, `PATCH /super/tenants/:key`, `PATCH /admin/campaigns/current/coupons/:key`.
- `PUT` keeps working unchanged during the transition (front and API deploy independently; removing PUT now would break whichever ships first). Documented as deprecated in `docs/rest-contract.md`.
- `gas-admin-ui` gains an opt-in per schema: `endpoint.updateMethod?: 'PUT' | 'PATCH'`, default `'PUT'` (no silent breakage for other package consumers). `ApiService.update()` sends the declared method.
- `tinya-adviento` declares `updateMethod: 'PATCH'` on every schema that has an `update` endpoint (campaign, days, users, super-admins, tenants).
- Tests first (RED → GREEN) on all three repos; existing PUT behavior stays pinned by a test on each side.

S2 — Login status (user: "POST /auth/login devuelve 201"):
- `POST /auth/login` returns **200** instead of 201 (login creates no resource representation). `POST /auth/login/phone` already returns 200 and must not change. Front mock already answers 200 → this aligns mock and real API.

S3 — Redundant `uid` (user: "uid redundante whitelisted en el DTO"):
- The admin form stops sending `uid` on update, and `UpdateSuperAdminDto` drops the whitelisted `uid` field (with it, the `forbidNonWhitelisted` hack). Order: front first, API second, so no request 400s in between. `:key` path param remains the only identity.
- Mechanism (implemented): the front marks both identity fields `hiddenOn: 'always'` (`super-admins.uid`, `tenants.id`) — `hidden()` keeps them out of validation and `buildPayload`, so no update body carries them. The edit form no longer displays those rows (the identity stays visible in the `:key` URL). API side: `uid`/`id` removed from the DTOs, the S11c pipe characterization inverted to pin the new 400, plus `identity-key.rejected.probe.spec.ts`. Only these two schemas declare their `keyField` as a form field (campaign/users don't; `days.day` and `coupons.code` are declared in their DTOs by design and coupons has no edit form).

S4 — `status` draft trap (user: "status draft forzado en el primer guardado"):
- Saving the campaign form without the operator touching the status field must not change the campaign's status. Reproduce the current behavior first (RED), then fix (GREEN). Exact mechanism chosen during reproduction; must keep the explicit status selector working when the operator does change it.

S5 — Tenant resolution (user claim: "superadmin con limit(1) arbitrario"):
- **Verified 2026-12-16 — claim does not hold on current code.** `resolveTenantCampaign` resolves `requested ?? session tenantId` for superadmins (session tenant = deterministic), throws 400 `tenantId is required` when neither exists, and ignores the query param for plain admins. The `limit(1)` only picks *the* campaign of an already-known tenant (one campaign per tenant by provisioning). The original arbitrary-tenant fallback predates `7295586`, which added the isolation.
- The front attaches `?tenantId=` via `provideGasAdmin({ scope: { attach: 'query' } })` for every schema with `scope: 'tenant'`.
- Delivered as characterization pins (no behavior change): explicit superadmin tenantId wins, session fallback, 400 before any query, admin pinned to session tenant. Logged as L3.

Blocked on user decision (see Log L2) — no acceptance criteria until decided:

S8 — Delete semantics divergence (user: "Mismo verbo, tres significados: users = hard delete, super-admins = soft delete (active:false), tenant = hard bloqueado.") — **decided (user: "reducirlos y manejar el tema status cuando es suspendido pero tambien deberia tener la opcion cuando realmente se quiere eliminar completamente… haz los cambios")**:

1. **One state field**: `status: 'active' | 'suspended'` is the single state on `users` and super-admins (tenants already use it). The boolean `active` disappears from DTOs, API responses, front schemas and mocks. Legacy Firestore documents without `status` read as `'active'` (the tenants `str(data['status'], 'active')` pattern) on every read path — no migration script; the old `active` field becomes unread legacy data.
2. **`DELETE` = logical delete everywhere** (the engine's "Eliminar" button):
   - `DELETE /admin/users/:key` → sets `status: 'suspended'` + revokes refresh tokens (parity with super-admins; no document removal).
   - `DELETE /super/admins/:key` → sets `status: 'suspended'` + revokes refresh tokens (was `active: false` + revoke).
   - `DELETE /super/tenants/:key` → already `status: 'suspended'` (S6, unchanged).
3. **Permanent deletion exists as an explicit action**, never as the default button: `POST /admin/users/:key/actions/destroy` and `POST /super/admins/:key/actions/destroy` delete the Firestore document **and** the Firebase Auth user (resolve the auth uid from the document — verify the field on each collection; if no resolvable auth identity exists, delete the document and report it). 204. The front declares a genuine trigger action on both schemas — `{ id: 'destroy', type: 'trigger', label: 'Eliminar definitivamente', confirmMessage: … }` — rendered by the existing package mechanism (confirm dialog, row + detail surfaces), so **the package needs no change**.
4. **Tenants stay soft-only**: no destroy action — the cascade delete was explicitly rejected in S6. Documented in §3.4.
5. **Mock parity**: the mock's login must reject suspended accounts (today it checks a `revokedUids` set only, while the API's `identity-resolution` blocks deactivated users — align on `status === 'suspended'`).
6. **Response/API shape**: `ClientUserResponse` and `AdminUserResponse` expose `status` instead of `active`; front `listColumns`/`filters`/form fields switch to `status` with the tenants vocabulary (badges/select `active|suspended` → `Activo|Suspendido`).
7. **Deploy order**: front before API (after the API change an old front build sending `active` on super-admin update gets 400 via `forbidNonWhitelisted`).

Units: API (unification + soft DELETE + destroy routes + specs) and front (schemas + mocks + interceptor routes + specs). Package untouched.
S9 — Two name stores (user: "dos stores de nombre nunca sincronizados") — **decided: bidirectional sync ("Sync bidireccional (Recomendado)")**:

`tenants.name` and `campaigns.config.negocio.nombre` are one business fact with two writers; each write propagates to the other store. Last write wins; each request propagates exactly once (no loops).

1. **Tenant rename** (`PUT`/`PATCH /super/tenants/:key` with `name`): after the tenant write, patch the tenant's campaign `config.negocio.nombre` to the same value. Campaign lookup mirrors `resolveTenantCampaign` (`campaigns.where('tenantId','==',key).limit(1)`). Best-effort: a tenant without a campaign still succeeds (skip silently, primary write is authoritative).
2. **Campaign rename** (`PUT`/`PATCH /admin/campaigns/current`): when the merged config changes `negocio.nombre`, write `tenants/{tenantId}.name` with the same value. Tenant id = the campaign document's `tenantId`; legacy campaigns without `tenantId` skip the sync. Best-effort: a missing tenant skips silently.
3. **Mock parity**: the mock campaign record gains `tenantId: 'tenant-estilo-norte'` (the seed admin's scope — contract-consistent, optional field like the real `CampaignDocument`); `updateTenant` syncs `campaign.config.negocio.nombre` only when the renamed tenant is the campaign's tenant, and `updateCampaign` syncs the tenants row when `negocio.nombre` changes.
4. **Only these two fields sync**: logo and every other config key stay campaign-only; `tenants.name` stays standalone when no campaign matches.
5. **Tests (RED → GREEN)**: API — tenant rename updates the campaign doc; campaign update with a new `negocio.nombre` updates the tenant doc; no sync when the name is unchanged; missing campaign/tenant does not fail the primary write. Mock — the same behaviors through the HTTP layer.

Units: API (both write paths + specs) and front (mock store/interceptor + specs). Package untouched. Docs §3.8 gets the resolution note.

S7 — Three list shapes (user: "Tres formas de lista distintas: {items,nextCursor,total} (solo tenants), arrays crudos, y objeto agregado (dashboard).") — **decided: standard envelope, full scope ("Completo como propongo")**:

Contract after the change (success responses only; errors keep the §1.1 `{ error: … }` envelope untouched):
- **List** → `200 { "data": T[], "meta": { "total": number, "nextCursor": string | null } }`. Every list resource is always paginated with an opaque cursor: tenants, days, users, coupons, redemptions, super-admins. `limit` query param keeps the semantics `listTenants` has today (default: all records); `nextCursor: null` on the last page.
- **Singleton get** → `200 { "data": T }` (e.g. `GET /admin/campaigns/current`).
- **Aggregate (dashboard)** → `200 { "data": { …metrics… } }`.
- **Create** → `201 { "data": T }`.
- **Update (PUT/PATCH)** → `200 { "data": T }`.
- **Delete** → `204`, no body (unchanged).

Transition/compatibility rule (package): `unwrapResponse`/`extractPagination` must accept BOTH the new `{ data, meta }` envelope and the legacy shapes (raw array, `{ items, nextCursor, total }`, raw object) so deploy order can never break the front. Legacy acceptance is temporary scaffolding, not a permanent contract.

Units (each its own commit, RED → GREEN):
- **API**: wrap every success response; add cursor pagination to the five lists that return raw arrays; invert the shape assertions in the affected specs.
- **Package**: unwrap reads `data`/`meta` first with legacy fallback; fixture specs for both shapes.
- **Front**: mock interceptor produces the new envelope (parity with API); `app-scope-provider` reads `meta.nextCursor`; affected specs updated.

After all three: package release + front bump (separate consent for publish), deploy order then becomes package+front first (dual-shape unwrap), API second.

S6 — `DELETE /super/tenants/:key` dead by construction (user: "DELETE /super/tenants/:key muerto por construcción: devuelve 409 siempre…") — **decided: "Baja lógica (Recomendado)"**:
- `DELETE /super/tenants/:key` merge-writes `status: 'suspended'` on the tenant document and answers 204; no document is removed, so no cascade and no partial-write risk.
- The active-admin/campaign 409 guard disappears by construction (data survives: users, campaign, coupons stay attached). 404 stays for unknown keys; the operation is idempotent.
- Reversible with `PATCH :key { status: 'active' }`.
- Tenant admins can still sign in while suspended — suspension only changes the visible state (user-approved).
- The front mock/interceptor mirrors the contract: no 409 branch, record stays listed with the `suspended` badge (reuses the existing `active`/`suspended` vocabulary in `tenants.schema.ts`).

## Tasks

| ID | Specs | Route | Status | Commit |
|----|-------|-------|--------|--------|
| T1 | S1 (API side) | inline | done — GREEN 191/191, lint 0 | `14c51b0` (adviento-api) |
| T2 | S1 (package side, incl. release) | inline | done — GREEN 756/756 + build 0; published `0.2.0-alpha.55` (tag alpha, commit-first `d3fa792`) and pushed | `e1e04ba` + `d3fa792` (gas-admin-ui) |
| T3 | S1 (front side: bump + schemas) | inline | done — RED 1 / GREEN 327/330 (3 preexistentes landing) + build 0; pushed | `bf416cf` (tinya-adviento) |
| T4 | S2 | inline | done — RED 1 / GREEN 194/194, lint 0 | `98e80f7` (adviento-api) |
| T5 | S3 | inline | done — RED 3 / GREEN: front 326/329 (3 preexistentes landing) + build 0, API 202/202 + lint 0 | `0e49581` (front) → `87021fd` (adviento-api) |
| T6 | S4 | inline | done — API RED→GREEN 200/200 + front mock parity 36/36 | `1a1f16b` (adviento-api) + `3c32a23` (tinya-adviento) |
| T7 | S5 | inline | done — characterization GREEN 198/198, lint 0 (claim disproved, behavior pinned) | `7c6288b` (adviento-api) |
| T8 | S6 | inline | done — RED: API 3 + front 1 / GREEN: API 206/206 + lint 0, front 327/330 (3 preexistentes landing) + build 0; pushed | `0c874b9` (adviento-api) + `9e002f4` (tinya-adviento) |
| T9 | S7 | delegated (3 parallel writers, one per repo) | done — API RED→GREEN 206/206 + lint 0; package RED 8 → GREEN 767/767 + build 0; front RED 28 → GREEN 327/330 (3 preexistentes landing) + build 0; published `0.2.0-alpha.56` (tag alpha, commit-first `d6ea4d9`); pushed | `f55356b` (adviento-api) + `e657759` + `d6ea4d9` (gas-admin-ui) + front commits below |
| T10 | S8 | delegated (2 parallel writers, API + front) | done — API RED 12 → GREEN 222/222 + lint 0; front RED → GREEN 333/336 (3 preexistentes landing, +1 parent seam fix in orchestrators.spec) + build 0; package untouched; RDD review **approved** (acknowledged, authority burned) incl. 1 bounded correction; pushed | `585e049` (adviento-api) + `5c53746` + `6aec86b` (tinya-adviento) |
| T11 | S9 | delegated (2 parallel writers, API + front) | done — API RED 4/9 → GREEN 231/231 + lint 0; front RED → GREEN 342/345 (3 preexistentes landing) + build 0; package untouched; pushed | `65168d6` (adviento-api) + `e662cc0` (tinya-adviento) |

## Log

L1 — User request verbatim:
> 15 inconsistencias/malas prácticas REST, las más duras:
> - DELETE /super/tenants/:key muerto por construcción: devuelve 409 siempre porque todo tenant nace con campaña y no hay endpoint para borrar campañas — pero el front igual ofrece el botón de borrar.
> - PUT con semántica de PATCH en todo el API (merge profundo); cero PATCH en el proyecto.
> - Tres formas de lista distintas: {items,nextCursor,total} (solo tenants), arrays crudos, y objeto agregado (dashboard).
> - Mismo verbo, tres significados: users = hard delete, super-admins = soft delete (active:false), tenant = hard bloqueado.
> - Creación de usuarios vía POST /auth/register (namespace de auth para CRUD de entidades), y POST /auth/login devuelve 201.
> - status draft forzado en el primer guardado, dos stores de nombre nunca sincronizados, superadmin con limit(1) arbitrario, uid redundante whitelisted en el DTO.  vamos con las correcciones y usar el patch

L2 — Open product decisions (asked one at a time, before T8–T11): S6 tenant deletion redesign (cascade delete is destructive and irreversible — explicit consent required), S7 list shape unification (cursor everywhere vs arrays everywhere), S8 delete semantics (which resource gets hard vs soft), S9 name sync (options A–D from the earlier analysis).

L3 — 2026-12-16, T7 verification evidence: the S5 premise ("superadmin sin tenantId → limit(1) arbitrario") was disproved against current code. `src/admin/admin-campaign.helper.ts:16-43` resolves `requestedTenantId ?? user.tenantId` (superadmin) / `user.tenantId` (admin, param ignored), throws 400 `tenantId is required` before any query, added by commit `7295586`. Front sends `?tenantId=` through `provideGasAdmin({ scope: { provider: appScopeHandle, attach: 'query' } })` (`src/app/app.config.ts:60`) for the six schemas with `scope: 'tenant'`. Delivered instead as characterization tests in `admin-campaign.helper.spec.ts` (4 pins); no behavior change needed.

L4 — 2026-12-16, T5 done both sides. Front `0e49581`: `hiddenOn: 'always'` on `super-admins.uid` and `tenants.id` (RED 1 in schemas.spec → GREEN 326/329, 3 pre-existing landing failures, build 0). API `87021fd`: `uid`/`id` removed from `UpdateSuperAdminDto`/`UpdateTenantDto`, new `identity-key.rejected.probe.spec.ts` (RED 2 → GREEN), S11c pipe characterization inverted from "accepts the redundant record key" to "rejects" (those two tests pinned the hack and now pin the fix; GREEN 202/202, lint 0). Deploy order constraint: front must ship before the API or edits 400 on old front builds. Engram mirror still pending (`foreign-project`).

L5 — 2026-12-16, release + T3. User consented to publish + push of all three repos. Findings: npm already had `0.2.0-alpha.54` (published by the user at 13:19 local from `144103d`, WITHOUT `updateMethod` — verified by grepping the published tarball), so the release needed the next number. Followed the repo convention: bump `projects/gas-admin-ui/package.json` first (`chore(release)` `d3fa792`, commit-first so npm records gitHead), build, `npm publish --tag alpha` from `dist/gas-admin-ui` (publishing from the repo root fails: npm parses `dist/...` as a git spec) → `0.2.0-alpha.55` live (registry propagation took ~20 min; npm's cached packument made an immediate `npm install` fail with ETARGET — `--prefer-online` fixed it). Pushed all three branches (`feat/user-registration-phone-login` new, `feat/multitenant-scope` fast-forward, `feat/migracion-angular` new). T3 `bf416cf`: bump to `^0.2.0-alpha.55`, `updateMethod: 'PATCH'` on the five schemas with an `update` endpoint (campaign/days/users/super-admins/tenants — verified only those five declare `update:`), RED 1 → GREEN 327/330 (3 pre-existing landing failures) + build 0; the exact-shape users endpoint test gained `updateMethod: 'PATCH'`. Pushed with the same consent. Both assesses `medium/under_budget`. `docs/rest-contract.md` updated: §1.3, §2.1/2.2/2.6/2.7/2.8 rows, and resolution notes on §3.1 (PUT deprecated), §3.6 (login 200), §3.7 (login statuses aligned, error envelope still open), §3.9 (status trap), §3.12 (identity fields gone).

L6 — 2026-12-16, S6 decided by the user ("Baja lógica (Recomendado)", with tenant admins still allowed in while suspended) and T8 done. API `0c874b9`: `deleteTenant` merge-writes `{ status: 'suspended' }` instead of the hard `docRef.delete()`, dropping the active-admin/campaign 409 guard and the cross-collection queries (404 and idempotency pinned, revert via `updateTenant` pinned); 4 new tests in `super-tenants.service.spec.ts`, GREEN 206/206 + lint 0. Front `9e002f4`: mock store flags `status: 'suspended'` instead of splicing, interceptor loses the 409 branch and `MSG_TENANT_CONFLICT`, the CRUD roundtrip test inverted from "refuses to delete with admins (AC-7.5)" to 204 + still-listed-as-suspended; GREEN 327/330 (3 pre-existing landing) + build 0. Reuses the existing `active`/`suspended` vocabulary already present in the tenants filter and badge column — no new status value introduced. Open copy issue (not in scope): the package's `removeRow` confirm still says "Esta acción no se puede deshacer." (false for a reversible soft delete, same pre-existing inaccuracy as super-admins) — fixing it needs a package change + release. `docs/rest-contract.md` §2.7/§3.2 updated. Next: S7.

L7 — 2026-12-16, S7 decided ("standard envelope, full scope" — user: "estandarizarla segun las buenas practicas de res no importa si el cambio es grande") and T9 done with 3 parallel writers, one per repo, disjoint surfaces, parent owning git. Contract: lists `200 { data, meta:{ total, nextCursor } }` with cursor pagination on all six list resources (limit keeps `listTenants` semantics), singleton get/create/update `{ data }`, delete 204, error envelope untouched. API `f55356b`: shared `src/common/envelope/` (`envelopeItem`/`envelopeList`/`paginate`), 6 list services gained `limit`/`cursor`, shape specs inverted; GREEN 206/206 + lint 0 (parent spot-checked). Package `e657759` + release `d6ea4d9`: unwrap reads `data`/`meta` first with legacy-shape fallback (dual-shape → deploy-order safe; fallback is scaffolding, not contract); GREEN 767/767 + build 0; published `0.2.0-alpha.56` (propagation ~2.5 min, `npm install --prefer-online` after a 150s wait). Front: bump `^0.2.0-alpha.56`, mock interceptor envelopes every success response, `app-scope-provider` reads `data`/`meta` with `null → undefined` normalization for `ScopePage`; RED 28 → GREEN 327/330 (3 pre-existing landing) + build 0 (parent spot-checked). Scope interpretation by both writers, documented: auth endpoints (`/auth/login`, `/auth/me`, `/auth/logout`, `/auth/register`), `apply-deadline`'s `{ updated }`, CSV export, and public routes stay raw — they are flows, not admin resource endpoints; raising them is a follow-up decision. Writer ops: the first package launch died on output-token truncation and was resumed in-session with a short-report instruction; `mem_save` `foreign-project` persists (local doc is the source of truth). Next: S8.

L8 — 2026-12-16, S8 decided (user: "reducirlos y manejar el tema status cuando es suspendido pero tambien deberia tener la opcion cuando realmente se quiere eliminar completamente… haz los cambios") and T10 done with 2 parallel writers. Design: `status: 'active'|'suspended'` is the single state on users and super-admins (boolean `active` gone from DTOs/responses/schemas/mocks; legacy docs read `active` by default, no migration script); `DELETE` = logical delete on all three resources; permanent deletion via `POST …/:key/actions/destroy` (front declares a genuine `type:'trigger'` action — the package's R3.12 derives the route, **no package change**); tenants soft-only (cascade stays rejected). API `585e049`: identity-resolution gates on `status === 'suspended'`, soft DELETEs write suspended (+ revoke tokens for super-admins), destroy routes delete doc + Auth user for super-admins (doc id IS the auth uid) but document-only for client users (register creates a random-hex Firestore doc with **no Firebase Auth user** behind it — key discovery); `UpdateSuperAdminDto.active` → validated `status`; GREEN 222/222 + lint 0 (parent spot-checked). Front `5c53746`: schemas on the tenants vocabulary + destroy trigger on both, mock soft-DELETE/destroy routes, suspended-login parity (mock previously checked only `revokedUids`), seeds on status; parent seam fix: `orchestrators.spec.ts` role loop now pins the suspended seed's rejection (out of writer surface); GREEN 333/336 (3 pre-existing landing) + build 0. Residual cleanup: dead `active?: boolean` removed from `MockUserRecord`. Deploy order: front before API (old builds sending `active` get 400). `docs/rest-contract.md` §3.4 updated. Next: S9.

L9 — 2026-12-16, native RDD review of the T10/S8 candidate (lenses risk+reliability). First attempt on the accumulated base-diff `89ced83` (148 paths / 6306 lines) failed at preflight with `lens_context_budget_exceeded` — no authority created, terminal; remedy per native cause: split into smaller candidates. Re-ran assess with `--base-ref 66e6289` (T10 slice alone: 14 paths / 304 lines, `high/hot_path auth`), consent relayed and granted by the user for the new target (lineage `review-ab82e645f041a88b`). Refuter found 1 candidate-caused CRITICAL (**R3-1**: `suspendClient` only flagged the clients row `status: 'suspended'` and never added the id to `revokedUids` — auth resolves from `MOCK_AUTH_USERS`, so issued sessions stayed alive and credentials could log in again, breaking the S8 suspended-login parity; `clients` is a `.map()` copy, so the row mutation never reaches the auth store). One bounded correction (budget 152, forecast 30): RED test pinning session-death + re-login block, then `suspendClient` mirrors `deactivateSuperAdmin` with `revokedUids.add(id)` + comment update → GREEN **334/337** (3 pre-existing landing) + build 0, committed `6aec86b`. Targeted validator → **approved**; advisory **R3-2** (WARNING, informational): the original logical-delete test asserted only 204 + listed-suspended, never the auth block — covered by the correction's new test. Acknowledge executed, **authority burned** (`gentle-ai.review-acknowledged/v1`); reviewed boundary now `6aec86b`. Next: S9.

L10 — 2026-12-16, S9 decided ("Sync bidireccional (Recomendado)") and T11 done with 2 parallel writers. Contract: `tenants.name` ↔ `campaigns.config.negocio.nombre` sync on each write (last write wins, one propagation per request, no loops); only `nombre` syncs; best-effort with silent skip when the counterpart is missing (legacy campaign without `tenantId`, tenant without campaign). API `65168d6`: `updateTenant` deep-sets `config.negocio.nombre` via the `resolveTenantCampaign` query pattern, `updateCurrentCampaign` writes `tenants/{tenantId}.name` from the MERGED config (works for `{ config }` and direct-config bodies); RED 4/9 → GREEN 231/231 + lint 0 (parent spot-checked). Front `e662cc0`: mock campaign gains `tenantId: 'tenant-estilo-norte'` (seed admin scope), both sync directions in the store, **plus the previously missing PATCH routes for `/admin/campaigns/current` and `/super/tenants/{key}`** (schemas declare `updateMethod: 'PATCH'` since T3 but the interceptor only had PUT — parity gap found by the writer's RED); 8 new HTTP-layer pins → GREEN 342/345 (3 pre-existing landing) + build 0 (parent spot-checked). `docs/rest-contract.md` §3.8 resolved. Feature complete: S1–S9 all decided and closed (T1–T11 done).
