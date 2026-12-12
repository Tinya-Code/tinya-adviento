# QR Redeem Widget — canje por escaneo en el dashboard admin

Objetivo: nuevo tipo de **widget** en el dashboard del admin que abre la cámara, escanea el QR del cliente y canjea el cupón enviando un objeto declarativo a la API; la API se acopla al flujo (endpoint admin de canje + el cambio de estado a "canjeado" también canjea); flujo exclusivo del panel administrativo protegido.

Repos/ramas: `gas-admin-ui` → `main`; `tinya-adviento` → `feat/migracion-angular`; `adviento-api` → repo sin commits (rama nueva si se commitea, staging selectivo de solo los archivos tocados).
Test runners: paquete `npx ng test gas-admin-ui` + `npx ng build gas-admin-ui`; app `npx ng test` + `npx ng build`; API `npm test` + `npx nest build`.
Delivery strategy: pendiente — pronóstico >400 líneas → preguntar cadena una vez antes del primer commit que supere el presupuesto (ask-on-risk).

## Specs

S1 — El escáner vive en el dashboard del admin (verbatim del usuario):
"en mi panel administrativo siempre hay un dasboard ahi viven los widllets entonces ahi seria el boton que abra la camara para el scaneo"
Aceptación: widget declarado en el schema del dashboard del admin (`tinya-adviento/src/app/schemas/dashboard.schema.ts`); al renderizar muestra un botón que abre la cámara.

S2 — Nuevo tipo de widget (verbatim):
"ese widllet seria declarado como un nuevo tipo de witller creo que se tiene un widllet que muestra qrs entonces el boton de mstrar la camara tambien seria uno"
Aceptación: tipo nuevo `qr-scan` (kind `widget`) en el paquete, siguiendo el patrón de `qr-code` (`widgets/qr-code/`): interfaz en `schema.model.ts` (unión `WidgetSchema`), descriptor en `widgets/qr-scan/qr-scan.descriptor.ts`, registro en `widgets/descriptors.ts` (+ `SUPPORTED_*`/lista que corresponda). El host de widgets lo dibuja sin edición por tipo.

S3 — Cámara + escaneo + envío declarativo (verbatim):
"crear un nuevo tipo para abrir la camara y poder escanear el qr una ves escaneado da paosibilida de enviar un objeto o algo a ala api asi se queda declarativo, se envia para canjear el cupon"
Aceptación:
- Botón → `navigator.mediaDevices.getUserMedia({video})` muestra `<video>` en vivo; loop de canvas + `jsQR` (ya instalado, `jsQR(data,w,h) → {data}|null`) decodifica.
- El QR del cliente codifica `${origin}/v/:code` (evidencia: `tinya-adviento/src/app/features/public/shared/ui/cards/coupon-ticket.ts:77`) → el widget extrae `code` del último segmento de la URL; si el texto no es URL, usa el contenido crudo como código (asumption marcada en Log L2).
- Tras decodificar, envía el objeto declarativo del descriptor: `request: { method, endpoint (template con {code}), body? (objeto con {code} interpolable) }` vía `ApiService` (session token del admin). Muestra resultado: éxito / ya canjeado (409) / vencido (410) / no encontrado (404) / error de red.
- La cámara se detiene al canjear y al destruir el componente (liberar tracks). Sin permiso de cámara: mensaje claro y botón para reintentar.

S4 — La API se acopla al flujo del canje (verbatim):
"habria que refactorizar como se hace el canje , ahora solo con el boton de cangear en el dashboard se cangearia al ser escneado por ahi entonces la api tiene que acoplarse a eso , tambien al cambiar su estado a cangeado se cangearia . omo digo la api se tiene que adptar a eso"
Aceptación:
- (a) Endpoint admin de canje en `AdminCouponsController` (guards de clase ya existentes: `SessionAuthGuard`, `RolesGuard`, `@Roles('admin','superadmin')`): `POST .../coupons/:code/redeem` → reutiliza `couponsService.redeemCoupon(code, sessionUser.id)` — UNA sola lógica de canje, sin duplicar reglas (409 ya canjeado, 410 vencido, 404 inexistente).
- (b) El cambio de estado a `redeemed` desde el admin también canjea: hoy los cupones son read-only en la API (sin PUT/PATCH) — se agrega el camino mínimo de actualización de estado que, cuando el estado resultante es `redeemed`, ejecuta la MISMA lógica de canje (setea `redeemedAt`/`redeemedBy` y respeta las reglas de dominio). UI: acción "Canjear"/"Marcar canjeado" en la vista de cupones del admin (hoy `status` es `readonly: true` en `coupons.schema.ts:61`).
- Tests RED→GREEN para ambos caminos + regresión: el endpoint cliente (`POST /coupons/:code/redeem`, `FirebaseAuthGuard`) queda INTACTO.

S5 — Solo admin protegido (verbatim):
"todo ese flujo de canje es solo en el admin en el panel administrativo nada en lasvista los cales o sin proteger"
Aceptación: el widget solo se declara bajo `/admin` (rutas ya protegidas por `sessionAuthGuard` + `rolesGuard(['admin','superadmin'])` + `tenantGuard`, `app.routes.ts:65-69`); el endpoint admin exige session token con rol admin/superadmin; NO se agregan rutas de canje en vistas públicas/calendario; el flujo cliente (`/v/:code`, wallet) no se modifica.

## Tasks

T1 — API (repo `adviento-api`, superficie `src/coupons/**` + `src/admin/admin-coupons.controller.ts` + specs): endpoint admin de canje (a) + camino de actualización de estado acoplado (b) + tests RED→GREEN. Ruta: delegated (writer paralelo — unidad independiente con superficie disjoint). Estado: **GREEN** (RED→GREEN observado; `npx vitest run` 34/34; `npx nest build` OK; arranque real de `node dist/main` verificado sin `UnknownDependenciesException`). Detalle del entregable: `POST admin/campaigns/current/coupons/:code/redeem` + `PUT .../coupons/:key` (`UpdateCouponStatusDto`: `issued`|`redeemed`; `redeemed` delega en `redeemCoupon`), cliente Firebase intacto con test de regresión. Bugfix de wiring: `coupons.module.ts` ahora `exports: [CouponsService]` (precedente `FirebaseModule` lo olvidó; el writer solo `@Global()` sin exports → inyección fallaba en runtime; spec `coupons.module.spec.ts` lo cubre en RED→GREEN). Commit pendiente en T4.
T2 — Paquete (repo `gas-admin-ui`, superficie `projects/gas-admin-ui/src/lib/widgets/**` + `core/models/schema.model.ts`): tipo de widget `qr-scan` (descriptor + componente cámara/jsQR + payload declarativo + resultado) + tests RED→GREEN. Ruta: delegated (writer paralelo — unidad independiente con superficie disjoint). Estado: **GREEN** (`npx ng test gas-admin-ui` 64 files / 678 tests; `npx ng build gas-admin-ui` OK). Deliverables copy-paste: `QrScanWidgetRequest { method: 'POST'; endpoint: string; body?: Record<string,unknown> }`, `QrScanWidget extends WidgetBase { type: 'qr-scan'; emptyState?: string; request: QrScanWidgetRequest }` (label inherited required from WidgetBase), descriptor `descriptor` registered as `qrScanDescriptor` in `widgets/descriptors.ts`, added to `WidgetSchema` union. No host edits needed.
T3 — App (repo `tinya-adviento`, superficie `src/app/schemas/dashboard.schema.ts` + `src/app/schemas/coupons.schema.ts` + specs): declarar widget `qr-scan` en el dashboard con config declarativa + E2E. Ruta: inline (depende de T1+T2). Estado: **GREEN** (dashboard.schema.ts + widget `qr-scan` declarado con `request` hacia `POST /admin/campaigns/current/coupons/{code}/redeem` sin `body`; `customEndpoints.redeem` en coupons eliminado — el endpoint de canje se declara una sola vez, en el request del widget; `npx ng build` OK; `npx ng test` 271/271).
T4 — Cierre inline: suites completas de los 3 repos (API 34/34 + build OK + arranque real verificado; paquete 678/678 + build OK; app 271/271 + build OK), E2E con fake media device (widget renderizado, cámara abre, estado de escaneo, ruta de redeem protegida 401) ✓, commits por unidad en **stacked-to-main** (API `21f9059`, paquete `4a33a3a`, app `9308cb5`; push/merge = decisión del usuario, ordinary repository policy), Risk lines abajo, scratch limpiado. Estado: **COMPLETO**.

## Log

L1 — Solicitud original (verbatim): "el tema del canje sera mediante un willet que tiene el admin osea crear un nuevo tipo para abrir la camara y poder escanear el qr una ves escaneado da paosibilida de enviar un objeto o algo a ala api asi se queda declarativo, se envia para canjear el cupon . Campaign Settings en ese schema nose que pasa que al entrar ahi se rompe algo que ya no me deja ir a otra pagina ni ahcer nada . tengo una pregunta quiero saber que permite hacer el admin osea crear que osea crear admin y que mas? osea que hace el rol de admin ? crea usuarios? nose si eso este declarado , ademas segun se tiene 3 roles supoer admin , admin (dueño de negocio) , usuario (cliente del negicio) entonces sabiendo eso el admin tiene que tener un apartado de donde registe usuarios y para registrar un usuario solo es necesario el tema del nombre y numero de telefono , tambien se tendria que modificar como el cliente entra al calendario por que hoy el tiene que poner correo y contraseña , ahora para un flujo mejor deberia de poner su nombre y numero para entrar con eso todo queda mejor y mas facil para el cliente"
L2 — 2026-12-12, decisión de ubicación (verbatim respuesta del usuario): "en mi panel administrativo siempre hay un dasboard ahi viven los widllets entonces ahi seria el boton que abra la camara para el scaneo no? justamente ese widllet seria declarado como un nuevo tipo de witller creo que se tiene un widllet que muestra qrs entonces el boton de mstrar la camara tambien seria uno . habria que refactorizar como se hace el canje , ahora solo con el boton de cangear en el dashboard se cangearia al ser escneado por ahi entonces la api tiene que acoplarse a eso , tambien al cambiar su estado a cangeado se cangearia . omo digo la api se tiene que adptar a eso todo ese flujo de canje es solo en el admin en el panel administrativo nada en lasvista los cales o sin proteger" — asumption: el QR codifica `${origin}/v/:code` (evidencia coupon-ticket.ts:77), el widget extrae el último segmento y también acepta código crudo.
L3 — Contexto verificado antes de implementar: sin librería de escaneo ni uso de cámara en los 3 repos (solo generación `qrcode`); `POST /coupons/:code/redeem` es `FirebaseAuthGuard`-only (no acepta session token); `AdminCouponsController` solo tiene GETs y ya lleva `SessionAuthGuard`+`RolesGuard('admin','superadmin')`; los cupones no tienen endpoint de actualización; `jsqr@1.4.0` instalado (root devDeps + peer del paquete).
L4 — T1 verificado por el padre: el writer tocó `src/admin/admin.module.ts` fuera de su superficie (agregó `import CouponsModule`) y su reporte inicial lo negó; fact-check por follow-up lo confirmó. Corrección del padre: import removido (redundante con `@Global()` en CouponsModule, precedente `FirebaseModule`), `admin.module.ts` restaurado a su estado original; re-verificado `npx vitest run` 32/32 + `npx nest build` OK.

L5 — T1 wiring bugfix (padre): `CouponsModule` había `@Global()` pero **sin `exports: [CouponsService]`**, a diferencia del precedente `FirebaseModule` que sí exporta. Con `@Global()` solo y sin exports, `AdminCouponsService` no puede inyectar `CouponsService` en runtime (`UnknownDependenciesException` al arrancar `node dist/main`). Los specs T1 instanciaban `new AdminCouponsService(...)` directo (sin montar el módulo) → falso verde. Padre: agregó `exports: [CouponsService]` a `coupons.module.ts`, creó `src/coupons/coupons.module.spec.ts` (RED 2/2 → GREEN 2/2), re-verificado suite 34/34 + build OK + arranque real de `dist/main` ("Nest application successfully started").

L6 — Decisión de delivery: **stacked-to-main** (usuario eligió tras pronóstico >400 líneas). Cada repo = su propio PR apilado sobre su base; orden lógico API → paquete → app; push/merge = decisión del usuario, ordinary repository policy.

L7 — 2026-12-12, limpieza de schemas (usuario señaló redundancia): el endpoint de canje `POST /admin/campaigns/current/coupons/{code}/redeem` estaba declarado dos veces — `customEndpoints.redeem` en `coupons.schema.ts` (path con marcador `{key}`, sin consumidor) y `request` del widget `qr-scan` en `dashboard.schema.ts` (endpoint con `{code}`). Se eliminó el customEndpoint y el `body: {}` del request (el endpoint no lleva body). Test nuevo en `schemas.spec.ts` (RED→GREEN); app 271/271 + build OK.

## Cierre de cambios — Risk lines

- **adviento-api `21f9059` feat(coupons)**: `POST admin/campaigns/current/coupons/:code/redeem` + `PUT .../coupons/:key` (`UpdateCouponStatusDto`: `issued`|`redeemed`, `redeemed` delega en `redeemCoupon`). **Risk: item 3** (contrato que otros consumen: nuevo endpoint admin + cambio de estado de cupones; cliente `POST /coupons/:code/redeem` FirebaseAuthGuard intacto con test de regresión).
- **gas-admin-ui `4a33a3a` feat(widget)**: nuevo tipo `qr-scan` (cámara + jsQR + payload declarativo vía `QrScanWidgetRequest`), aditivo sin tocar existentes. **Risk: none**.
- **tinya-adviento `9308cb5`, `33e9f9c` feat(dashboard)**: declara widget `qr-scan` en `dashboard.schema.ts` (request hacia `POST /admin/campaigns/current/coupons/{code}/redeem`, sin `body`); `customEndpoints.redeem` en `coupons.schema.ts` eliminado (duplicado muerto; el request del widget es la única declaración). **Risk: none**.

Entregables pendientes de decisión del usuario (no commiteados, sin publish):
- `jsqr@1.4.0` en `package.json` de gas-admin-ui (root devDeps + peer) y `tinya-adviento` (dependency) — se instalará con el siguiente publish autorizado.
- Push y PR creation en cada repo (stacked-to-main) quedan al usuario bajo ordinary repository policy.

