# Migración HTML → Angular (público limpio + admin declarativo)

Objetivo: portar `doc/calendario-adviento-v2.html` a Angular 22.3 separando público (componentes propios) y admin (`@tinya-code/gas-admin-ui`), limpiando las herramientas de prueba rápida del prototipo.
Branch: `feat/migracion-angular` · Entrega: work-unit commits · Test runner: `ng test` (Vitest, zoneless) · Fuente de verdad de fases: `doc/PLAN-FASES-ANGULAR.md`.

## Specs

- **S1 (Fase 0 ✅)** Cimiento: `firebase` + peers, Tailwind `@source` + `theme.css`/`base.css`/`public-theme.css`, `provideGasAdmin({driver:'rest'})`, environments con `useMocks` y `fileReplacements`, `auth.schema.ts` + `registry.ts`, adaptador Firebase condicional a `apiKey`, `/login` + shell con `authGuard`, budgets 1MB/1.5MB, `allowedCommonJsDependencies: ['qrcode']`. Verificado: `ng build` ✅ · `ng test` 2/2 ✅ · utilidades del motor presentes en el CSS de dist.
- **S2 (Limpieza)** "tienen como cosas para prueba rapida que permite modificar diecteme la parte publica" → nada de §2 del plan entra en `features/public/`: sin `#panel`/`CONTROLES`, sin editor Objeto, sin `Almacen` (localStorage de config), sin `fechaSimulada`, sin firma de cupón en el browser, sin `canje.pin`/`canje.secreto` en config, sin botones "Configurar"/"Modo caja" en la nav, sin CSV del modo caja, sin CDN Tailwind/`precargarClases`. `unlockMode:'todo'` se conserva como dato de campaña; "Ver bienvenida" se conserva.
- **S3 (Dominio)** `CampaignConfig` limpio + `dates.ts` en `America/Lima` sin reloj simulado; `grep -r "fechaSimulada|CONTROLES|Almacen" src/` vacío.
- **S4 (Datos)** `CAMPAIGN_API`/`COUPON_API` como `InjectionToken`; mocks (`MockCampaignApi` con seed `unlockMode:'todo'`, `status:'live'`) vs reales según `environment.useMocks`; misma interfaz para ambos.
- **S5 (Estado)** `CampaignStore` y `CalendarStore` con signals/`computed` (tema, contador, saludo, abiertos); sin BehaviorSubject, sin localStorage de configuración.
- **S6 (Rutas públicas)** `/c/:slug`, `/c/:slug/calendario`, `/c/:slug/cupones`, `/v/:code`, `/caja`; nav pública final `🏠 Inicio · 🎟️ Mis cupones · 🧮 Calculadora · ✨ Ver bienvenida`.
- **S7 (Diseños)** 6 estrategias de grid (`clasico`, `mosaico`, `arbol`, `rompecabezas`, `tetris`, `mapa`) seleccionadas con `@switch` sobre `config.diseno.tipo`; `generarTetris` determinista con semilla (tests).
- **S8 (Contenidos)** 5 tipos de día (`mensaje`, `imagen`, `video`, `enlace`, `cupon`) vía `ContentRendererComponent`; nunca `innerHTML` con datos de campaña.
- **S9 (Efectos)** intro con 5 animaciones, nieve con `prefers-reduced-motion`, capa de efectos, guirnalda, casa/chimenea/muñeco.
- **S10 (Cupones mock)** `discount.ts` con los 8 casos de PLANIFICACION §6 (compuesto 20%+10% = 28%); `CouponApi` mock idempotente con errores tipados (`already_redeemed`, `expired`); ticket con QR a `/v/:code` **sin firma local**.
- **S11 (Pipes)** `benefitLabelPipe`, `daysLeftPipe`, `couponStatusPipe`, `safeUrlPipe` (solo formato; reglas en servicios/API).
- **S12 (Cupones reales)** `RestCampaignApi`/`RestCouponApi`, Anonymous Auth, guards (`campaignLiveGuard`, `cashierGuard`), canje transaccional servidor, App Check.
- **S13 (Admin)** schemas `gas-admin-ui` de §7 del plan (`campaign` con 8 secciones sin `pin`/`secreto`, `days`, `coupons`, `redemptions`, `cashiers`, `dashboard`), `customEndpoints` (`redemptions.csv`, `apply-deadline`), `rolesGuard`, scaffold.
- **S14 (Super + deploy)** `tenants`/`super-admins`, reglas de Firestore, Storage, Hosting con rewrites, CI.
- **S15 (Separación)** `features/public/` ⇄ `features/admin/` sin importaciones cruzadas; comparten solo `domain/` y `shared/`.

## Tasks

- [x] T1 · S1 · inline · Fase 0 cimiento · commits `c53c4d9` (deps) + `05deb0b` (src) · RDD: alto (auth) → review aprobado y quemado (lineage `review-6fed49c39c2c9150`), deps medium/`under_budget` pendiente en el slice
- [x] T2 · S2-S6 · inline · Fase 1: dominio limpio, mocks, stores, rutas `/c/:slug`, home, `ClassicGrid` · commit `8270451` · RDD: `medium`/`under_budget` → sin review (queda en el slice)
- [ ] T3 · S7-S9 · pendiente · Fase 2: 6 grids, 5 contenidos, intro/efectos
- [ ] T4 · S10-S11 · pendiente · Fase 3: fórmulas, cupones mock, caja, calculadora, pipes
- [ ] T5 · S12 · pendiente · Fase 4: API real, auth anónima, guards, App Check
- [ ] T6 · S13 · pendiente · Fase 5: admin (scaffold + schemas §7) — decisiones A–E antes
- [ ] T7 · S14 · pendiente · Fase 6: super admin, reglas, deploy

## Log

- **L1** (petición original) Migrar `doc/calendario-adviento-v2.html` a Angular 22.3 con el admin declarativo vía `@tinya-code/gas-admin-ui`, Firebase, mocks/guards/pipes, plan por fases en `doc/PLAN-FASES-ANGULAR.md`.
- **L2** (corrección) "replantear por que en si el @doc/calendario-adviento-v2.html tienen como cosas para prueba rapida que permite modificar diecteme la parte publica y msotrar como un formulario que en si representa a lo que separa saria al admin asi que limpiar eos y hacer unsa sepracion considerando eso. detalla mejor el plan." → plan reescrito con §2 (inventario L1–L16), §7 (admin por grupo de CONTROLES) y fases detalladas.
- **L3** Fase 0 completada y verificada (`ng build` ✅, `ng test` 2/2 ✅); plan reescrito en `doc/PLAN-FASES-ANGULAR.md`.
- **L4** Commits de la Fase 0: `834ce0b` docs, `c53c4d9` deps, `05deb0b` src. Review nativo: el primer candidato (4144 líneas) falló con `lens_context_budget_exceeded` → se dividió; el candidato src (308 líneas, lentes risk+readability) fue **aprobado** y su autoridad quemada; hallazgos solo advisories (4 de legibilidad, ninguno bloqueante). Candidato deps evaluado `medium`/`under_budget` → queda pendiente en el slice, no requiere review. `ng test` 2/2 ✅ tras los commits.
- **L5** Fase 1 completada (commit `8270451`): test-first sobre dominio/stores (RED `Cannot find module './dates'` → GREEN), luego componentes públicos. `domain/` (types, constants, `dates.ts` America/Lima, `campaign-rules.ts`, `random.ts` sembrado, `contracts.ts` con `CampaignApi.getBySlug`/`openDay` idempotente), `core/tokens.ts` (`CAMPAIGN_API`), `data/mocks/` (seed `unlockMode:'todo'`, `MockCampaignApi` en memoria), `core/state/` (`CampaignStore`, `CalendarStore`), `features/public/` (layout con `resource()` + efecto de tema, header, nav `Inicio`/`Calendario`, footer mínimo, nieve con `prefers-reduced-motion`, `Home`, `CalendarBoard`→`ClassicGrid`→`DayCell`), `data/apis/rest-campaign-api.ts` (`GET /campaigns/:slug`, `POST …/days/:n/open`), rutas `c/:slug` (+`calendario`) y provider `CAMPAIGN_API` por `environment.useMocks`, scaffold limpio (`app.html` = `<router-outlet />`), `public-theme.css` con `--animate-latido`, keyframes y `.btn`/`.btn-sec`. Verificado: `ng test` 6 archivos / **36 tests** ✅, `ng build` ✅ (chunks lazy `public-layout`/`calendar-board`), utilidades `rounded-\(--radio\)`, `bg-\(--color\)`, `data-hoy:animate-latido` presentes en el CSS de dist, `grep CONTROLES|Almacen` vacío en `src/` (las únicas menciones de `fechaSimulada` son comentarios y una aserción que prueba su ausencia). API de Angular 22: `resource({params, loader})` reemplaza a `request`.
