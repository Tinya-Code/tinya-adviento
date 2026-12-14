# multitenant-scope

Migrar `tinya-adviento` al contrato multitenant del paquete `@tinya-code/gas-admin-ui`
como **contrato del paquete**, no parche de la app, y borrar los 6 parches app-side.

- **Ramas**: `tinya-adviento` → `feat/migracion-angular` (desde `c652e04`); `gas-admin-ui` → `feat/multitenant-scope` (desde `6b1debb`, contrato vigente en `0.2.0-alpha.44` publicado).
- **Runner**: `npx ng test` / `npx ng build` en tinya-adviento; `npm test` / `npx nest build` en adviento-api.
- **Estrategia de entrega**: `ask-on-risk` (default). RDD **on** en ambos repos; **off** en adviento-api.
- Consumo del paquete: `npm install @tinya-code/gas-admin-ui@^0.2.0-alpha.44` (ya instalado en `node_modules`, sin commitear).

## Specs

### S1 — `GET /super/tenants` con search/limit/cursor (adviento-api, RDD off)

El back extiende `SuperTenantsController` + `SuperTenantsService` para aceptar
`?search=&limit=&cursor=` en `GET /super/tenants`, devolver `{items, nextCursor, total}`
y mantener compatibilidad sin parámetros (devuelve todo). Test-first con specs
+`npx nest build`.

### S2 — Mock `GET super/tenants` en la app

`mock-admin-http.interceptor.ts` de `tinya-adviento` soporta `search`/`limit`/`cursor`
en el patrón `GET ['super', 'tenants']` (ya usa `rawPath.split('?')[0]`, así que el
`?tenantId=` del transporte no rompe el matching).

### S3 — ScopeProvider de la app (tinya-adviento)

- `provider.list(query, {cursor, limit})` llama a `GET /super/tenants?search=query&limit=...&cursor=...` (server-side; escala a miles).
- `provider.active()` leído/persistido en sessionStorage (`gas.admin.activeTenantId`, estilo `TenantContext` borrado).
- `provider.select(id)` cambia el scope vigente y persiste.

### S4 — `provideGasAdmin` con `scope: { provider, attach: 'query' }`

`app.config.ts` declara `scope: { provider, attach: 'query' }`; el motor adjunta
`?<id>Id=` a peticiones de recursos `scope: 'tenant'` y falla ruidoso sin scope activo.

### S5 — Schemas con `scope: 'tenant'` (reemplaza `requiresTenant`)

`campaign`, `days`, `coupons`, `redemptions`, `users` declaran `scope: 'tenant'` en su
schema; se borra `tenant-scoped.ts` y su import en `users.schema.ts`. `schemas.spec.ts`
se reescribe para comprobar `scope` en lugar de `requiresTenant`.

### S6 — Borrar los 6 parches app-side

Borrar: `tenant-scoped.ts`, `tenant-scope.interceptor.ts` (+spec), `tenant-aware-auth.ts`
(+spec), `TenantContext` (`core/tenant/` +spec), `business-selector.*` (+leakage probe),
`superadmin-topbar.*`.

### S7 — app.config.ts y rutas

Quitar `tenantScopeInterceptor` y `{ provide: AuthService, useClass: TenantAwareAuthService }` de `app.config.ts`.
Ruta `/super` deja de usar `SuperadminTopbarComponent` (el selector ahora es el de la sidebar).
`auth.schema.ts` declara `redirectAfterLogin` por rol (superadmin → `/super/…`, admin → `/admin/…`).

### S8 — Verificación (RDD on)

RED→GREEN + `npx ng test` + `npx ng build` + assess RDD (frontera tras `c652e04`).

## Tasks

| ID | S# | Route | Status | Commit |
| T1 | S1 | delegated-writer (explorar primero) | done | `0c2d3b1` — `GET /super/tenants` acepta `?search=&limit=&cursor=` y devuelve `{items, nextCursor, total}`; 77 tests + `npx nest build` verdes |
| T2 | S2 | inline | done | mock `GET ['super', 'tenants']` soporta `search`/`limit`/`cursor`, retorna `{items, nextCursor, total}`; 310 tests + `ng build` verdes |
| T3 | S3 | inline | done | `AppScopeProvider`: `list()` llama a `GET /super/tenants?search=&limit=&cursor=`, `active()`/`select()` en sessionStorage; 6 tests + 316 totales verdes |
| T4 | S4 | inline | done | `bb0986a` + fix `ae30d2a` — `provideGasAdmin({ scope: { provider, attach: 'query' } })`; fix R2-DI-CONTEXT (handle + factory `SCOPE_PROVIDER`), test `app.config.spec.ts` RED→GREEN |
| T5 | S5 | inline | done | `bb0986a` — 5 schemas `requiresTenant` → `scope: 'tenant'` |
| T6 | S6 | inline | done | `bb0986a` — borrados los 6 parches app-side; `/super` sin `SuperadminTopbarComponent` |
| T7 | S7 | inline | done | `bb0986a` — `redirectAfterLogin` por rol (superadmin → `/super/dashboard`, admin → `/admin/dashboard`) |
| T8 | S8 | inline | done | `ae30d2a`+`84230b9`+`daa4008` — RED→GREEN (R2-DI-CONTEXT, R3-SCOPE-BEARER); 303 tests + `ng build` verdes; assess `8b3e6754..84230b9` → `high_risk` review `review-3fc69c3f2818aff2` **aprobada/burned**; assess `daa4008` → `passive` |

## Log

L1 — Migrar `tinya-adviento` al contrato multitenant del paquete `@tinya-code/gas-admin-ui`
como contrato del paquete (no parche de la app), con selector de Negocio buscable arriba
de la sidebar, y borrar los 6 parches app-side; extender `adviento-api` para
`?search=&limit=&cursor=` en `GET /super/tenants` y actualizar el mock de la app.
Decisión de usuario: publicar alpha nueva `0.2.0-alpha.44` y consumirla; búsqueda
server-side extendiendo `adviento-api`.
L2 (2026-12-13) — T2-T7 GREEN en `bb0986a` (26 archivos, +339/−558): mock con
`search`/`limit`/`cursor`, `AppScopeProvider` + `RouteContext.query`, 5 schemas con
`scope: 'tenant'`, borrado de los 6 parches, `/super` sin topbar propia,
`redirectAfterLogin` por rol. Verificado: 301 tests + `ng build` verdes.
Assess `bb0986a` → `high_risk` (`hot_path: auth`), `review_due: true`.

L3 (2026-12-13) — Review `review-69c647d99548b53b` (risk/readability/reliability)
→ refuter → `correction_required` con hallazgo CRITICAL `R2-DI-CONTEXT`:
`new AppScopeProvider()` en `app.config.ts:54` corre al cargar el módulo, fuera de
contexto de inyección → NG0203 (confirmado por test RED `app.config.spec.ts`).
El plan `--correction-lines` no llegó a enviarse: un archivo untracked disparó el
gate `intended_untracked_selection_required` y ruteó a un START fresco.

L4 (2026-12-13) — Review nueva `review-067e59c917d087b6` (workspace, medium, lente
`review-reliability`) **aprobada** y acknowledge ejecutado (`authority: burned`).
2 findings advisory/informativos, no bloquean ni reabren: `R3-COVERAGE-DEFER`
(WARNING) y `R3-MODULE-CACHE` (SUGGESTION), ambos en `app.config.spec.ts:9`.

L5 (2026-12-14) — Fix R2-DI-CONTEXT en `ae30d2a` (diseño B2): handle delegador
`appScopeHandle` + `attachAppScopeProvider()`/`resolveScopeProvider()` en
`app-scope-provider.ts`, y factory posterior de `SCOPE_PROVIDER` en `app.config.ts`
("later registration wins") que adjunta la instancia real dentro de contexto de
inyección. RED→GREEN: test `app.config.spec.ts` (con timeout 30 s por contención
de suite); 302 tests + `ng build` verdes. Incluye pin `0.2.0-alpha.44`.
Pendiente como commit de seguimiento: `AppScopeProvider.list()` usa `HttpClient`
crudo **sin Bearer** → el mock devuelve 401 en `/super/*` y el back tiene
`@UseGuards(SessionAuthGuard, RolesGuard) @Roles('superadmin')`; corregir con
`AuthService` + header `Authorization`.
L6 (2026-12-14) — Assess `8b3e6754..c8c37d1` → `high_risk` (`hot_path: auth`),
`review_due: true`. Review `review-3fc69c3f2818aff2` (29 archivos / 1010 líneas,
lentes `risk` + `reliability`, consentimiento `granted`) → refuter →
`correction_required` con fix acotado a `R3-SCOPE-BEARER` (BLOCKER, budget 200).
RED→GREEN: `list()` ahora adjunta `Authorization: Bearer` vía `AuthService`
(commit `84230b9`, 30 líneas); 303 tests + `ng build` verdes. Validación dirigida
→ **aprobada**, acknowledge ejecutado (`authority: burned`).

8 findings advisory/informativos quedan como trabajo posterior (no bloquean ni
reabren): `R1-CANACCESS-GATE-REMOVED` y `R1-SCOPE-NO-AUTH-HEADER` (ya resuelto
por `84230b9`), `R1-CLIENT-CONTROLLED-TENANT-ID` (pre-existente), 
`R1-LEAKAGE-PROBE-COVERAGE-LOST`, `R3-S4-UNTESTED`, `R3-MOCK-PAGING`,
`R3-SCOPE-LABEL`, `R3-REDIRECT-UNTESTED`.
