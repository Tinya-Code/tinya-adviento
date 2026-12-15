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

## Tasks

- T1 (S1, S4) API: `register()` writes session `tenantId`; `listUsers` filters by session tenant (superadmin explicit `?tenantId=`); `updateUser`/`deleteUser` ownership check. Route: inline, RED→GREEN. **DONE** — commit `2e75fc0` (API), 114→ tests green + build. Risk: item 3.
- T2 (S3) API: coupon `redeem`/read bound to `caller.id` (+ tenant consistency on client coupon endpoints). Route: inline, RED→GREEN. **DONE** — commit `4116cb9` (API), 117 tests green + build. Risk: item 3.
- T3 (S6) Front scope: `AppScopeProvider` pins a normal admin's scope to their session tenant (switcher is superadmin-only; without this every `scope:'tenant'` request failed loud). Package needed NO change — mechanism is sound, gap was app-level. Route: inline, RED→GREEN. **DONE** — commit `2df905b` (front), 322 tests green + build. Risk: item 2.
- T4 (S5) Deliver audit findings report to user (no code). Route: inline. **DONE** — report delivered in-chat.

## Log

L1 (2026-12-14, verbatim): "los existentes sin tennat olvidalo lo voy a borrar , desde ahora ya nacen con el negocio tambien resuelve el otro problema del cupon , haslo con criterio se supone que es un tennat asi que has una auditoria y resuelvela con crieerio real segun como se manjaria o se debri de manejar y tendrias que hacer coreciones en el paquete para eso por que ahora maneja creo deficientemente el tennat , ademas resuelve el otro problema de que iniciando secion como usuario no me deja entrar al calendario que no es el panel admistrativo . corrige esa parte . tambien revisa la api en busca de incosistencias correpondiente a una estructura no perfecta ara un tennat"

L2 (2026-12-14): Browser repro of S7 PASSED against the running `ng serve`: START `/c/aviento` → modal → phone `924932128` → `FINAL_URL /c/aviento/calendario`, body shows "Calendario de Adviento … 24 días", `session_token` set, `CONSOLE_ERRORS []`. Scratch removed.

L3 (2026-12-14): Explorer findings (path:line): `auth.service.ts:112-131` register writes no `tenantId`; `admin-users.controller.ts:42` `listUsers(@Query('tenantId') _tenantId?)` ignores it; `admin-users.service.ts:50-96` update/delete no ownership; `coupons.service.ts:49-88` redeem no ownership check, `:17-32` getByCode unconstrained; `campaigns.service.ts:148` coupon `tenantId` written from campaign; `api.service.ts:393-407` package `withScopeAttach` appends `?tenantId=` correctly but session has no tenant (`auth.service.ts:35-43` package `SessionUser` lacks `tenantId`); no remaining calendar bounce path except `campaign-live.guard.ts:29-31` (by design, campaign is live).

L4 (2026-12-15): T1–T3 implemented test-first (RED observed per unit: T1 16 failures/4 files, T2 3 failures, T3 3 failures). Premises verified before delivery: admin docs carry `tenantId` (`super-admins.service.ts:85`), sessions copy it (`session.service.ts:42`), spoofed query ignored for normal admins (tested), `scopedPrefixes()` includes `/auth/register` so superadmin create sends explicit `?tenantId=`. Staff redemption confirmed on tenant-scoped admin routes (`dashboard.schema.ts:33`), so client endpoints are owner-only. User confirmed model: superadmin = supervisor, admin = business owner, users belong to the business.

L5 (2026-12-15, verbatim): "osea el superadmin es un desarrollado el solo es supervisor nada mas . el admin es el dueño de negocio el tiene o representa al tenant no? entonces cada admin puede crear usuarios que esto solo pertenencen al negocio no al superadmin ."

L6 (2026-12-15): Independent verifier (gentle-ai-verify) verdict **PASS, 0 blockers** on T1+T2+T3: API scratch @ `4116cb9` 26 files/117 passed + build 0 (baseline @ `380d94a` 100 passed + build 0); front scratch @ `2df905b` 48 files/322 passed + build 0 (baseline @ `dd656b0` 318 passed + build 0). RED/GREEN reproduced: T1 overlay 16 failed, T2 3 failed, T3 3 failed exactly on new tenant/ownership assertions. All changed existing assertions classified INTENTIONAL (S1/S3/S4 contract); superadmin/global paths behavior-identical. Invariants held: both workspaces byte-identical, no package.json/lock change, gas-admin-ui WIP untouched. Advisories: raw tenant id shown as scope label; legacy tenant-less user rows remain in superadmin global list (owner will delete them per S2); client coupon read/redeem now 403 for non-owners (staff use admin routes).

## Status

CLOSED (2026-12-15): T1 `2e75fc0` (API), T2 `4116cb9` (API), T3 `2df905b` (front), T4 report delivered. Verifier PASS 0 blockers. RDD front boundary `dd656b0`, last assess `medium/under_budget` over `dd656b0..3307310`. Push/PR user-owned decisions pending.
