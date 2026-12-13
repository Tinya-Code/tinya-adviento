# Users schema — client accounts (list + create) for the admin shell

Objective: a `users` resource in the admin engine so an `admin` can create client accounts
(`role: 'usuario'`) and see the ones that exist; visible to the superadmin only while a
`Negocio` is active (same mechanism as `campaign`/`days`/`coupons`/`redemptions`).
Branches: front `feat/migracion-angular`, API `feat/user-registration-phone-login`.
Delivery: **ask-on-risk** (default; ask once for the chain strategy if the forecast passes
400 authored lines). Push/PR = owner's decision, ordinary repository policy.
Test runners: front `npx ng test` + `npx ng build`; API `npm test` + `npx nest build`.

## Specs

S1 — Front: new `users` resource schema.
- New `src/app/schemas/users.schema.ts`, registered in `src/app/schemas/registry.ts`.
- `id: 'users'`, `label: 'Usuario'`, `labelPlural: 'Usuarios'`, `kind: 'collection'`.
- Visibility — owner verbatim: "esto solo es a nivel de admin  no de super admins asi que la
  vista no esta taria en super admin solo cuando entre al tennat si". Implemented with the
  existing app-level flag `access: { requiresTenant: true }` (same as `campaign`, `days`,
  `coupons`, `redemptions`): a normal `admin` always sees it; a `superadmin` sees it only while
  `TenantContext.activeId()` is set, i.e. after entering a tenant. It is NOT one of the
  superadmin's own views (`tenants`, `super-admins` keep `roles: ['superadmin']`).
- `uiViews`: `list` (path `''`) and `create` (path `'new'`) only — there is no update or
  delete endpoint for clients, so no `edit` view.
- `endpoint`: `list: '/admin/users'`, `create: '/auth/register'` (the existing endpoint,
  already guarded `@Roles('admin','superadmin')`).
- `keyField: 'id'`, `titleField: 'name'`, `search: ['name', 'phone']`.
- `listColumns`: Nombre, Teléfono, Estado (`active`, boolean).
- `fields`: exactly the `RegisterDto` payload — `name` (text, required) and `phone` (text,
  required). DTO doc verbatim: "Solo nombre y teléfono, sin email ni contraseña."
- `src/app/schemas/schemas.spec.ts` asserts the exact `requiresTenant` set
  ("declares requiresTenant on exactly campaign, days, coupons, redemptions (S2)") → updated
  to include `users`.

S2 — API: `GET /admin/users` (the missing list endpoint).
- New `AdminUsersController` at `admin/users` + `AdminUsersService`, registered in `AdminModule`.
- Decorators mirror the other admin controllers: `@UseFilters(AdminExceptionFilter)`,
  `@UseGuards(SessionAuthGuard, RolesGuard)`, `@Roles('admin','superadmin')`,
  `@UseInterceptors(RenewedTokenInterceptor)`.
- Returns client accounts only (`role == 'usuario'` in Firestore `users`), shaped
  `{ id, name, phone, role, active }`, sorted by `name` so the list is deterministic.
- `@Query('tenantId')` is accepted and ignored: `AuthService.register()` writes no
  `tenantId`, so clients are global today and there is nothing to scope. The front's
  `tenantScopeInterceptor` appends that param for `requiresTenant` resources.
- Tests RED→GREEN.

S3 — Mock parity (front, `environment.useMocks`).
- `MockAdminStore`: client rows seeded from `json/auth/users.json` filtered to
  `role === 'usuario'`, plus a `registerUser(name, phone)` that appends the same shape the
  API returns.
- `mock-admin-http.interceptor`: serve `GET /admin/users` and `POST /auth/register`,
  the latter gated to `admin`/`superadmin` (parity with the API's `@Roles`, which the
  interceptor's `gate()` currently lets through because its root is `auth`).
- Tests RED→GREEN in `mock-admin-http.spec.ts`.

S4 — Verification.
- API: `npm test` + `npx nest build`.
- Front: `npx ng test` + `npx ng build`.
- Risk line closes every code change.

## Tasks

| ID | S# | Route | Status | Evidence |
|----|----|-------|--------|---------|
| T1 | S2 | inline | **GREEN** | `adviento-api` `67efe13` — 6 specs nuevos, suite 71/71 + `npx nest build` OK |
| T2 | S1 | inline | **GREEN** | `tinya-adviento` `2cf1e07` — schema + registry + `schemas.spec` |
| T3 | S3 | inline | **GREEN** | `tinya-adviento` `2cf1e07` — store + interceptor + 3 specs nuevos |
| T4 | S1-S4 | inline | **GREEN** | 310/310 + `npx ng build` OK; review nativo `review-00fa35c7ad995d3c` **approved** y quemado (`gentle-ai.review-acknowledged/v1`), lenses `risk,reliability` |

## Log

L1 — Solicitud original de esta sesión (verbatim): "si vas a crear un nuevo schema destina a la
creacion de usuarios y esto solo es a nivel de admin  no de super admins asi que la vista no esta
taria en super admin solo cuando entre al tennat si ,"

L2 — Pregunta de alcance respondida por el usuario: elegió **"Alta + listado"** (frente a "Solo
alta"), sabiendo que "Requiere agregar un GET de usuarios en adviento-api (controller + service +
DTO + tests) y su implementación en el mock".

L3 — Contexto verificado antes de implementar: no existe ningún endpoint de listado de usuarios
(controllers: `auth`, `super/tenants`, `super/admins`, `admin/campaigns/current*`,
`admin/dashboard`, `campaigns`, `coupons`); `POST /auth/register` ya existe y crea
`role: 'usuario'` con `name`+`phone` devolviendo `{ id, email, name, role }`; el sidebar es el
mismo componente en `/admin` y `/super` (`app.routes.ts:77,86`) por lo que la distinción de shell
se hace con `access.requiresTenant` vía `TenantAwareAuthService.canAccess`; el
`tenantScopeInterceptor` agrega `?tenantId=` a los endpoints de schemas `requiresTenant`;
`form-view.ts:1070` vuelve al listado tras crear; `resourceRoutes()` genera una ruta por
`uiViews` y `validateComposition` no exige vista `list`.

L4 — Implementación (esta sesión): T1 API RED (`Cannot find module './admin-users.service.js'`)
→ GREEN; corregido el mock de test (Firestore `data` es función, no objeto); 71/71 + `nest build`.
T2 front RED (TS7006 por el import faltante) → GREEN: `users.schema.ts` + registry + specs;
307/307. T3 front RED (3 specs nuevos fallan por 404) → GREEN: `MockAdminStore.listUsers` /
`registerUser`, rutas `GET /admin/users` y `POST /auth/register`, y `gate()` extendido a
`auth/register` con `['admin','superadmin']`; 310/307 → 310/310 + `ng build`.

L5 — Commits: `adviento-api` `0e7d93b chore(repo): import existing project skeleton` (56 archivos
que estaban sin trackear, elegido por el usuario: "Skeleton + feature en 2 commits") +
`67efe13 feat(users)`. `tinya-adviento` `2cf1e07 feat(users): admin resource for client accounts`.
Assess RDD sobre `2cf1e07` → `risk: high`, `review_due: true` (`high_risk`).

L6 — Review nativo (esta sesión): el consentimiento v3 (`risk_level: high`, 8 archivos, 355
líneas, evidencia `authentication in src/app/data/mocks/mock-auth.seed.ts`) fue concedido por el
usuario ("Revisar este cambio"). START sobre el candidate `3e3f764` → lineage
`review-00fa35c7ad995d3c`, lenses `review-risk` + `review-reliability` (grupo concurrente).
Resultado: **approved** en el evento final admitido; `review-risk` sin findings,
`review-reliability` con 4 advisories informativos (ninguno bloquea). Acknowledge exacto →
`gentle-ai.review-acknowledged/v1`, `authority: "burned"`.

Advisories del review (trabajo posterior, no bloquean):
- `R3-REGISTER-NO-VALIDATION` (WARNING): el mock `registerUser` no valida `name`/`phone` vacíos.
- `R3-PHONE-FIELD-TYPE-MISMATCH` (WARNING): el spec del doc dice `phone (text, required)` pero el
  código y el test usan `type: 'phone'`.
- `R3-LOCALE-SORT-NONDETERMINISM` (SUGGESTION): `localeCompare` sin locale explícito en
  `listUsers` del mock.
- `R3-USERS-ROUTE-AUTH-UNTESTED` (SUGGESTION): `GET /admin/users` no tiene aserción directa de
  auth anónima/customer (su protección es el gate raíz `admin` preexistente).

## Risk lines

- **adviento-api `0e7d93b chore(repo)`**: sólo importa archivos preexistentes, sin cambio de
  comportamiento. **Risk: none**.
- **adviento-api `67efe13 feat(users)`**: endpoint de lectura nuevo cableado en `AdminModule`
  (archivo compartido con los controladores existentes) con los guards ya existentes.
  **Risk: none** (los guards no se modifican; 6 specs nuevos los cubren).
- **tinya-adviento `2cf1e07 feat(users)`**: agrega un schema al catálogo compartido y cambia la
  estructura de `gate()` en la capa mock, que decide qué rol puede crear cuentas.
  **Risk: item 2** (permisos: el gate de `POST /auth/register`; 3 specs nuevos lo cubren).
