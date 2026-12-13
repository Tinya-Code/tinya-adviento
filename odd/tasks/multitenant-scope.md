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
| T4 | S4 | inline | pending | |
| T5 | S5 | inline | pending | |
| T6 | S6 | inline | pending | |
| T7 | S7 | inline | pending | |
| T8 | S8 | inline | pending | |

## Log

L1 — Migrar `tinya-adviento` al contrato multitenant del paquete `@tinya-code/gas-admin-ui`
como contrato del paquete (no parche de la app), con selector de Negocio buscable arriba
de la sidebar, y borrar los 6 parches app-side; extender `adviento-api` para
`?search=&limit=&cursor=` en `GET /super/tenants` y actualizar el mock de la app.
Decisión de usuario: publicar alpha nueva `0.2.0-alpha.44` y consumirla; búsqueda
server-side extendiendo `adviento-api`.
