# Tenant scoping & coupon authorization

Objective: every client user is born belonging to exactly one tenant; every tenant-scoped read/write is constrained by the caller's tenant (superadmin cross-tenant only explicit); coupon read/redeem is bound to the owning client. Browser repro of the calendar fix recorded as evidence; package tenant corrections only where evidence shows a real gap.
Branches: `adviento-api` `feat/user-registration-phone-login` (T1, T2), `tinya-adviento` `feat/migracion-angular` (T4 if needed), `gas-admin-ui` `feat/multitenant-scope` (T3 if needed).
Delivery: work-unit commits per repo; push/PR user-owned.
Test runner: API `npm test` / `npx nest build`; front `npx ng test --watch=false` / `npx ng build`; package `npx ng test` / `npx ng build`.

## Specs

S1 — New client users are born with the business: `register()` writes `tenantId` taken from the registering admin's session into the `users/{uid}` document, so scoping works from creation.

S2 — Existing users without tenant are out of scope: user will delete them himself ("los existentes sin tennat olvidalo lo voy a borrar"). No backfill/migration.

S3 — Coupon authorization: `POST /coupons/:code/redeem` and the coupon read endpoints are bound to the owning client (`caller.id`) and tenant-consistent — an authenticated session can no longer read or redeem a coupon that is not its own ("resuelve el otro problema del cupon , haslo con criterio se supone que es un tennat").

S4 — `GET /admin/users` honors tenant scoping: a normal admin sees only users of their own session tenant; a superadmin may scope explicitly with `?tenantId=` (already sent by the front) or list all when omitted. `PUT`/`DELETE /admin/users/:id` refuse to act outside the caller's tenant.

S5 — Audit-driven fixes ("haz una auditoria y resuelvela con criterio real segun como se manejaría o se debería manejar" / "revisa la api en busca de incosistencias correpondiente a una estructura no perfecta para un tenant"): deliver the prioritized inconsistency list (P1/P2/P3 from the exploration) and fix the P1s in this feature.

S6 — Package corrections where evidence shows a real gap ("tendrias que hacer coreciones en el paquete para eso por que ahora maneja creo deficientemente el tenant"): any change to `gas-admin-ui` must be justified by a concrete path:line defect; owner WIP files stay untouched.

S7 — Calendar redirect after client login ("iniciando secion como usuario no me deja entrar al calendario"): ALREADY FIXED in `dd656b0` and reproduced in a real browser this session — login → `FINAL_URL http://localhost:4200/c/aviento/calendario`, calendar rendered, `session_token` present, 0 console errors. No further work unless a new failure is reported.

S8 — Switcher label shows the business NAME, not the raw tenant id ("Label del switcher muestra el tenantId crudo en vez del nombre del negocio"): the owner's scope option label resolves to the tenant's `name`. Source of truth: `tenants/{tenantId}.name`, delivered to the front through the auth responses (`login`, `/auth/me`) as `tenantName` for admin sessions; front falls back to the id only when absent (pre-existing admin docs).

S9 — Client route guard validates the session against the API ("Guard del front acepta cualquier session_token no vacío sin validar contra la API"): `public-auth.guard` must confirm a non-empty `session_token` with `GET /auth/me` (Bearer) before allowing `/c/**` routes; invalid/expired → clear `session_token` and redirect to the campaign home. Admin sessions already validated by `AuthService.restore()` keep passing without an extra trip. Mock mode (`environment.useMocks`) keeps the local check — no backend to ask.

S10 — Legacy tenant-less users leave the global list ("Usuarios legacy sin tenant siguen visibles en el listado global del superadmin"): `listUsers` excludes rows with no `tenantId` from results; the owner deletes the rows themselves (S2), they are not tenant data and must not show as such.

S11 — Remaining audit items, fixed with real criteria ("Pendientes de la auditoría sin decisión ... dale correccion a esos"):
  - S11a `openDay` enforces caller-tenant vs campaign-tenant: when both the session and the campaign carry a `tenantId` and they differ, the campaign is invisible (404, no existence leak). Caller without tenant (legacy, transitional) and superadmin are not blocked.
  - S11b `openedDays` on the public read: `GET /public/campaigns/:slug` accepts an optional session (custom optional-auth resolution) and returns that client's opened days; the front sends its `session_token` when present. Without a session the response keeps `openedDays: []`.
  - S11c `ValidationPipe({ whitelist: true })` gains `forbidNonWhitelisted: true`: unknown properties are rejected with 400 instead of silently stripped (contract drift fails loud).
  - S11d `CampaignConfig` typing is consistent with runtime reality: the service defends against a missing `config` (`config?.`) while at least one path dereferences it unguarded (`campaigns.service.ts:131`); make the type and every use agree (config optional + guarded, or defaulted at read).

S12 — Edit form loads its record ("en la edicion del usuario me aprece esto No se pudo cargar el registro"): the users resource had no `get` endpoint on either side — form-view `load()` resolved `withKey(undefined, key)` to `undefined` and errored. Fixed: API serves `GET /admin/users/:key` (404 missing / 403 cross-tenant via `assertCanManage`) and the schema declares `get: '/admin/users/{key}'`. Phone updates were never blocked (`UpdateAdminUserDto` accepts `phone`, digits-only); the load failed before save was reachable.

## Tasks

- T1 (S1, S4) API: `register()` writes session `tenantId`; `listUsers` filters by session tenant (superadmin explicit `?tenantId=`); `updateUser`/`deleteUser` ownership check. Route: inline, RED→GREEN. **DONE** — commit `2e75fc0` (API), 114→ tests green + build. Risk: item 3.
- T2 (S3) API: coupon `redeem`/read bound to `caller.id` (+ tenant consistency on client coupon endpoints). Route: inline, RED→GREEN. **DONE** — commit `4116cb9` (API), 117 tests green + build. Risk: item 3.
- T3 (S6) Front scope: `AppScopeProvider` pins a normal admin's scope to their session tenant (switcher is superadmin-only; without this every `scope:'tenant'` request failed loud). Package needed NO change — mechanism is sound, gap was app-level. Route: inline, RED→GREEN. **DONE** — commit `2df905b` (front), 322 tests green + build. Risk: item 2.
- T4 (S5) Deliver audit findings report to user (no code). Route: inline. **DONE** — report delivered in-chat.
- T5 (S8) Label: API enriches admin auth responses with `tenantName`; front `AppScopeProvider` uses it as the owner's option label. Route: inline, RED→GREEN. **DONE** — API `bb9abde`, front `87cd84e`; API 140 tests (batch) + front 15 tests in spec + full suites green. Risk: item 3 (auth response shape + scope UI label).
- T6 (S9) Front guard: `public-auth.guard` validates `session_token` via `GET /auth/me`, clears and redirects on failure. Route: inline, RED→GREEN. **DONE** — front `0980a27`; 6 guard tests RED→GREEN, orchestrators spec adapted (async guard, INTENTIONAL). Decision: network failure keeps the token (no proof of invalidity); mock mode keeps local check; admin passes without extra trip. Risk: item 2 (session/auth gate).
- T7 (S10) API: `listUsers` excludes tenant-less legacy rows. Route: inline, RED→GREEN. **DONE** — commit `bb9abde` (with T5/T8/T10/T11 batch), 140 tests green + build. Risk: item 3 (global list output changes).
- T8 (S11a) API: `openDay` 404 on caller/campaign tenant mismatch. Route: inline, RED→GREEN. **DONE** — commit `bb9abde`, controller passes full caller. Risk: item 3 (write contract on openDay).
- T9 (S11b) API+front: optional session on `GET /public/campaigns/:slug` serving `openedDays`; front sends Bearer when present. Route: inline, RED→GREEN. **DONE** — API `64d2e38` (OptionalSessionGuard + controller), front `af2488e` (getBySlug → sessionHeaders). API 147 tests + build exit 0; front spec RED→GREEN. Risk: item 3 (public read contract now carries identity).
- T10 (S11c) API: `forbidNonWhitelisted: true` on the global ValidationPipe. Route: inline, RED→GREEN. **DONE** — commit `bb9abde` (extracted `common/validation/global-validation.pipe.ts`). Risk: item 3 (request contract: 400 instead of strip).
- T11 (S11d) API: `CampaignConfig` typing consistency in `campaigns.service.ts`. Route: inline, RED→GREEN. **DONE** — commit `bb9abde` (optional types + sanitize defaults + 400 on missing fechaInicio) + ripple fix `4aff734` (mergeCampaignUpdate/applyDeadline/seed accept optional config; nest build exit 0). Risk: item 3 (response shape of public campaign normalized).
- T12 (S12) Edit-form bug: API `GET /admin/users/:key` + schema `get`. Route: inline, RED→GREEN. **DONE** — commits API `46119f3`, front `b8a0926`; API 122 tests + build, front 322 + build; route verified live (401 unauthenticated, was 404); API server restarted with new build. Risk: none (additive).

## Log

L1 (2026-12-14, verbatim): "los existentes sin tennat olvidalo lo voy a borrar , desde ahora ya nacen con el negocio tambien resuelve el otro problema del cupon , haslo con criterio se supone que es un tennat asi que has una auditoria y resuelvela con crieerio real segun como se manjaria o se debri de manejar y tendrias que hacer coreciones en el paquete para eso por que ahora maneja creo deficientemente el tennat , ademas resuelve el otro problema de que iniciando secion como usuario no me deja entrar al calendario que no es el panel admistrativo . corrige esa parte . tambien revisa la api en busca de incosistencias correpondiente a una estructura no perfecta ara un tennat"

L2 (2026-12-14): Browser repro of S7 PASSED against the running `ng serve`: START `/c/aviento` → modal → phone `924932128` → `FINAL_URL /c/aviento/calendario`, body shows "Calendario de Adviento … 24 días", `session_token` set, `CONSOLE_ERRORS []`. Scratch removed.

L3 (2026-12-14): Explorer findings (path:line): `auth.service.ts:112-131` register writes no `tenantId`; `admin-users.controller.ts:42` `listUsers(@Query('tenantId') _tenantId?)` ignores it; `admin-users.service.ts:50-96` update/delete no ownership; `coupons.service.ts:49-88` redeem no ownership check, `:17-32` getByCode unconstrained; `campaigns.service.ts:148` coupon `tenantId` written from campaign; `api.service.ts:393-407` package `withScopeAttach` appends `?tenantId=` correctly but session has no tenant (`auth.service.ts:35-43` package `SessionUser` lacks `tenantId`); no remaining calendar bounce path except `campaign-live.guard.ts:29-31` (by design, campaign is live).

L4 (2026-12-15): T1–T3 implemented test-first (RED observed per unit: T1 16 failures/4 files, T2 3 failures, T3 3 failures). Premises verified before delivery: admin docs carry `tenantId` (`super-admins.service.ts:85`), sessions copy it (`session.service.ts:42`), spoofed query ignored for normal admins (tested), `scopedPrefixes()` includes `/auth/register` so superadmin create sends explicit `?tenantId=`. Staff redemption confirmed on tenant-scoped admin routes (`dashboard.schema.ts:33`), so client endpoints are owner-only. User confirmed model: superadmin = supervisor, admin = business owner, users belong to the business.

L5 (2026-12-15, verbatim): "osea el superadmin es un desarrollado el solo es supervisor nada mas . el admin es el dueño de negocio el tiene o representa al tenant no? entonces cada admin puede crear usuarios que esto solo pertenencen al negocio no al superadmin ."

L6 (2026-12-15): Independent verifier (gentle-ai-verify) verdict **PASS, 0 blockers** on T1+T2+T3: API scratch @ `4116cb9` 26 files/117 passed + build 0 (baseline @ `380d94a` 100 passed + build 0); front scratch @ `2df905b` 48 files/322 passed + build 0 (baseline @ `dd656b0` 318 passed + build 0). RED/GREEN reproduced: T1 overlay 16 failed, T2 3 failed, T3 3 failed exactly on new tenant/ownership assertions. All changed existing assertions classified INTENTIONAL (S1/S3/S4 contract); superadmin/global paths behavior-identical. Invariants held: both workspaces byte-identical, no package.json/lock change, gas-admin-ui WIP untouched. Advisories: raw tenant id shown as scope label; legacy tenant-less user rows remain in superadmin global list (owner will delete them per S2); client coupon read/redeem now 403 for non-owners (staff use admin routes).

L7 (2026-12-15, verbatim): "Label del switcher muestra el tenantId crudo en vez del nombre del negocio. 2. Guard del front acepta cualquier session_token no vacío sin validar contra la API (severidad baja; endurecer si querés). 3. Usuarios legacy sin tenant siguen visibles en el listado global del superadmin — vos dijiste que los borrás (S2). 4. Pendientes de la auditoría sin decisión: openDay sin chequeo caller-tenant vs campaign-tenant (campaigns.service.ts), forbidNonWhitelisted, openedDays, typing de CampaignConfig.  dale correccion a esos"

L8 (2026-12-15, verbatim): "en la edicion del usuario me aprece esto No se pudo cargar el registro Revisa tu conexión e intenta de nuevo. . parece que los datos no coinciden o la api no esta habilitada para poder realizar cambios de numeros y demas del usuario"

L9 (2026-12-15): Edit-form bug diagnosed and fixed same session (T12): users schema had no `endpoint.get` (every other resource does) and the API had no `GET /admin/users/:key` — form-view `load()` → `withKey(undefined, key)` → `undefined` (api.service.ts:409-414) → error state. Create mode skipped load (form-view.ts:838-842), which is why register worked. `UpdateAdminUserDto` accepts `phone` (IsOptional/IsString, digits-normalized) — phone updates were never blocked, the load failed first. Verified live: `GET /api/v1/admin/users/probe-key` went 404 → 401 (route exists, guard active); global prefix is `api/v1` (main.ts:11). API server was running stale `node dist/main` under `nest start` — restarted via `npm run start`, Firebase re-initialized from `.env` environment credentials.

L10 (2026-12-15): Batch T5/T7/T8/T10/T11 → API `bb9abde` (140 tests), T9 API `64d2e38` (147 tests), T9 ripple fix `4aff734` (nest build exit 0 — first check had masked the exit code: `$?` after a pipe was head's status, 6 real TS errors in admin-campaign.service/seed.service from optional config). Front: T6 `0980a27`, T5 `87cd84e`, T9 `af2488e`, doc `697ed83`; suites 328/329 + build OK — the single failure (`landing.spec` expects 'Del 1 de diciembre al 24 de diciembre') is caused by a CONCURRENT edit to `landing-page.html` at 22:48 (removed the `rangoFechas` pill, changed step-card copy) that is not part of this work and was left untouched. API restarted with new code (background shell). RDD assess over `dd656b0..697ed83`: `high` / `review_due` (`hot_path` on public-auth.guard) → review lifecycle next.

## Status

OPEN REVIEW (2026-12-15): T5–T12 all code DONE (API `46119f3`,`bb9abde`,`64d2e38`,`4aff734`; front `b8a0926`,`0980a27`,`87cd84e`,`af2488e`,`697ed83`); suites API 147 + build exit 0, front 328/329 + build OK (1 failure = user's concurrent landing edit, see L10). RDD assess `high`/`review_due` over `dd656b0..697ed83` → native review pending. Concurrent WIP left untouched: `landing-page.html`. Earlier CLOSED record for T1–T4 stands (verifier PASS 0 blockers). Push/PR user-owned decisions pending.
