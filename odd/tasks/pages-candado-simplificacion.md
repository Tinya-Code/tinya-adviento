# Páginas públicas, candado del calendario y simplificación

Put every public route component under `src/app/pages/`, make the advent calendar show its real
lock state, and delete shell components that only forward to another component.
Branch `feat/migracion-angular` (no push) · delivery **stacked to main** · runner
`npx ng test --watch=false` + `npx tsc --noEmit -p tsconfig.app.json` +
`npx ng build --configuration development`.

## Specs

- **S1 — Calendar lock state.** Anchor (verbatim): *"arregal el tema de que los regalos del
  calendario no tine el cantdao o cosas asi nose pero veo que no tine ecandato asi que reduece y
  elimpia"*. Diagnosis (verified): `calendar.store.estado/glifo` is a faithful port of
  `doc/calendario-adviento-v2.html:671-674`; the advent seed was `unlockMode: 'todo'`
  ("Todo abierto (pruebas)"), so no cell is ever `bloqueada` and 🔒 never shows. The spec's own
  config uses `modo:"fecha"` (`doc/calendario-adviento-v2.html:461`). Acceptance: with the advent
  seed on `unlockMode: 'fecha'` and `fechaInicio: 2026-12-01`, days after today render `bloqueada`
  with 🔒 (and the open-day guard refuses them); today and past days render `libre`; tests that
  pinned `'todo'` or opened future days are adjusted to the new seed; `ng test`, `tsc`, `ng build`
  green. `doc/calendario-adviento-v2.html` is never modified.
- **S2 — Delete shell components that only forward.** Anchor (verbatim): *"elimnar compontes que
  separan demasiado as cosas como src/app/features/public/effects/santa-fx.ts que solo refrencia
  lo cual me parece inadecuado"*. Acceptance: `santa-fx.ts`/`santa-fx.html` are gone;
  `effects-layer` renders `SantaAnimationComponent` directly; the forwarding-only test in
  `loading-screens.spec.ts` is removed (its coverage lives in `effects-layer.spec.ts`); no other
  exported symbol has zero non-spec importers introduced by this change; suite green.
- **S3 — Public pages live in `src/app/pages/`.** Anchor (verbatim): *"src/app/ ahi poner la
  carpeta page y poner @src/app/features/public/landing/  por que que este junto con los demas lo
  veo muy nose todo esta desornado y hay mucho codigo disperso"*, scoped by the user's choice
  **"Todas las páginas públicas (Recomendado)"**: `pages/{landing,calendar,wallet,cashier,closed}`
  hold the route components, `public-layout` moves with them as the routed shell;
  `features/public/` keeps only shared blocks (`shell`, `effects`, `content`, `overlays`,
  `shared`). Acceptance: no route component remains under `features/public/`; `app.routes.ts`
  points at `./pages/...`; all imports and seam specs updated; `tsc`, suite, and build green.

## Tasks

- [x] T6 · S1 · inline · Switch the advent seed to `unlockMode: 'fecha'` and adjust the tests that
      pinned `'todo'`/opened future days (`campaign.store.spec:41`, `calendar.store.spec:90`).
- [x] T7 · S2 · inline · Delete `santa-fx`, render `SantaAnimationComponent` from `effects-layer`,
      drop the forwarding test from `loading-screens.spec.ts`.
- [x] T8 · S3 · inline · `git mv` the five public pages plus `public-layout` to
      `src/app/pages/`, rewrite imports/routes/seam specs, verify with `tsc` + full suite + build.

## Log

- **L1** (petición original, verbatim) "veo muchos archivos que pueden simplificarse con eso me
  refiero a elimnar compontes que separan demasiado as cosas como
  src/app/features/public/effects/santa-fx.ts que solo refrencia lo cual me parece inadecuado y
  veo mucha redundacnia limpia el proyecto y arregal el tema de que los regalos del calendario no
  tine el cantdao o cosas asi nose pero veo que no tine ecandato asi que reduece y elimpia ademas
  de organizar bien el codigo . src/app/ ahi poner la carpeta page y poner
  @src/app/features/public/landing/  por que que este junto con los demas lo veo muy nose todo
  esta desornado  y hay mucho codigo disperso"
- **L2** (decisión del usuario, verbatim) pregunta "Para la carpeta `src/app/pages/`: ¿qué alcance
  tiene la reorganización?" → respuesta "Todas las páginas públicas (Recomendado)".

- **L3** (T6, S1): RED — test nuevo "locks future days with the shipped advent seed" en
  `calendar.store.spec` fallaba (`estado(15)` daba `libre`). GREEN — `aviento.json`
  `unlockMode: 'todo'` → `'fecha'` (la spec trae `modo:"fecha"` en `:461`; hoy 10/12 → días 1-10
  `libre`, 11-24 `bloqueada` con 🔒, como el prototipo). Tests ajustados: el de "unlocks every day"
  ahora pinncea el modo con un override explícito `unlockMode: 'todo'` (antes dependía de la
  semilla) y `campaign.store.spec` espera `'fecha'`. `mock-campaign.seed.ts` no se toca (archivo
  del usuario, sin importadores — queda documentada la divergencia: el JSON servido manda).
  Verificación: `ng test` 246/246 ✅, `tsc` ✅, `ng build` ✅.

- **L4** (T7, S2): sin RED nueva — es refactor puro (borrar un componente-cascarón); la
  cobertura de la frase vive en `effects-layer.spec` ("renders Santa at its fixed screen
  position" assertea que el texto llega al DOM). `effects-layer` importa y renderiza
  `SantaAnimationComponent` directo (`[globo]`); borrados `santa-fx.ts`/`santa-fx.html`;
  eliminado el test de reenvío de `loading-screens.spec` y su import. Verificación: `ng test`
  245/245 ✅ (246 − 1), `tsc` ✅, `ng build` ✅.

- **L5** (T8, S3): `git mv` de `landing/`, `calendar/`, `wallet/`, `cashier/`, `closed/` y
  `public-layout.*` a `src/app/pages/` (54 archivos). Codemod de imports (26 archivos) que
  resuelve cada relativo contra la ubicación vieja y lo reexpresa desde la nueva; además
  `app.routes.ts` (6 lazy imports → `./pages/...`), `content/cupon.ts`, `fase3-seam.spec.ts` y 3
  specs que leen templates con `fs.readFileSync` (rutas string). `features/public/` queda solo con
  bloques compartidos: `shell`, `effects`, `content`, `overlays`, `shared` + los seam specs.
  Nota: el primer intento de codemod pasó 3 veces y reescribió imports ya correctos → se revirtió
  con `git checkout HEAD -- src/app` (preservando `campaign-header.html`, `house-footer.html` y
  `mock-campaign.seed.ts` desde un scratch) y se reaplicó en un solo pasó. De paso se cerró el
  commit T4 incompleto: `house-footer.html` (template podado) no había entrado en `d506264` →
  `47898aa`. Verificación: `ng test` 245/245 ✅ (42 archivos), `tsc` ✅, `ng build` ✅.

Árbol final: `src/app/{pages,features,core,data,domain,schemas,shared}`; `pages/` = componentes de
ruta (`landing`, `calendar`, `wallet`, `cashier`, `closed`, `public-layout`); `features/public/`
= bloques compartidos; `features/admin/` sin cambios.
