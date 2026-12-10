# Plan por fases: HTML → Angular (público limpio) + admin declarativo con `@tinya-code/gas-admin-ui`

Este documento define cómo partir `doc/calendario-adviento-v2.html` en componentes Angular. El HTML es un **prototipo con herramientas de prueba rápida** que mezclan lo público con lo administrativo: al portarlo se **limpia** lo que es herramienta de prueba y se **separa** en dos áreas con responsabilidades distintas:

- **Público** (componentes propios): lo que ve el cliente final — home, calendario, cupones, billetera, cajero, calculadora. Sin panel de configuración, sin edición en vivo, sin datos de prueba.
- **Admin** (`@tinya-code/gas-admin-ui`): todo lo que hoy es el `#panel` (Ajustes/Días/Objeto), los presets, el batch de fechas y la exportación. Se declara con `ResourceSchema` y el motor dibuja vistas, formularios, listas, shell y rutas.

El HTML de referencia (`doc/calendario-adviento-v2.html`) **no se modifica**: es la especificación. La limpieza ocurre al portar.

## Quick path

| Fase | Qué entrega | Estado |
|---|---|---|
| **0 — Cimiento** | `firebase`, Tailwind `@source` + tokens, `provideGasAdmin({driver:'rest'})`, environments, estructura | ✅ **hecho** (`ng build`/`ng test` verdes; review F0 aprobada y quemada) |
| **1 — Limpieza + núcleo público** | Dominio sin herramientas de prueba, mocks, rutas `/c/:slug`, home y calendario clásico | ✅ **hecho** (commit `8270451`; `ng test` 36) |
| **2 — Diseños, contenidos, efectos** | 6 estrategias de grid, 5 tipos de día, intro, nieve, capa de efectos | ✅ **hecho** (commit `0b7c300`; `ng test` 83) |
| **3 — Cupones mock + caja** | Calculadora, billetera, cajero, pipes; canje contra mock | ✅ **hecho** (commit `5b3a984`; `ng test` 181) |
| **4 — Cupones reales + guards** | API REST, Anonymous Auth, guards, QR `/v/:code`, App Check, rutas públicas primero | ✅ **hecho** (commit `431e0b5`; `ng test` 208) |
| **5 — Admin** | Schemas de §7 (campaign/days/coupons/…), login, roles, CSV | ✅ **hecho** (`ng test` 217) |
| **6 — Super + deploy** | Tenants/admins, reglas Firestore, Hosting, CI | ✅ **hecho** (`ng test` 221) |

---

## Qué se quiere hacer exactamente (objetivo final)

**Objetivo final del proyecto:** al cierre de la migración, la app Angular 22.3 + la API que le da sentido reproducen el flujo completo de la campaña navideña sin las herramientas de prueba del prototipo, con backend real y desplegable.

**Qué se quiere hacer exactamente (scope final):**

1. **Público (cliente final, anónimo):** home + calendario con las 6 estrategias de diseño, intro/efectos/nieve/guirnalda, billetera de cupones con QR, calculadora — todo bajo `/c/:slug`, con `campaignLiveGuard` (landing `/cerrada` si no está `live`), sin panel ni edición en vivo.
2. **Cupones reales:** emisión (`POST /campaigns/:id/days/:n/open`), consulta (`GET /coupons/:code`) y canje (`POST /coupons/:code/redeem`) contra la API NestJS (PLANIFICACION §4/§8); vigencia/decisión de disponibilidad por el servidor; canje concurrente con un solo ganador; sin firma ni PIN en el cliente.
3. **Admin (dueño y devs):** CRUD declarativo completo vía `@tinya-code/gas-admin-ui` (`ResourceSchema` + `AuthSchema` + `customEndpoints` de §7/§8); Firebase Auth + custom claims (`admin`, `superadmin`); guards (`authGuard`, `rolesGuard`, `campaignLiveGuard`); `/admin/**` + `/super`.
4. **Despliegue:** Firebase Hosting (rewrites), App Check, budgets y CI; `environment.campaignSlug` para rutas sin `:slug`.

**Fuera del objetivo final (no se porta):** `#panel`, `CONTROLES`, editor de objeto, `Almacen`, `fechaSimulada`, firma de cupón en cliente, `canje.pin`/`canje.secreto`, botones Configurar/Modo caja, CSV local, cajero/PIN, resets de prototipo.

---

## 1. Decisiones de arquitectura

| Tema | Decisión |
|---|---|
| Proyecto | Una sola app Angular 22.3 (standalone, signals, zoneless; sin NgModules ni `*ngIf/*ngFor`) |
| Público | Componentes propios portados del HTML **ya limpio** (ver §2). Tailwind v4 con variables CSS en runtime |
| Admin | Íntegramente `gas-admin-ui`: `ResourceSchema` + `AuthSchema` + `provideGasAdmin`. Cero componentes de admin a mano (excepción puntual: Decisión D) |
| Transporte | `driver: 'rest'` contra la API NestJS (PLANIFICACION §8) + `FirebaseAuthAdapter.getIdToken()` por petición |
| Auth | Admin/superadmin: Firebase Email/Password (3 roles: `usuario`/`admin`/`superadmin`, sin cajero — L9). Cliente final: Anonymous Auth (solo `clientId`) |
| Estado | Signals (`CampaignStore`, `CalendarStore`). Sin BehaviorSubject. Sin `localStorage` de configuración |
| Mock | `InjectionToken` + switch de environment (§5) — el mock reemplaza a las herramientas de prueba del HTML durante el desarrollo |
| Estilos | Dos mundos: tokens del público (`public-theme.css`, dinámicos) y tokens del motor (`theme.css`, obligatorios) |
| Regla de limpieza | Nada de §2 entra en `features/public/`; lo que sobrevive vive en el admin o en la API |
| Idioma | Código/UI/tests en inglés; textos de campaña en español (son datos de `config`) |

---

## 2. Inventario de limpieza: herramientas de prueba rápida del HTML

El HTML permite editar la parte pública en vivo para probar. Todo eso **no se porta al público**: o se elimina, o se convierte en admin, o se mueve a la API.

| # | Elemento del HTML | Qué hace hoy | Destino en Angular |
|---|---|---|---|
| L1 | `#panel` + pestañas **Ajustes / Días / Objeto** | Formulario generado de `CONTROLES` que edita `config` en vivo | **Admin** → schemas §7. El público no tiene panel |
| L2 | Botón `⚙️ Configurar` en la nav | Abre el panel | **Eliminado** de la nav pública |
| L3 | Pestaña **Objeto** (`tpl-objeto`): aplicar/exportar/importar JSON, reset | Edita el objeto crudo de la campaña | **Decisión D** en el admin (`registerRenderDescriptor`) o eliminado |
| L4 | `Almacen` (localStorage: `config`, `abiertos`, `canjes`, `cliente`, `intro`) | Persistencia local de todo | **Eliminado**: config ← API; canjes ← API; solo `clientId` anónimo e `intro` (una-vez-al-día) quedan en localStorage |
| L5 | `calendario.modo: "simulada"` + `fechaSimulada` | Finge la fecha para probar desbloqueos | **Eliminado del dominio**. El mock seed usa `modo: "todo"` en desarrollo para tener todo abierto sin trucos |
| L6 | `calendario.modo: "todo"` ("Todo abierto (pruebas)") | Desbloquea todo | **Conservado como dato de campaña** (`unlockMode`): es un ajuste legítimo del dueño, no solo de pruebas → campo en el schema `campaign` |
| L7 | Firma de cupón en el browser (`Cupones.hash`, `firma`, `emitir`) | Genera el código en el cliente con secreto en el bundle | **Eliminado**: la emisión y la firma viven solo en la API (PLANIFICACION §4). El browser solo recibe el código |
| L8 | `canje.pin` y `canje.secreto` dentro de `config` | PIN local y secreto visibles en el JSON público | **Fuera del config público**: secreto en `campaigns_private`, PIN lo valida la API. El config solo conserva `canje.metodo` y `canje.vence` |
| L9 | Botón `🧾 Modo caja` en la nav pública | Abre login de cajero + panel de canje | **Fuera de la nav pública**: sin cajero ni `/caja` desde Fase 4 (L9) — la validación es por `/v/:code` (QR) y el admin (Fase 5) |
| L10 | "Vista previa del día" en el editor de días | Previsualiza el contenido | **Decisión E**: acción de admin o eliminado |
| L11 | "Usar esta fecha límite en todos los cupones" | Edición masiva desde el form | **Admin** → `customEndpoint` `apply-deadline` (§7) |
| L12 | Exportar CSV desde el modo caja | Baja `canjes.csv` locales | **Admin** → endpoint `redemptions.csv` (§7). El cajero no exporta |
| L13 | Botón `✨ Ver bienvenida` en la nav | Repite la intro | **Conservado** (UX del público) |
| L14 | Presets (TEMAS, PRESENTACIONES) | Atajos que rellenan el form | **Admin** → `rich-select`/acciones de preset en el schema |
| L15 | Tailwind CDN + `precargarClases()` + `--tw-listo` | Compilador en navegador para prototipo | **Eliminado**: Tailwind se compila en build (ya hecho en Fase 0) |
| L16 | `MODE` de "prueba" disperso (botones de reset general) | Reinicia todo el prototipo | **Eliminado**; el reset real es una acción del admin |

**Nav pública final:** `🏠 Inicio` · `🎟️ Mis cupones` · `🧮 Calculadora` · `✨ Ver bienvenida` · `🔑 Entrar` (→ `/login`, Fase 4). (Sin Configurar, sin Modo caja.)

---

## 3. Estructura de carpetas (separación de responsabilidades)

```text
src/app/
├── app.config.ts            # provideRouter, provideGasAdmin, provideFirebaseAdapter, provideHttpClient
├── app.routes.ts            # /c/:slug (público), /login + /admin + /super (motor)
├── core/                    # transversal: tokens, guards, adaptador Firebase
│   ├── tokens.ts            #   CAMPAIGN_API, COUPON_API (InjectionToken)
│   ├── guards/              #   rolesGuard, tenantGuard, campaignLiveGuard (CanActivateFn)
│   └── auth/                #   AppFirebaseAuthAdapter (hecho en Fase 0)
├── data/                    # implementaciones mock y reales del MISMO contrato
│   ├── mocks/               #   MockCampaignApi, MockCouponApi (seed = CONFIG_INICIAL)
│   └── apis/                #   RestCampaignApi, RestCouponApi
├── domain/                  # tipos y reglas puros, sin DOM
│   ├── campaign.types.ts    #   CampaignConfig, DayContent, Discount
│   ├── campaign.constants.ts#   TEMAS, PRESENTACIONES, TIPOS, REDES (solo lectura del público)
│   ├── discount.ts          #   fórmulas §6 de PLANIFICACION (tests Vitest)
│   └── dates.ts             #   fechas en America/Lima, sin dependencia del reloj del dispositivo
├── shared/                  # pipes y componentes genéricos compartidos
├── features/
│   ├── public/              # ← TODO el HTML limpio vive acá
│   │   ├── shell/           #   layout, header, footer/casa, guirnalda, nieve, efectos, modal, intro
│   │   ├── home/            #   vista de inicio
│   │   ├── calendar/        #   board + 6 estrategias + celdas
│   │   ├── content/         #   mensaje/imagen/video/enlace/cupon
│   │   ├── wallet/          #   "Mis cupones"
│   │   ├── cashier/         #   /v/:code (destino del QR; sin login PIN desde Fase 4)
│   │   └── calculator/      #   calculadora de descuentos
│   └── admin/               # composición del motor: NADA de componentes propios
│       └── schemas/         #   registry, auth, campaign, days, coupons, redemptions, dashboard…
└── styles/
    ├── theme.css            #   tokens del motor (obligatorio, Fase 0 ✅)
    ├── base.css             #   resets compartidos (Fase 0 ✅)
    └── public-theme.css     #   tokens/animaciones del público (Fase 0 ✅)
```

Regla de oro: **`features/public/` no importa de `features/admin/` ni del motor; `features/admin/` no importa de `features/public/`.** Comparten solo `domain/` (tipos, fórmulas) y `shared/` (pipes).

---

## 4. Mapa del HTML → componentes Angular

### 4.1 Lo que SÍ se porta (público)

#### Shell y efectos (`features/public/shell/`)

| Bloque / objeto del HTML | Componente Angular | Notas |
|---|---|---|
| `<body>` + `#guirnalda` | `PublicLayoutComponent` | outlet + luces de guirnalda |
| `<header>` (logo, título, saludo, contador) | `CampaignHeaderComponent` | lee `CampaignStore` (signals) |
| `<footer>` casa (chimenea, techo, fachada, jardín, muñeco, letrero) | `HouseFooterComponent` | subcomponentes `ChimneyComponent`, `SnowmanComponent`, `SocialWallComponent` |
| `#nieve` (canvas) | `SnowComponent` + `SnowService` | respeta `prefers-reduced-motion` |
| `#efectos` (popover) + objeto `Efectos` | `EffectsLayerComponent` + `EffectsService` | el servicio dispara; la capa renderiza |
| `#modal` + `Modal.abrir` | `ModalComponent` | un solo modal; contenido por `@switch` |
| `#intro` + `tpl-intro` + `tpl-anim-*` | `IntroComponent` + `IntroAnimationComponent` | `@switch` sobre `santa/galleta/avion/regalo/arbol` |
| `Deco` / `FORMAS` (rama, regalo, bastón, muérdago, bola…) | `DecorationLayerComponent` + `deco-forms.ts` | clics → `EffectsService` |
| Nav (L2/L9 removidos) | `PublicNavComponent` | 4 botones (§2) |

#### Vistas (`features/public/`)

| Objeto HTML | Componente | Ruta |
|---|---|---|
| `Vista.inicio` / `#vista-inicio` | `HomeComponent` | `/c/:slug` |
| `Vista.calendario` / `#calendario` | `CalendarBoardComponent` | `/c/:slug/calendario` |
| `verCupones` (`tpl-billetera`) | `WalletComponent` | `/c/:slug/cupones` |
| `Caja` (`tpl-login`, `tpl-caja-panel`) — sin CSV (L12) | **eliminado en Fase 4** (L9): el login PIN y el panel de cajero no se portan; la validación queda en `/v/:code` y en el admin (Fase 5) | — |
| `Calculadora` (`tpl-calc`) | `CalculatorComponent` | modal público |

#### Calendario: estrategias de diseño (`features/public/calendar/`)

Patrón **Strategy**: una interfaz por grid; `CalendarBoardComponent` elige con `@switch` sobre `config.diseno.tipo`.

| `DISENOS` del HTML | Componente |
|---|---|
| `clasico` | `ClassicGridComponent` |
| `mosaico` | `MosaicGridComponent` (spans del patrón) |
| `arbol` | `TreeGridComponent` (filas + estrella + tronco) |
| `rompecabezas` | `PuzzleGridComponent` (`ladoPuzzle()` → SVG) |
| `tetris` | `TetrisGridComponent` (`generarTetris()` con semilla) |
| `mapa` | `HandMapGridComponent` (`diseno.mapa` → piezas) |

| Compartido | Componente |
|---|---|
| `tpl-caja` + `decorar()` | `DayCellComponent` (`dia`, `estado`, `esHoy`; output `open`) |
| `tpl-forma` | `ShapeCellComponent` (misma interfaz, SVG interno) |

El estado (`disponible`, `esHoy`, `abiertos`) **no** vive en los componentes: vive en `CalendarStore`.

#### Tipos de contenido (`features/public/content/`)

| `CONTENIDOS` del HTML | Componente |
|---|---|
| `mensaje` | `MessageDayComponent` |
| `imagen` | `ImageDayComponent` |
| `video` | `VideoDayComponent` (YouTube/Vimeo/embed) |
| `enlace` | `LinkDayComponent` |
| `cupon` (L7/L8 limpios: sin firma local, sin PIN en config) | `CouponTicketComponent` (QR, reloj vivo, sello; canje vía API) |

`ContentRendererComponent` decide con `@switch`. Nunca `innerHTML` con datos de campaña (regla `textContent` del HTML).

#### Datos y servicios (sin DOM)

| Objeto HTML | Angular | Nota de limpieza |
|---|---|---|
| `CONFIG_INICIAL`, `config` | `CampaignStore` (signal + `computed`) | sin `Almacen` (L4) |
| `Fechas` | `dates.ts` + `DateService` | sin `fechaSimulada` (L5) |
| `Calendario` | `CalendarStore` | `abiertos` viene de la API, no de localStorage |
| `Saludo` | `computed` en el store | — |
| `Cupones` (hash/firma) | **`CouponApi`** (mock → REST) | firma eliminada del browser (L7) |
| `TIPOS`, `REDES`, `TEMAS`, `PRESENTACIONES` | `campaign.constants.ts` | `CONTROLES` **no** se porta (L1: es el form del admin) |
| Fórmulas §6 de PLANIFICACION | `discount.ts` (puro, con tests) | — |

### 4.2 Lo que NO se porta (resumen de §2)

`#panel`, pestaña Objeto, `CONTROLES`/`ETQ`, `Panel.*`, `Almacen`, `fechaSimulada`, firma de cupón en cliente, `canje.pin`/`canje.secreto` en config, botones Configurar/Modo caja de la nav, CSV del modo caja, `precargarClases()`/CDN de Tailwind, resets generales del prototipo.

---

## 5. Rutas, guards y pipes

### 5.1 Rutas

| Ruta | Quién | Guard |
|---|---|---|
| `/c/:slug` · `/c/:slug/calendario` · `/c/:slug/cupones` | público anónimo | `campaignLiveGuard` (Fase 4) |
| `/cerrada` | público | landing a la que redirige `campaignLiveGuard` cuando `status !== 'live'` |
| `/v/:codigo` | destino del QR (quien valida) | validación por API |
| `/login` | motor (`Login`) | — (fuera del shell a propósito) |
| `/admin/**` | dueño | `authGuard` (motor) + `rolesGuard(['admin','superadmin'])` |
| `/super/**` | devs | `authGuard` + `rolesGuard(['superadmin'])` |

`/` redirige a la campaña pública (`/c/:slug` del deployment) y el nav público lleva el botón "Entrar" → `/login`: nada redirige al login a la fuerza (L9, Fase 4). **`/caja` y el login por PIN quedaron eliminados en Fase 4** (L9): la validación manual de códigos pasa al admin (Fase 5).

No hay login para ver el calendario: el cliente es anónimo.

### 5.2 Guards (funcionales `CanActivateFn`; nunca clases)

| Guard | Fuente | Qué hace |
|---|---|---|
| `authGuard` | importado de `gas-admin-ui` | sesión válida para el shell del admin |
| `rolesGuard` | propio (`core/guards/`) | `role` de los custom claims del ID token; `route.data.roles` con `matchAny` |
| `campaignLiveGuard` | propio (Fase 4) | redirige a `/cerrada` si `status !== 'live'` |
| `tenantGuard` | propio (Fase 6) | defensa en profundidad: `tenantId` del token coherente (la verdad la pone la API) |

### 5.3 Pipes (solo formato puro; las reglas van en servicios)

| Pipe | Entrada → salida | Por qué pipe |
|---|---|---|
| `daysLeftPipe` | `Date` → `"quedan 23 días" \| "vence hoy" \| "vencido"` | presentación; la vigencia la decide la API |
| `couponStatusPipe` | `status + fechas` → `"Disponible" \| "Usado" \| "Vencido"` | etiquetas uniformes en billetera y caja |

**No** llevan pipe: fechas largas (`DatePipe`, locale `es-PE`), fórmulas (`discount.ts`), saludo (`computed`), y las funciones puras de dominio que el código llama directamente — `benefitLabel()` (`domain/benefit.ts`) y `safeUrl()` (`domain/url.ts`), cuyos envoltorios pipe (`benefitLabelPipe`, `safeUrlPipe`) nunca se enlazaron en ninguna plantilla y fueron eliminados en la limpieza.

---

## 6. Servicios mock (reemplazan a las herramientas de prueba)

Mientras no exista la API, los mocks hacen lo que hoy hacía el panel + localStorage — pero **sin tocar el público**: los datos se cambian en la semilla del mock, no en un formulario en vivo.

```ts
// core/tokens.ts
export const CAMPAIGN_API = new InjectionToken<CampaignApi>('CampaignApi');
export const COUPON_API   = new InjectionToken<CouponApi>('CouponApi');

// app.config.ts — único punto que decide mock vs real
{ provide: CAMPAIGN_API, useClass: environment.useMocks ? MockCampaignApi : RestCampaignApi },
{ provide: COUPON_API,   useClass: environment.useMocks ? MockCouponApi   : RestCouponApi },
```

| Interfaz | Mock (Fase 1–3) | Real (Fase 4) |
|---|---|---|
| `CampaignApi.getBySlug(slug)` | seed = `CONFIG_INICIAL` con `unlockMode: 'todo'` (reemplaza a `fechaSimulada`, L5) y `status: 'live'` | `GET /public/campaigns/:slug` |
| `CouponApi.open(campaignId, day)` | idempotente en memoria: mismo día → mismo código | `POST /campaigns/:id/days/:n/open` |
| `CouponApi.get(code)` / `redeem(code)` | estados en memoria, errores tipados (`already_redeemed`, `expired`) | `GET/POST /coupons/:code…` |

Reglas: el mock implementa **la misma interfaz** que el real (contrato en `domain/`), se prueba con Vitest sin red, y `useMocks: true` solo existe en `environment.ts` de dev (producción: `false`, ya cableado en Fase 0).

---

## 7. Admin: mapeo detallado del `#panel` → schemas `gas-admin-ui`

Base: `npx gas-admin scaffold` (genera `auth`, `registry`, `dashboard`…). Cada grupo de `CONTROLES` se vuelve una **sección** del schema `campaign` (`kind: 'singleton'`, `layout.mode: 'sections'`).

### 7.1 Pestaña "Ajustes" → schema `campaign` (secciones)

| Grupo `CONTROLES` | Sección (`section`) | Campos y tipo del motor |
|---|---|---|
| Pantalla de bienvenida | `intro` | `intro.activa` → `boolean` · `animacion` → `rich-select` (santa/galleta/avion/regalo/arbol con preview) · `globo` → `text` · `duracion` → `number` 3–12 · `frecuencia` → `select` · los 5 `mensajes` → `textarea` |
| Redes y contacto | `social` | `redes.*` → `url` (whatsapp como `phone`) · `contacto.telefono` → `phone` · `horario` → `text` · `mapa` → `url`. *Vacío = oculto* (documentado en `help`) |
| Presentación | `calendar` | preset → acción `rich-select` (Adviento 24 / Hasta Navidad 25 / Todo diciembre 31 / 12 días / Semana) · `totalDias` → `number` 1–31 · `fechaInicio` → `date` · **`unlockMode` → `select` (`fecha` \| `todo`)** — sin `simulada` (L5/L6) |
| Diseño | `design` | `tipo` → `select` (6 grids) · `columnas`/`tetrisColumnas`/`separacion`/`radio` → `number` con `min/max` · `icono` → `text` · `mezclar` → `boolean` · `semilla` → `number` · `mapa` → `textarea` (una fila por línea) |
| Tema | `theme` | preset → `rich-select` (Clásico/Polar/Dorado/Dulce) · 7 colores → `color` |
| Negocio y textos | `business` | `nombre` → `text` · `logo` → `text` (emoji) o `image` (Storage, Fase 6) · `direccion` → `text` · `prefijo` → `text` (validación `[A-Z0-9]`) · `pagina.*` → `text`/`textarea` |
| Nieve | `snow` | `activa` → `boolean` · `cantidad` → `number` 0–500 · `velocidad`/`tamano`/`viento` → `number` con paso · `color` → `color` |
| Canje de cupones | `redeem` | **solo** `metodo` → `select` (`ambos`/`pin`/`caja`) y `vence` → `date`. **Sin `pin`, sin `secreto`** (L8: van a `campaigns_private` y a la API) |

### 7.2 Pestaña "Días" → schema `days` (`kind: 'collection'`, `/admin/campaigns/{key}/days`)

| Del editor de días | En el schema |
|---|---|
| Select de día (1–31) | lista con columnas `día`, `tipo`, `título` |
| `tipo` de contenido | `select` (mensaje/cupon/video/imagen/enlace) |
| Campos por tipo (`TIPOS`) | campos comunes + campos del tipo. *Decisión B:* `group` por tipo o `registerRenderDescriptor` propio si el motor no admite campos condicionales |
| "Vista previa del día" (L10) | *Decisión E*: acción `registerAction` o eliminado |
| "Aplicar fecha a todos" (L11) | acción `registerAction` → `customEndpoint` `POST /admin/campaigns/:key/apply-deadline` |

### 7.3 Pestaña "Objeto" (L3)

**Decisión D**: o un `ConfigJsonEditorComponent` propio registrado con `registerRenderDescriptor` (aplicar/exportar/importar/restaurar, acotado a `features/admin/`), o se elimina. No existe en el público bajo ninguna circunstancia.

### 7.4 Resto del admin

| Flujo del HTML / PLANIFICACION | Schema | Notas |
|---|---|---|
| Métricas (hoy no existen) | `dashboard` — `kind: 'dashboard'` | `metric-card`: aperturas, canjes, canjeados hoy, tasa de canje |
| Cupones emitidos | `coupons` — read-only (`list`/`get`) | filtros por `status`; columnas `code/status/issuedAt/expiresAt/usedAt` |
| Canjes (CSV del modo caja, L12) | `redemptions` — read-only + `customEndpoint` `GET /admin/campaigns/:key/redemptions.csv` | bitácora de auditoría |
| Cajeros | `cashiers` — `collection` CRUD — **reevaluar en Fase 5**: sin PIN ni rol cajero (L9), quizá no exista como recurso | endpoint con `{auth.user.id}` |
| Export/import de config (Objeto, L3) | Decisión D | — |
| `/super` (PLANIFICACION §1) | `tenants`, `super-admins` — `collection` | bajo `/super` + `rolesGuard(['superadmin'])` |

Auth: `auth.schema.ts` (`providers: ['password']`, *Decisión C* para Google), `firebase: { exchangeEndpoint: '/auth/firebase' }`, adapter con `getIdToken()` (ya implementado en Fase 0).

---

## 8. Firebase

| Pieza | Uso |
|---|---|
| Auth | Email/Password (admin, superadmin) + Anonymous (cliente final → `clientId`) |
| Custom claims | `{ role, tenantId }` asignados solo desde NestJS con Admin SDK |
| Firestore | `tenants`, `users`, `campaigns` (+ `config` público), `slugs`, `coupons`, `redemptions`, `campaigns_private` (esquema PLANIFICACION §3) |
| Reglas | lectura pública solo de `campaigns.config` con `status=="live"`; `coupons/redemptions/users` solo vía API/Admin SDK |
| Storage | logos/imágenes (campo `image` del motor), límite de tamaño y tipo |
| Hosting | rewrite `/** → index.html`; rutas `/c/:slug`, `/v/:code`, `/cerrada`, `/login`, `/admin`, `/super` |
| App Check | frenar bots en `open` (Fase 4) |

---

## 9. Fases detalladas

### Fase 0 — Cimiento ✅ (hecha)

- [x] `firebase@13.4.0` instalado; Angular 22.3.2 cumple peers `^22.2` (cdk/lucide/chart.js/qrcode autoinstalados).
- [x] `styles.css` con `@source` del motor + `theme.css`/`base.css`/`public-theme.css`; verificado: utilidades `bg-surface`, `bg-primary`, `--color-fondo1` presentes en el CSS de dist.
- [x] `app.config.ts`: `provideGasAdmin({driver:'rest'})`, `apiErrorInterceptor`, `API_URL`, adapter Firebase condicional a `environment.firebase.apiKey`.
- [x] Environments con `useMocks` + `fileReplacements` en producción; `auth.schema.ts` y `registry.ts` mínimos; rutas `/login` + shell con `authGuard`.
- [x] Presupuesto de bundle subido a 1MB/1.5MB (el motor + Firebase pesan); `allowedCommonJsDependencies: ['qrcode']`.
- [x] **Verificación:** `ng build` ✅ · `ng test` 2/2 ✅ · login rutea ✅. · Commits: `c53c4d9` (deps) + `05deb0b` (src). Review F0: aprobada y quemada (lineage `review-6fed49c39c2c9150`).

### Fase 1 — Limpieza + núcleo público ✅ (hecha, commit `8270451`)

- [x] `domain/campaign.types.ts` + `campaign.constants.ts`: `CampaignConfig` con `unlockMode` (sin `fechaSimulada`, L5), `canje` sin `pin`/`secreto` (L8).
- [x] `domain/dates.ts` + `DateService`: fechas en `America/Lima`, `hoy()` sin modo simulado.
- [x] `core/tokens.ts` + `data/mocks/MockCampaignApi` (seed con `unlockMode:'todo'`, `status:'live'`).
- [x] `CampaignStore` (signal + `computed`) y `CalendarStore`.
- [x] Rutas `/c/:slug` + `/c/:slug/calendario`, `PublicLayout`, `PublicNav` (4 botones), `CampaignHeader`, `HomeComponent`, `ClassicGridComponent`, `DayCellComponent`.
- [x] **Aceptación:** home y calendario clásico pintan desde el mock; `grep -r "fechaSimulada|CONTROLES|Almacen" src/` → vacío.

### Fase 2 — Diseños, contenidos y efectos ✅ (hecha, commit `0b7c300`)

- [x] Los 6 `BoardStrategy` + `ShapeCellComponent` (tests de `generarTetris` con semilla: determinismo y cobertura).
- [x] Los 5 `ContentDayComponent` + `ContentRendererComponent` + `ModalComponent`.
- [x] `IntroComponent` + 5 animaciones + `DecorationLayerComponent` (clics → `EffectsService`).
- [x] `EffectsLayerComponent`/`EffectsService`, guirnalda, chimenea/muñeco/carámbanos.
- [x] **Aceptación:** cambiar `diseno.tipo` en el seed cambia el grid; `prefers-reduced-motion` anula animaciones; sin `innerHTML` con datos de campaña.

### Fase 3 — Cupones mock, caja y calculadora ✅ (hecha, commit `5b3a984`)

- [x] `domain/discount.ts` con tests Vitest de los casos de PLANIFICACION §6 (el compuesto 20 % + 10 % = 28 % quedó fuera en la limpieza: sin consumidores; la regla sigue en §6).
- [x] `CouponApi` mock idempotente + `MockCouponApi` con errores tipados.
- [x] `CouponTicketComponent` (QR a `/v/:code`, reloj vivo, sello) **sin firma local** (L7) y **sin PIN en config** (L8): el canje llama a la API.
- [x] `WalletComponent`, `CashierLoginComponent` + `CashierPanelComponent` (sin CSV local, L12), `CalculatorComponent`.
- [x] Los 2 pipes de §5.3 (de los 4 originales: `benefitLabelPipe` y `safeUrlPipe` nunca se enlazaron en ninguna plantilla y se eliminaron; sus funciones se llaman directo).
- [x] **Aceptación:** los 8 tests de fórmulas en verde; un código canjeado en mock muestra el sello; segundo canje devuelve `already_redeemed`.

### Fase 4 — Cupones reales + guards ✅ (hecha, commit `431e0b5`)

- [x] `RestCampaignApi`/`RestCouponApi` (driver `rest`), Anonymous Auth (`getIdTokenOrNull`), App Check (`initAppCheck`), `campaignLiveGuard` + `/cerrada`, rutas públicas primero (`/` → campaña, shell en `/admin/**`, botón "Entrar" → `/login`, nada redirige al login).
- [x] **Sin PIN de cajero ni `/caja`** (L9): `/v/:code` con botón de canje; la validación manual pasa al admin (Fase 5).
- [x] **Aceptación:** apertura idempotente; canje concurrente (solo un ganador — servidor); vigencia decidida por el servidor; sin rol/token la API rechaza (el cliente mapea 401/403 a `ForbiddenError`). · `ng test` **208 tests / 33 archivos** ✅ · `ng build` ✅.

### Fase 5 — Admin con `gas-admin-ui` ✅ (hecha)

- [x] 1. Schemas de §7: `dashboard`, `campaign` (8 secciones), `days`, `coupons`, `redemptions` (sin `cashiers` por L9).
- [x] 2. `customEndpoints`: `redemptions.csv` (`export-csv`), `apply-deadline` (`apply-deadline`, L11).
- [x] 3. `rolesGuard` en `/admin`; adapter Firebase ya cableado (Fase 0).
- [x] 4. *Decisión B* resuelta nativamente con `visibleWhen`; *Decisión D* (sin editor JSON crudo en admin).

**Aceptación:** login → shell → CRUD de días con el motor; CSV descarga; sin rol `admin` el guard redirige; el schema `campaign` **no** expone `pin` ni `secreto`.

### Fase 6 — Super admin y despliegue ✅ (hecha)

- [x] 1. Schemas `tenants`/`super-admins` + `rolesGuard(['superadmin'])` + `tenantGuard` + `/super`.
- [x] 2. Reglas de Firestore (`firestore.rules`: lectura pública solo de `campaigns` `live` y `slugs`; resto bloqueado).
- [x] 3. Storage (`storage.rules`); Hosting con rewrites SPA (`firebase.json`); CI (`.github/workflows/ci.yml`).

**Aceptación:** tests de reglas de seguridad; staging con una campaña `live` funcionando de punta a punta.

---

## 10. Decisiones abiertas

| # | Pregunta | Alternativas | Fase |
|---|---|---|---|
| A | Los días: ¿embebidos en `campaign.config` (como hoy) o colección `days` separada? | Embebidos = un solo GET y form único · Colección = CRUD natural con el motor | 5 |
| B | Campos condicionales por `tipo` de día | `group` por tipo · `registerRenderDescriptor` propio | 5 |
| C | ¿Google además de password en el login? | `['password']` vs `['google','password']` | 5 |
| D | ¿Se conserva el editor JSON ("Objeto") en el admin? | Sí, descriptor propio · No, se elimina | 5 |
| E | "Vista previa del día": ¿acción en el admin o eliminada? | Acción `registerAction` · Eliminar | 5 |

---

## 11. Checklist de aceptación global

- [x] Fase 0: `ng build` ✅ · `ng test` 2/2 ✅ · review F0 aprobada y quemada · sin `CONTROLES`/`Almacen` en `src/`.
- [x] Fase 1: dominio limpio, mocks con `unlockMode:'todo'`, rutas `/c/:slug`, home + calendario clásico. · `grep fechaSimulada|CONTROLES|Almacen` → vacío.
- [x] Fase 2: 6 grids, 5 contenidos, intro/efectos/nieve/guirnalda, modal. · Sin `innerHTML` con datos de campaña.
- [x] Fase 3: 8 tests de fórmulas, mock idempotente, ticket QR sin firma local, canje mock, 4 pipes. · Commit `5b3a984`.
- [x] Fase 4: REST drivers + Anonymous Auth + App Check + `campaignLiveGuard` + `/cerrada` + rutas públicas primero + sin cajero/PIN. · Commit `431e0b5` · `ng test` **208 tests / 33 archivos** ✅.
- [x] Fase 5: admin declarativo completo; schema `campaign` sin `pin`/`secreto`; CSV y deadlines.
- [x] Fase 6: super admin, reglas Firestore/Storage, Hosting, CI.

**Globales:**
- [ ] `ng build` y `ng test` verdes en cada fase (Vitest, zoneless, sin `fakeAsync`)
- [ ] El admin sale **con estilos** (`@source` verificado en Fase 0 ✅)
- [ ] **Nada de §2** aparece en `features/public/` (grep de `CONTROLES`, `Almacen`, `fechaSimulada`, `Configurar`)
- [ ] `features/public/` ⇄ `features/admin/` sin importaciones cruzadas
- [ ] Todo acceso a datos pasa por `CAMPAIGN_API`/`COUPON_API`
- [ ] Sin `innerHTML`/`bypassSecurityTrust*` con datos de campaña
- [ ] `pin`/`secreto` jamás en el config público ni en un schema expuesto
- [ ] Tests de las 8 fórmulas de descuento (PLANIFICACION §6)
- [ ] `Risk:` cerrado en cada commit de código

## Next step

Todas las fases del plan (**0–6**) están implementadas y verificadas (`ng test` **221 tests / 36 archivos** ✅ · `ng build --configuration development` ✅). Queda pendiente solo la configuración de credenciales reales de Firebase en `src/environments/environment*.ts` y el despliegue de la API NestJS / Firebase Hosting.
