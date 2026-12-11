# Limpieza y reestructuración de `features/public`

Eliminate dead code, deduplicate shared logic, extract every inline SVG into its own component, and
reorganise folders/names so the public feature has one clear structure.
Branch `feat/migracion-angular` (no push) · delivery **stacked to main** (carried from L7 of
`migracion-html-angular`) · runner `npx ng test --watch=false` + `npx ng build --configuration
development` + `npx tsc --noEmit`.

## Specs

- **S1 — Duplicated and miswired code.** Anchor (verbatim): *"hay codigo repetido o mal conecetado"*.
  Acceptance: `STATE_LABEL` and the `Día N: …` label are defined in exactly one place; the grid
  delegation block (`estado()`, `esHoy()`, `glifo()`, `abrir`) is defined in exactly one place and
  reused by all six strategies plus the board; no exported symbol exists with zero non-spec
  importers; `ng test`, `ng build`, `tsc --noEmit` all green.
- **S2 — SVGs are components.** Anchor (verbatim): *"los svg debed de serc omponetes tambie n"*.
  Acceptance: no `<svg>` markup inside a `template:` or `styles:` string in any `.ts` file; every
  SVG lives in the `.html` of its own component; the gift-box artwork exists in exactly one source
  location and is reused by the decoration layer and the loading animation.
- **S3 — One clear structure.** Anchors (verbatim): *"fakta una oirganizaion clara"* · *"veo que no
  hay una esturctura clara"*. Acceptance: `calendar-shell/` no longer exists and each of its files
  lives under the folder that owns its concern; every folder in `features/public/` has exactly one
  stated purpose (map documented in the Log); every component declares `templateUrl` (and `styleUrl`
  when it has styles) instead of an inline `template:`/`styles:` string.
- **S4 — Unused code removed.** Anchor (verbatim): *"veo muchos componetes qu no se usan y que
  podrian simplificarse"*. Acceptance: zero exported functions/classes/pipes with no non-spec
  importer; `PLAN-FASES-ANGULAR.md` §5.3 and its checklist updated to match what is actually shipped.
- **S5 — Scope of the restructure.** Anchor (verbatim, answer to the scope question): *"Completa:
  carpetas y nombres"*. Acceptance: every component class carries the `Component` suffix; no service,
  pipe or pure function does.

### Assumptions (flagged, not user-confirmed)

- **A1**: the two never-bound pipes (`benefitLabelPipe`, `safeUrlPipe`) are deleted rather than wired.
  Their underlying functions `benefitLabel()` and `safeUrl()` are already called directly where the
  behaviour is needed (`mock-coupon-api.ts:80`, `content/{imagen,enlace,video}.ts`,
  `shell/social-wall.ts`), so §5.3's *intent* survives while the dead wrapper goes away. S4 requires
  the plan to be updated to record this.
- **A2**: `@keyframes` declared in both `src/styles/public-theme.css` and component styles are
  **out of scope**. Angular scopes component styles, so a same-named keyframe in a component is not
  provably redundant with the global one; deduping them risks breaking animations for no user-visible
  gain. Recorded as a follow-up, not attempted.
- **A3**: inline `template:` on small pure-markup atoms is normalised to `templateUrl` too (S3), even
  though it adds files, because mixed conventions were part of the reported problem.

## Tasks

- [x] T1 · S4 · inline · Delete dead exports: `descuentosCompuestos`, `BenefitLabelPipe`,
      `SafeUrlPipe` (+ their spec blocks) and update `doc/PLAN-FASES-ANGULAR.md` §5.3. · Commit `5f3aa59`.
- [x] T2 · S1 · inline · Extract shared cell label and grid delegation into one module reused by
      `DayCell`, `ShapeCell`, the six grids and `CalendarBoard`. · Commit `05c9a4c`.
- [x] T3 · S2 · delegated ×2 (parallel, disjoint surfaces) · T3a move the five
      `loading-screens/animations/*` SVG `template:` strings to `.html`; T3b split the eight inline
      SVGs of `decoration-layer.ts` into shape components under `features/public/effects/shapes/`.
- [x] T4 · S3,S5 · delegated (cascading import rewrites) · Fold `calendar-shell/` into `calendar/` + `effects/`, move modal and
      loading screens under `overlays/`, add the `Component` suffix everywhere, normalise
      `template:`/`styles:` → `templateUrl`/`styleUrl`. Runs last: it rewrites import paths for
      everything T1–T3 created.
- [x] T5 · S1–S5 · inline · Full verification: `ng test`, `ng build`, `tsc --noEmit`, plus greps
      proving S1–S5 (no inline `<svg>` in `.ts`, no zero-importer export, `calendar-shell/` gone,
      `*Component` suffix on every component, folder map recorded). · Commit `43791a8`.

## Log

- **L1** (petición original, verbatim) "hay codigo repetido o mal conecetado ademas los svg debed de
  serc omponetes tambie n y fakta una oirganizaion clara veo muchos componetes qu no se usan y que
  podrian simplificarse veo que no hay una esturctura clara . realiza una limpieza y conncecion de
  las cosas"
- **L2** (alcance, verbatim) Pregunta: "Dijiste que falta una organización clara y que no hay
  estructura. Eso puede ir desde solo limpiar el código hasta mover carpetas y renombrar
  componentes, y adivinar mal me costaría rehacer todo. ¿Hasta dónde llego?" → respuesta:
  **"Completa: carpetas y nombres"**.
- **L3** (mapa, solo lectura) Hallazgos verificados por el padre antes de escribir:
  `descuentosCompuestos` sin importadores no-spec (`domain/discount.ts:37`); `benefitLabel` y
  `safeUrl` en cero plantillas `.html` (solo `pipes.spec.ts`); `STATE_LABEL` + `etiqueta` idénticos
  en `day-cell.ts:5-9,33` y `shape-cell.ts:5-9,47`; bloque `estado/esHoy/glfw/abrir` repetido en los
  6 grids y `calendar-board.ts`; 17 componentes con `template:` string vs 31 con `templateUrl`;
  mezcla de convención de nombres (`Wallet`, `Chimney`, `Snow` frente a `DecorationLayerComponent`,
  `LoadingOverlayComponent`). Descartada la alerta del explorador sobre `ShapeCell.abrir` sin
  ligar: **sí** está encadenado celda → grid → board en los seis diseños
  (`grids/*.html` + `calendar-board.html:3-21`).
- **L4** (hallazgo durante T1) El `ng test` era **flaky**: en suite completa fallaban tests de
  `app-check.spec.ts` / `rest-campaign-api.spec.ts` según el orden de corrida (4 de 7 corridas),
  pero pasaban 3/3 aislados. Causa raíz verificada: el builder `@angular/build:unit-test`
  `isolate` **default `false`** (schema: *"Defaults to false to align with the Karma/Jasmine
  experience"*), así que todos los specs comparten registry de módulos y el `instance` a nivel de
  módulo de `core/auth/app-check.ts:16` (más las mutaciones de `environment`) fugan entre archivos.
  Preexistente, no causado por T1 (el baseline con stash daba 3/3 verde solo por azar de orden).
  **Fix:** `angular.json` → `"test": { "options": { "isolate": true } }`. Verificado: 4/4 corridas
  verdes con 232 tests, ~15 s (antes ~13 s).

- **L5** (T1+T2 completados) T1: borrados `descuentosCompuestos` (`domain/discount.ts` +
  bloque del spec), `BenefitLabelPipe` y `SafeUrlPipe` (archivos y bloques de spec en
  `pipes.spec.ts`); `benefitLabel()`/`safeUrl()` de dominio se conservan (los consumen
  `mock-coupon-api.ts`, `content/{imagen,enlace,video}.ts`, `shell/social-wall.ts`). `doc/PLAN-FASES-ANGULAR.md`
  §5.3 actualizado (quedan solo `daysLeftPipe` y `couponStatusPipe`; nota de que `benefitLabel` y
  `safeUrl` son funciones llamadas directamente). T2: nuevo
  `src/app/features/public/calendar/cell-shared.ts` con `STATE_LABEL`, `cellEtiqueta(dia,
  estado)` y `bindCalendarioDelegados(calendar)`; `DayCell`/`ShapeCell` usan `cellEtiqueta`;
  los 6 grids + `CalendarBoard` usan `bindCalendarioDelegados` (los métodos `estado/esHoy/glifo`
  pasaron de 7 copias a una). `abrir(dia)` del board no estaba duplicado (solo lo define el
  board); no se tocó. Verificación T1+T2: `tsc --noEmit` ✅, `ng test` 232/232 ✅
  (tras el fix de `isolate: true`).
- **L6** (T3 completado) T3a: los 5 componentes de `loading-screens/animations/*` pasaron de `template:` a `templateUrl: './<name>.html'`; se crearon 5 `.html` hermanos (regalo, santa, galleta, avion, arbol). T3b: los 9 `<svg>` de `decoration-layer.ts` se extrajeron en 9 shape components bajo `src/app/features/public/effects/shapes/` (garland, pine, mistletoe, ornament-left, ornament-right, gift-left, candy-cane, gift-right, stocking); `decoration-layer.ts` ahora los renderiza vía sus selectors. Verificación: `tsc --noEmit` ✅, `ng test` 232/232 ✅, grep sin `<svg` en ningún `template:` de `.ts`.
- **L7** (T4 completado) Moves: `calendar-shell/atmosphere/{decoration-layer,santa-fx}` →
  `features/public/effects/`; `calendar-shell/calendar-actions/calendar-actions` →
  `features/public/calendar/calendar-actions.ts`; `shell/modal.*` y `loading-screens/*`
  (loading-overlay, animations, loading-screen.service) → `features/public/overlays/`.
  Renames: +sufijo `Component` en todas las clases de componente (App, PublicLayout,
  CouponView, CouponDay, CouponTicket, DayCell, ShapeCell, CalendarBoard, ClassicGrid,
  PuzzleGrid, TetrisGrid, TreeGrid, HandMapGrid, MosaicGrid, Chimney, Guirnalda,
  CampaignHeader, SocialWall, Snow, Snowman, EffectsLayer, HouseFooter, VideoDay, ImageDay,
  MessageDay, LinkDay, ContentRenderer, CampaignClosed, Wallet, UiBadge, UiButton,
  UiPill, UiModalShell, UiStepCard). Normalización: los 12 `.ts` con `template:` inline
  (y `ui-modal-shell` con `styles:`) pasaron a `templateUrl`/`styleUrl` con sus `.html`/`.css`
  hermanos. Verificación: `tsc --noEmit -p tsconfig.app.json` ✅,
  `ng test` 232/232 ✅, grep sin `template:`/`styles:` inline en `.ts` y sin `calendar-shell/`.
- **L8** (T5 completado + mapa de carpetas) Estructura bajo
  `src/app/features/public/`: `calendar/` (board, 6 grids, celdas, cell-shared,
  calendar-actions), `cashier/`, `closed/`, `content/`, `effects/` (shapes/ + decoration-layer +
  santa-fx), `landing/` (landing-header, landing-page, login-modal), `overlays/`
  (modal, loading-overlay, animations, loading-screen.service), `shell/` (header, footer,
  chimney, guirnalda, effects layer, snowman, social-wall, effects service), `wallet/`,
  `shared/` (campaign-theme), y `public-layout.*` en la raíz. Verificación: `npx tsc
  --noEmit -p tsconfig.app.json` ✅, `npx ng test --watch=false` 232/232 ✅,
  `npx ng build --configuration development` ✅; greps: sin `<svg` en ningún `template:` de
  `.ts`, sin `template:`/`styles:` inline en `.ts`, sin `calendar-shell/`, sin export sin
  importador no-spec (T1), `STATE_LABEL`/`cellEtiqueta`/`bindCalendarioDelegados` únicos
  (T2).
- **L9** (retiro de la calculadora, pedido explícito del usuario) Eliminada la feature
  `features/public/calculator/` (`calculator.ts`, `calculator.html`, `calculator.spec.ts`),
  la variante `kind: 'calculadora'` de `ModalView` y su rama en `overlays/modal.html`,
  el import y el `imports[]` de `ModalComponent`, y el test asociado en
  `shell/modal.spec.ts`. Con ella quedaron sin uso real las fórmulas de
  `domain/discount.ts` (solo las referenciaba su propio spec), así que se eliminaron
  `discount.ts` y `discount.spec.ts`. Docs actualizados: `doc/PLAN-FASES-ANGULAR.md`
  (alcance público, nav, árbol de carpetas, mapa HTML→componentes, Fase 3).
- **L10** (paridad SVG + interacciones de la spec, alcance elegido por el usuario)
  RED: compile error (`Could not resolve "./shape-reaction"`, `no exported member
  'pineNeedles'`) y 12 aserciones fallando en 4 specs. GREEN: `shape-reaction.ts`
  (tabla `SHAPE_REACTIONS` con los mensajes/emojis verbatim de `Deco.tocar`,
  `wobble()`, `reaccionar()`) + listener delegado `(click)` en `decoration-layer`
  (`data-shape` en 8 formas, `data-bulbo` en los bulbos; capa sigue `aria-hidden`
  sin `tabindex`, así que los shape components siguen presentacionales);
  `pineNeedles()` con las 18 agujas paramétricas de `rama()`; muñeco y chimenea
  como `role="button"` + `tabindex="0"` + Enter/Espacio con frases y confeti de la
  spec; `social-wall` oscila el link y tira confeti sin `preventDefault`;
  `prefersReducedMotion()` y `centroDe()` exportados desde `effects.service.ts`;
  paridad SVG: viewBox `0 0 200 210` y `[stroke-dasharray:700]` en `arbol-animation`,
  sin clase `nombre` ni `role="img"`/`aria-hidden` en las 4 animaciones de intro,
  `.escena` con `aria-hidden="true"`. Test obsoleto `'ornaments and garland bulbs
  are inert'` eliminado de `loading-screens.spec.ts` (fijaba lo contrario); su
  cobertura pasó a `shape-reaction.spec.ts`. Correcciones post-RED: `?? null` en
  `closest()` (TS2345), aserciones de `confeti()` ajustadas a una partícula por
  emoji, y pares de agujas `i`/`i+1` en el spec del pino. Verificación: `npx ng
  test --watch=false` 240/240 ✅, `npx tsc --noEmit -p tsconfig.app.json` ✅,
  `npx ng build --configuration development` ✅. Commit `77739d7` (sin el seed
  `mock-campaign.seed.ts` ni las borraciones de `doc/`).
