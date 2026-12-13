# Admin product pass — scoping, naming and approved review corrections

Objective: apply the owner's approved corrections from the review round — superadmin tenant
context, product-language renames, admin password update, embed-video day type, dashboard/plan
pruning, and dark tokens shipped by `gas-admin-ui`.
Branches: front `feat/migracion-angular`, API `feat/user-registration-phone-login`,
package repo `gas-admin-ui` (own repo).
Delivery: **stacked-to-main** (owner chose "PRs apilados a main"; one slice per work-unit commit,
each slice its own PR against main, chained; forecast > 400 authored lines).
Test runners: front `npm test` (ng test), API `npm test` (vitest), package `npm test`.

## Specs

S1 — Product-language renames (approved: «si» to «Negocio»; options «Enlace del día», «Canjes»).
- `Arrendatario`/`Arrendatarios` → `Negocio`/`Negocios` (owner: "los arrendatarios que creo que
  deberian cambir de nombre… o nose como seria u corecto nombre"; approved answer "si" to «Negocio»).
  Sites: `tenants.schema.ts:8-9,48`, `super-admins.schema.ts:35,81`.
- `ID del arrendatario` → `ID del negocio` (`tenants.schema.ts:48`, `super-admins.schema.ts:35`).
- `URL de medios o destino` → `Enlace del día` (owner: "URL de medios o destino eso seria el nombre
  de texto o que ? no entiendo vien eso"; chosen "«Enlace del día» (Recomendado)").
- `Redención`/`Redenciones` → `Canje`/`Canjes` on the redemptions resource labels (chosen
  "«Canjes» (Recomendado)"). API endpoint paths (`/admin/campaigns/current/redemptions*`) are a
  shared contract and stay unchanged; UI labels only. Column/field labels `Fecha de redención`
  → `Fecha de canje` on redemptions, coupons `usedAt`, and dashboard widget labels
  (`Redenciones totales` → `Canjes totales`, `Tasa de redención` → `Tasa de canje`).

S2 — Superadmin tenant context (chosen: "Contexto de negocio (Recomendado)").
- A `Negocio` selector in the superadmin shell. Without an active business the views `campaign`,
  `days`, `coupons`, `redemptions` are hidden for the superadmin; with one selected they enable and
  show only that tenant's data ("como si yo estuviera entrando desde admin cualqueira").
- Owner verbatim basis: "days eso ya no seria visible para el super admin pero habria que pensar en
  una forma de editar seleccionando un negocio y poder ver los dias entre otras cosas… pensar en
  algo general que permita hacer esto especifico"; "cupones no deberia de verlo el super admin a mnos
  que ntre al tenant, lo mismo para dias y ajustes de campaña".
- General mechanism: a session-level active-tenant context; resources declare the requirement and
  the shell enforces it (mechanism must be reusable, not per-view special-casing). Superadmin keeps
  only `super-admins` and `tenants` (businesses) as its own views.
- Data scoping: every request from an enabled view must be filtered by the active tenant
  (API already reads `@Query('tenantId')` and exposes `/admin/campaigns/current/*`).

S3 — Direct admin password update (chosen: "Cambio directo (Recomendado)").
- Owner: "en la edicion de admin tambien ahora me permite creo setear un contraseñao nose ya existe
  un sistema para poder actualizar una contraseña ?" — today `UpdateSuperAdminDto` has no `password`
  and the form field is create-only (`hiddenOn: 'update'`).
- Add: `password` optional on the update DTO (API), service path that re-hashes and updates Firebase
  Auth + `passwordHash`, and an edit-mode field on `super-admins` schema (write-only, never echoed:
  response must not return any password material).

S4 — Embed-video day type (chosen: "Sí, tipo video (Recomendado)", which states "Requiere actualizar
la spec").
- Owner: "estaba pensado en otro tipo que tambien tiene qu ver con los enlaces para que defrente
  rendericen el ideo ya sea de facebook , tiktok, y youtuve eliguiendo que van a renderizar entre
  otras cosas".
- New day `tipo: 'video'` with provider + video URL/ID; the public calendar renders the embedded
  player in place instead of a link button. Covers YouTube, TikTok, Facebook. Update
  `doc/calendario-adviento-v2.html` spec (owner authorized via the chosen option) and the 12-day
  template/factory types, admin `days` schema, API `DayContent` DTO/types, public renderer.

S5 — Dark tokens owned by the package (direction agreed after owner question: "en si el paquete
debe de tener ya definido el o losk tokends no? por que deberi de definirlo otra ves en este
projecto ? amenos que solo sea el import del archivo").
- `gas-admin-ui` ships the dark overrides itself (`:root[data-theme='dark']` tokens for the
  semantic palette: surface, surface-raised, neutral, danger/success/warning/info adjustments),
  documented in its README; the consumer imports it with a single import line.
- Brand tokens (`--color-primary`) stay consumer-owned in both modes; consumer may override.
- Verify the toggle actually changes visuals end to end (`ThemeService` sets `data-theme` on
  `<html>`; tokens must resolve under it).

S6 — Admin dashboard keeps only the QR wallet (owner: "el admin , no esneceario que tenga los kpis
solo el widllet para lectura del qr").
- Remove widgets `totalOpens`, `totalRedemptions`, `redeemedToday`, `redemptionRate` from
  `dashboard.schema.ts`; keep only `scanRedeem`. Update `schemas.spec.ts` pins accordingly.

S7 — Remove `plan` (owner: "en este caso los palnes no es necesario").
- Drop `plan` from: front `tenants.schema.ts` (field, list column, select), API
  `TenantRecord`/`CreateTenantDto`/`UpdateTenantDto`, `super-tenants.service.ts` defaults, seed
  hardcode, fixtures (`json/admin/tenants.json`), and related specs/docs.
- Not in this feature (owner has not marked them yet): dead data `canje.pin/secreto`,
  `fechaSimulada`, `modo`, `colores`, `redes`, `contacto` — awaiting his list.

## Tasks

| ID | S# | Route | Status | Commit |
|----|----|-------|--------|--------|
| T1 | S1 | inline | done | `28e0266` |
| T2 | S6 | inline | done | `652982f` |
| T3 | S7 | inline | done | API `c83dd51`, front `ee0c16e` |
| T4 | S3 | inline | done | API `9715106`, front `f6a1c76` |
| T5 | S5 | delegated (package repo) + inline (consumer import) | done | package `60e1e5b` + release `a325913` (gas-admin-ui), front `ff30259` |
| T6 | S4 | inline | done | API `52d8a19`, front `9342959` |
| T7 | S2 | delegated (writer: context backstop — long session, single bounded unit with a full design handoff) | done | `d1a1cfb` |

## Log

L1 (user, review round): "si corrige eso pero antes dime como se maneja el tema de los planes? en
este caso los palnes no es necesario asi qeu ademas de eso dame un listadto de todos los datos que
manejan asi puedo darte correccion de los objetos para ver que dato o sass son incesasarias . tambien
el admin , no esneceario que tenga los kpis  solo el widllet para lectura del qr ademas hay alguno
nombres que no me termina de convencer por que veo nombres como inquilino y otras cosas que creo para
el producto que ofresco no tienen sentido y no son significativos"

L2 (user, scoping/naming round): "days eso ya no seria visible para el super admin  pero habria que
pensar en una forma de editar seleccionando un negocio y poder ver los dias entre otras cosas en si
la funcionalidad que se pide seria pensarlo en casos generales y poder hacerlo para este caso en
concreto osea pensar en algo general que permita hacer esto especifico. lo mismo creo es para los
cupones por que de por si me mustran todos los cupones cusnod soy super admin pero deberi de entrar
como digo en un tennat y solo ver sus datos y ahi se habilita las demas vistas especificas como si yo
estuviera entrando desde admin cualqueira pero tambein el super admin debri de tener solo la creacion
admin y superadmins los arrendatarios que creo que debri de cambir de nombre a usuarios que en
realidad son los admin , o nose como seria u corecto nombre. redenciones sino entinedo que es y por
que tinen ese snombre pero en si esa vista no le aporta nada al super admin. cupones no deberia de
verlo el super admin a mnos que ntre al tenant, lo mismo para dias y ajustes de campaña. tambien creo
que en el paquet hay un problema con los estilo pro que el tema de oscuro o blanco o segun el sistema
no funciona asi como los estilos creo de algunos fomrulairon no estan bien en el consumidor que es
este proyecto, en la edicion de admin tambien ahora me permite creo setear un contraseñao nose ya
existe un sistema para poder actualizar una contraseña ? y en el schema de super admin veo esto {
      key: 'tenantId',
      type: 'relation',
      label: 'Arrendatario',
      required: true,
      source: { resource: 'tenants', labelField: 'name', valueField: 'id' },
      width: 4,
    },  no entinedo eso. en dias veo que se maneja el tipo de enlace , URL de medios o destino -
significa que eso al precionarlo redirige ? si reedirige creo qu estaria bien pero estaba pensado en
otro tipo que tambien tiene qu ver con los enlaces para que defrente rendericen el ideo ya sea de
facebook , tiktok, y youtuve eliguiendo que van a renderizar entre otras cosas . URL de medios o
destino eso seria el nombre de texto o que ? no entiendo vien eso"

L3 (user, bundled decisions — answers to the 6-question sheet): S2 "Contexto de negocio
(Recomendado)"; S3 "Cambio directo (Recomendado)"; S4 "Sí, tipo video (Recomendado)"; S1 url label
"«Enlace del día» (Recomendado)"; S1 rename "«Canjes» (Recomendado)"; S5 asked whether the package
should own the dark tokens.

L4 (user, rename approval): "si, ademas lanza esas cosas que me haces preguntas y me das opciones
para poder decirte loq ue tiene que hacer segun lo que me diste" — approved «Negocio» and asked for
bundled decision sheets instead of scattered questions.

L5 (decision, dark tokens): owner's instinct confirmed — the package ships the dark palette
(semantic tokens are engine design, not consumer brand); the consumer adds one import line.

L6 (user, delivery strategy): chose "PRs apilados a main (Recomendado)" — stacked-to-main.

L7 (progress): T1 `28e0266` (renames, front 277/277), T2 `652982f` (dashboard wallet-only,
front 278/278), T3 API `c83dd51` + front `ee0c16e` (plan removal; API 58/58 + build + lint clean
on touched files, front 279/279 + build; `doc/api-nestjs-firebase.md` edits left uncommitted with
the preexisting untracked doc). Risk lines: T1 `Risk: none`, T2 `Risk: none`,
T3 `Risk: item 3` (removes `plan` from the `/super/tenants` response contract — owner-requested).

L8 (progress): T4 API `9715106` + front `f6a1c76` (S3 direct password update). Mechanism validated
in the form engine: two fields sharing key `password` with complementary `hiddenOn` (`update`/
`create`) leave exactly one live per mode; hidden fields leave validation and payload. API:
`UpdateSuperAdminDto.password?` (whitelist requires the declaration), `updateAdmin` hashes first,
writes Firestore, then `auth.updateUser`, with compensating rollback `docRef.set(current)` if the
Auth call fails; response never echoes password material. Front: update-only field «Nueva
contraseña» (optional, blank keeps current). Evidence: API 60/60 + build + lint clean on touched
files; front 280/280 + build. Note: `src/super/dto/super-admin.dto.ts` was preexisting-untracked
skeleton and is now tracked — T4 modifies `UpdateSuperAdminDto`, the change cannot land without
the file (same situation as `tenant.dto.ts` in T3). Risk: item 2 (rotates an admin credential in
Firebase Auth).

L9 (progress): T5 package half `60e1e5b` in `gas-admin-ui` (S5). Ships
`projects/gas-admin-ui/src/styles/dark.css` — a single unlayered `:root[data-theme='dark']`
block (unlayered on purpose: Tailwind emits the light tokens inside `@layer theme`, and an
unlayered rule always wins) overriding exactly the semantic palette: surface `#0b1220`,
surface-raised `#141d2f`, neutral `#cbd5e1`, neutral-light `#94a3b8`, danger `#f87171`,
success `#4ade80`, warning `#fbbf24`, info `#60a5fa`. `--color-primary` is NOT touched
(brand is consumer-owned, per S5). ng-packagr `assets` copies it to
`dist/gas-admin-ui/styles/dark.css`; README step 5 documents the consumer import and the
optional consumer-side primary override. Spec `dark.spec.ts` (7 tests) pins: exactly one
selector `:root[data-theme='dark']`, that selector matches what `ThemeService` writes on
`<html>`, exact token set (no more/no less), no `--color-primary`, every value differs from
the light default, and WCAG ≥4.5:1 for text-on-surface and surface-on-each-tone. Evidence:
package 685/685 (+7) and build, dist contains `styles/dark.css`. RED→GREEN observed (first
RED was ENOENT on the missing file; a `new URL('<literal>', import.meta.url)` got rewritten by
Vite as an asset import and threw `ERR_INVALID_URL_SCHEME` — the path must sit in a variable,
same as `composer-imports.spec.ts`). Front half (import in `src/styles.css` + end-to-end
toggle check) is blocked: the installed `@tinya-code/gas-admin-ui@0.2.0-alpha.42` from the
registry has no `styles/` dir, so the user publishes the next alpha first (his decision, he
chose to run the release himself). Finding for the front when it lands: `text-primary` /
`bg-primary` measure 3.86:1 against the dark surface `#0b1220` (brand blue stays `#1d69f0`),
below 4.5:1 — S5 allows the consumer to override `--color-primary`, so the front will add its
own dark block (documented in README step 5). Separate pre-existing finding, NOT in this
feature: the front's `theme.css` never defines `--color-accent`/`--color-accent-text` although
the engine's warning badge uses `bg-accent/20 text-accent-text` — Tailwind emits no such
utility, so warning badges render without background in both modes; awaiting the owner's list
before touching it.

L10 (progress): T6 API `52d8a19` + front `9342959` (S4 embed-video day type, committed with the
verifier's regression probes amended in). Domain: `DayType` gains `'video'`, `VideoProvider =
'youtube'|'tiktok'|'facebook'`, `DayContent.provider/videoUrl` on both repos. `embedUrl(provider,
value)` in `src/app/domain/url.ts` builds only allowlisted embeds — YouTube →
`youtube-nocookie.com/embed/{id}` (bare 11-char id, youtu.be, watch?v=, shorts/embed/live),
TikTok → `tiktok.com/embed/v2/{id}` (bare digits or `/video/{id}`), Facebook →
`plugins/video.php?href=` (host facebook.com/fb.watch); unknown provider, unsafe scheme or
foreign host → `''`. New card `cards/video.ts`/`video.html` renders the iframe through
`DomSanitizer.bypassSecurityTrustResourceUrl` — justified because `embedUrl()` reconstructs the
URL from an allowlisted provider + regex-validated id, so raw campaign text can never reach
`src` — with an `<a class="btn">Ver video</a>` fallback when `embedUrl` is `''` but
`safeUrl(videoUrl)` is valid; `content-renderer` `@case ('video')`; `effects.service.ts` case
(confetti 🎬🍿⭐ + aviso «¡Un video para ti!»). Admin schema: `Video` option in the tipo select
and filter; `provider` (select, default `youtube`, required) + `videoUrl` (text, required,
accepts URL or bare id) both `visibleWhen tipo eq video` — the engine's `visibleWhen` uses the
same `hidden()` as `hiddenOn`, so they leave validation and the payload for other types.
API DTOs declare both (`ValidationPipe({ whitelist: true })` would strip them silently).
Spec doc `doc/calendario-adviento-v2.html` updated: `TIPOS.video` campos, `CONTENIDOS.video`
rewritten to `provider`+`videoUrl` with the three embeds (Vimeo/`<video>` fallback removed),
`ETQ` labels, day editor gains a `select` branch for `provider`. Evidence: front 290/290
(+4: 6 behaviour tests + 4 security probes) + build; API 65/65 (+3 whitelist probes) + build +
lint clean on touched files; doc JS `node --check` OK. RED→GREEN observed (compilation TS2322
on the new union member, then assertions `expected [...3 types] to include 'video'`,
`effect for video: expected 63 to be greater than 63`, `expected undefined to be
'https://www.youtube-nocookie.com/embed/…'`, then `No matching export … "embedUrl"`).
Independent verifier: **PASS S4-1…S4-9, 0 change-caused defects**; its one blocker was a
`home/` dir npm left in the workspace during probing (12K of logs) — removed by the parent;
both of its probe specs were copied from scratch into the repos and are part of the amended
commits. RDD assess front: `medium / under_budget` (no review). Risk: item 2 (introduces a
DomSanitizer bypass for the video iframe; mitigated by `embedUrl()` allowlist + id regex,
pinned by 12 `url.spec.ts` cases + 4 probes + the fallback rendering test).

L11 (progress): T7 front `d1a1cfb` (S2 superadmin tenant context, delegated writer) — 19 files,
555+/9−. Declaration `access: { requiresTenant: true }` on exactly campaign/days/coupons/
redemptions via the new `TenantScopedSchema` type; enforcement through
`TenantAwareAuthService.canAccess` override (the engine's Sidebar `menuItems` and the resource
route guard both call it — one point hides nav AND blocks routes); `TenantContext` signal
persisted in sessionStorage (`gas.admin.activeTenantId`); `tenantScopeInterceptor` appends
`tenantId` only for scoped-schema endpoints with an active tenant (registry-derived prefixes,
never `/admin/tenants` or super-admin endpoints); `/super` now mounts
`SuperadminTopbarComponent` + `BusinessSelectorComponent` («Negocio»/«Sin negocio», superadmin
only, clears → navigates to `/super/tenants`). Evidence: 306/306 (290+14+2 probe) + build;
independent verifier PASS S2-1…S2-7 with 0 blockers (detection probes: neutering `canAccess`
or the interceptor turns the specs RED; leakage probe copied into the repo). Risk: item 2
(overrides an auth guard and scopes admin requests — cross-tenant leak or wrongly hidden views
would be a security defect).

RDD assess of work-unit commit (escalated item 2): `high / review_due: true` → native review of
the full slice T1–T7 (base `8fdb35d`, 39 paths, 1181 lines) with lenses
risk/resilience/readability/reliability. Flow: consent granted by the owner → 4/4 lens results
admitted (readability was refused once as `reviewer_result_not_admissible` and relaunched
successfully) → refuter → `correction_required` on one candidate-caused CRITICAL finding
**R3-1**: `campaign-header.html` (pre-existing owner WIP) had dropped
`config.pagina.subtitulo` and `config.negocio.nombre`, a regression vs baseline no S# authorized.
Correction (forecast 4 lines, actual +2): restored both paragraphs after the `h1`; suite
306/306 green → targeted validator → **approved**; exact acknowledgement executed, envelope
`gentle-ai.review-acknowledged/v1` reports `authority: burned`. Remaining 10 findings
(R1/R2/R3-2..4/R4 — firebase storage block, jsqr without lockfile, mock seed default design,
magic blank apiKey) are advisory/informational on owner WIP, not blocking; listed for the owner.

L12 (progress): T5 closed end to end. Package side: `@tinya-code/gas-admin-ui@0.2.0-alpha.43`
published to npm with tag `alpha` (owner supplied the publish token; tarball 466.2 kB, 139
files, verified via `dist-tags { alpha: '0.2.0-alpha.43' }` + tarball HTTP 200), release bump
committed in the package repo as `a325913` (only the version line staged — the owner's `jsqr`
WIP in the three dirty files stayed untouched). Front side `ff30259` (amended from `d0e95ba`):
dep range `^0.2.0-alpha.42` → `^0.2.0-alpha.43`; `src/styles.css` imports
`../node_modules/@tinya-code/gas-admin-ui/styles/dark.css` after `theme.css` (all `@import`s
before any rule) plus an unlayered `:root[data-theme='dark'] { --color-primary: #5b9bff }` at
the end (6.76:1 on `#0b1220`; light-mode `#1d69f0` only reaches 3.86:1 there — the package's
`dark.css` deliberately ships no `--color-primary`, the consumer owns it).
Verification: live build + 306/306; emitted bundle contains both the package's
`--color-surface: #0b1220` block and our override with no later reset;
`ThemeService.apply()` sets `document.documentElement.dataset["theme"]` so the selector
activates. Independent verifier first pass **FAIL (1 blocker)**: the hand-crafted lock entry
had inherited `.42` peer metadata, so a clean `npm ci` + `npm run build` from the committed
state failed with `Could not resolve "jsqr"` (the published `.43` declares `jsqr: ^1.4.0` as a
required peer; the owner's root `jsqr` WIP only masked it in the live tree). Correction batch:
deleted and re-resolved the engine's lock entry from the registry (lock now records the
`jsqr` peer + `node_modules/jsqr` `"peer": true`, 8 added lines, root still does NOT declare
`jsqr` — the owner's WIP line remains uncommitted) and fixed the comment's contrast figures.
Recheck **PASS, 0 blockers** (S5F-1..9). RDD assess: `medium / under_budget` (no review).
Risk: item 5 (dependency bump to 0.2.0-alpha.43; a broken publish would break installs —
mitigated by `npm ci` + build probes from the committed state and the registry tarball check).
