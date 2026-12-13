# Campaign config template — fixed defaults, seeded days, slim admin form

**Objective:** shrink the admin campaign form to only what the business owner edits
(`diseno.tipo`, `tema`, `negocio.nombre`, `negocio.logo`, `dias`), turn every other
config group into fixed product defaults that the API writes when a business owner
is created, and drop `redes`, `contacto`, `canje`, `colores` and the `video`/`imagen`
day types.

**Repos / branches:** `tinya-adviento` → `feat/migracion-angular`;
`adviento-api` → `feat/user-registration-phone-login`.

**Delivery:** single feature branch, work-unit commits (no push/PR — user-owned).
Forecast: ≈750 authored changed lines across both repos.

**Test runner:** `tinya-adviento` → `npm test` + `npm run build`;
`adviento-api` → `npm test` (vitest) + `npm run build`.

**Spec source:** `doc/calendario-adviento-v2.html` is the product specification and is
never modified. Its `CONFIG_INICIAL` (L458–486) is the canonical source for every
fixed default below.

---

## Specs

### S1 — `calendario` is fixed at 12 days until Christmas

> `"calendario": { "totalDias": 24, "fechaInicio": "2026-12-01", "unlockMode": "fecha" },`
> — `esos datos ya no viene de la api seria setearlo en 12 dias hasta navidad`

- API template writes `calendario: { totalDias: 12, fechaInicio: '2026-12-13', unlockMode: 'fecha' }`
  (the spec's own `"12":{nombre:"12 días de Navidad (13–24)",totalDias:12,fechaInicio:"2026-12-13"}`).
- `campaignSchema` no longer declares any `calendario` field: the group and its
  `calendar` section are removed from the admin form.
- `config.calendario` stays in the config payload (public screens and the API still read it).
- **Frontend mock mirrors the same window** (added 2026-12-12 after the user reported the
  mock still carried the old data): `mock-campaign.seed.ts`, `json/campaigns/aviento.json`
  and `json/campaigns/estacion-cafe.json` all store
  `calendario: { totalDias: 12, fechaInicio: '2026-12-13', unlockMode: 'fecha' }`, and their
  `dias` maps hold exactly the 12 days (`aviento.json` had 31, the seed generated 31).
  `landing.config.ts` (`LANDING_CONFIG`, a static landing-page constant, not campaign
  config) still reads `24 / 2026-12-01` and was deliberately left out of this scope.

### S2 — only `diseno.tipo` is editable; the rest of `diseno` is fixed

> `"diseno": { "tipo": "arbol", ... }` — `solo yo tendria que definir "tipo": "arbol",
> cual de los pitos existentes enceisto. esto tambien debri de estar seteado`

- `campaignSchema` keeps a `diseno` group with exactly one field: `tipo`
  (`select`, options = `DISENOS`, `default: 'arbol'`, `required: true`).
- All other `diseno` keys are written by the API template only and are never editable:
  `icono`, `columnas`, `separacion`, `radio`, `mezclar`, `semilla`, `mosaico`,
  `tetrisColumnas`, `mapa` — canonical spec values, `tipo: 'arbol'` override.
- **Invariant:** saving the admin form must not wipe those fixed keys (see S14).

### S3 — `intro` is fixed

> `"intro": { "activa": true, ... }` — `esto tambien debri de estar seteado`

- `intro` group and its `intro` section are removed from `campaignSchema`.
- API template writes the canonical spec `intro` object (spec L470–480), unchanged.
- `config.intro` stays in the payload (`loading-screen.service` and `campaign-rules` read it).

### S4 — `redes` and `contacto` are deleted

> `"redes": { ... }` — `esto eliminarlo`
> `"contacto": { ... }` — `elimnarlo no es necesario`

- Removed from `campaignSchema` (the whole `social` section), from `CampaignConfig`
  in both repos, from the API template, and from every mock seed.
- No public screen reads them (the landing page uses its own `LANDING_CONFIG`).

### S5 — `nieve` is fixed

> `"nieve": { "activa": true, ... }` — `esto debe de estar seteado`

- `nieve` group and its `snow` section are removed from `campaignSchema`.
- API template writes the canonical spec `nieve` (spec L483).
- `config.nieve` stays in the payload (`public-layout` reads it).

### S6 — `canje` is deleted (redemption is QR-only)

> `"canje": { "metodo": "pin", "vence": "2026-12-31" },` — `esto con los neuvos cambios
> no es necesario creo ya que todo es por QR`

- Removed from `campaignSchema` (the `redeem` section), from the frontend
  `CampaignConfig`, from the API template and from every mock seed.
- The API keeps `canje` in its `CampaignConfig` type **only** as a legacy read-path
  guard: `sanitizeCampaignConfig` must keep stripping `canje.pin` / `canje.secreto`
  from documents created before this change, and `mergeCampaignUpdate` must keep
  re-applying them on save. It is no longer written nor editable.
- **Replacement for `canje.vence` (assumption, one change point):** the default coupon
  expiry becomes the campaign's last day, `addDaysToIsoDate(fechaInicio, totalDias - 1)`
  → `2026-12-24`. Used by API `openDay` (`validUntil`), API `applyDeadline`
  (`defaultDeadline`), the public coupon card (`venceText`), `mock-coupon-api` and
  `mock-admin.store.applyDeadline`. Helper: `campaignEndISO()` in
  `src/app/domain/campaign-rules.ts` (frontend) and in
  `adviento-api/src/common/utils/date.util.ts` (API).

### S7 — the 12 days are seeded at account creation; `video`/`imagen` types are gone

> `"dias": { "1": {...}, ... "12": {...} }` — `esos tambien deberia de estar creados al
> crear un cuenta y ya solo seria solo editarlos`
> `aqui seria eliminar el tipo de foto y de video , el de video seria link nomas`

- `buildDefaultCampaign` always seeds exactly the 12 days below (the
  `includeSampleDays` option is removed; `seed.service` stops passing it), so
  `POST /super/tenants`, `POST /super/admins` and the seed all produce them.
- Day `6` (was `video`) and day `10` (was `imagen`) become `tipo: 'enlace'`, keeping
  their `url`/`texto`. Both cards render `titulo` conditionally, so day 10 needs none.
- `DayType`, `TIPOS`, `daysSchema` filter/options, the `visibleWhen … ne 'imagen'` on
  `titulo`, the `video`/`imagen` cards, their dispatch cases and their specs are all
  removed. Remaining types: `mensaje`, `cupon`, `enlace`.

Template (verbatim from the request, `day`/`discount` filled per `DayContent`):

| # | tipo | titulo | detalle |
| --- | --- | --- | --- |
| 1 | cupon | Café de olla | `beneficio: '2x1'`, `discount:{type:'nxm',buy:2,pay:1}`, `condiciones:'Solo para llevar.'` |
| 2 | mensaje | Tip de barista | `icono:'☕'`, `texto:'Remoja el molino 30 segundos antes de servir.'` |
| 3 | cupon | Brownie de la casa | `beneficio:'20% OFF'`, `discount:{type:'percent',value:20}`, `condiciones:'No acumulable con otras promociones.'` |
| 4 | mensaje | ¡Felices fiestas! | `icono:'🎄'`, `texto:'Gracias por dejarnos ser parte de tu año.'` |
| 5 | cupon | Baguette gratis | `beneficio:'GRATIS'`, `discount:{type:'free'}`, `condiciones:'Complementa cualquier café caliente.'` |
| 6 | enlace | Nuestra tostión | `url:'https://www.youtube.com/watch?v=aqz-KE-bpKQ'`, `texto:'Reemplázalo por el video de tu negocio.'` |
| 7 | mensaje | Tueste de la semana | `icono:'🫘'`, `texto:'Pregunta por el tueste claro de Etiopía.'` |
| 8 | cupon | Segundo café a mitad de precio | `beneficio:'50% OFF'`, `discount:{type:'percent',value:50}`, `condiciones:'Válido con la compra de otro café caliente.'` |
| 9 | enlace | Pide por WhatsApp | `texto:'Diciembre se llena rápido.'`, `url:'https://wa.me/'`, `boton:'Escribir por WhatsApp'` |
| 10 | enlace | *(none)* | `url:'https://picsum.photos/seed/cafe/600/400'`, `texto:'Foto de ejemplo: coloca tus trabajos o productos.'` |
| 11 | cupon | Galleta de jengibre | `beneficio:'GRATIS'`, `discount:{type:'free'}`, `condiciones:'Por compra de cualquier bebida caliente.'` |
| 12 | mensaje | Mitad de camino | `icono:'📅'`, `texto:'¡Llevas 12 días de sorpresas. ¡Seguimos!'` |

### S8 — `colores` becomes a single palette choice

> `"colores": { ... }` — `esto solo se debri ed escoger que tipo de coler o paleta se quiere`

- Config stores one preset key: `tema: 'clasico'` (the spec's `colores:{...TEMAS.clasico}`).
  The 7-hex `colores` object is removed from config, types, mocks and JSON fixtures.
- `campaignSchema` declares one field in the `theme` section:
  `{ key: 'tema', type: 'rich-select', cardWidth: 3, default: 'clasico', options: Object.entries(TEMAS).map(…) }`
  whose `preview` renders the 7 palette colors as swatches (README §"Selección" —
  `rich-select` = visual cards with preview HTML).
- The public app resolves colors: `TEMAS[config.tema]` in
  `campaign-theme.ts` and `campaign.store.colores` (fallback `TEMAS['clasico']`).

### S9 — `pagina` is fixed copy

> `"pagina": { ... }` — `esto tambien debri de ser fijo y no venir de la api excepto el nombre del negocio`

- `pagina` group removed from `campaignSchema` (the `business` section keeps only `negocio`).
- API template writes the canonical spec copy (spec L460):
  `titulo: 'Calendario de Adviento'`, `subtitulo: 'Cada día una sorpresa para ti'`,
  `pie: 'Promociones sujetas a las condiciones de cada cupón.'`.
- `config.pagina` stays in the payload (landing page, campaign header and the
  document title read it).

### S10 — `negocio` keeps only `nombre` and `logo`

> `"negocio": { ... }` — `aqui solo seria el nombre y el logo`

- `campaignSchema`'s `negocio` group declares exactly `nombre` (required) and `logo`.
  `direccion` and `prefijo` are removed from the form.
- `negocio.direccion` is removed from `CampaignConfig` and from every mock seed.
- `negocio.prefijo` **stays in config** (auto-derived by `buildDefaultCampaign`, still
  read by coupon-code generation) — it is simply not editable any more.

### S11 — the API seeds the full template when a business owner is created

> `en la api al crear un dueño de negocio tendria que creartambien esos datos ya seteados como un plantilla`

- `buildDefaultCampaign` becomes the single source of the whole template
  (S1–S10). All three creation paths already funnel through it
  (`super-tenants.service.createTenant`, `super-admins.service.createAdmin`,
  `seed.service.runSeed`), so no call-site logic changes beyond dropping
  `includeSampleDays`.

### S12 — remaining selects declare `default`

> `los src/app/schemas no tiene valores por defecto las demas opcines en el select`

Every `select`/`rich-select` left in `src/app/schemas` declares `default`:
`campaign.diseno.tipo = 'arbol'`, `campaign.tema = 'clasico'`,
`days.tipo = 'cupon'`, `days.discount.type = 'percent'`.

### S13 — field types come from the published `gas-admin-ui@0.2.0-alpha.42` README

> `"@tinya-code/gas-admin-ui": "^0.2.0-alpha.42", revisa el readme del pauete pra ssber
> que tipos correcto de lso schemas usar`

- Palette choice → `rich-select` + `preview` (visual cards), not a plain `select`.
- `diseno.tipo` keeps `select` (README: 5+ options render as a dropdown).
- `number` bounds stay on the type (`min`/`max`), never duplicated in `validators`
  (repo convention, `schemas.spec.ts` enforces it).
- No `image`/`file` field types anywhere in the campaign schema
  (`schemas.spec.ts` enforces it); `negocio.logo` stays a `text`.

### S14 — saving the form must not wipe the fixed groups (consequence of S2/S10)

`mergeCampaignUpdate` is a shallow merge today, so a body carrying only
`{ diseno: { tipo }, negocio: { nombre, logo } }` would erase `diseno`'s fixed keys and
`negocio.prefijo`. It must deep-merge plain objects (body wins per leaf, omitted keys
survive, arrays replaced wholesale) while keeping the existing
`sanitizeCampaignConfig` + `canje.pin/secreto` re-apply. The frontend mock
(`mock-admin.store.updateCampaign`) mirrors the same behaviour.

---

## Tasks

| ID | Specs | Route | Status | Commit |
| --- | --- | --- | --- | --- |
| T1 | S1, S2, S3, S5, S6(API), S7(API), S9, S10, S11, S14(API) | delegated (`gentle-ai-worker`, parallel unit — `adviento-api` repo) | done | `adviento-api@2f64367` (10 files, +1261) |
| T2 | S1(schema), S2(schema), S3(schema), S4, S5(schema), S6(front), S7(front), S8, S9(schema), S10(schema), S12, S13, S14(mock) | delegated (`gentle-ai-worker`, parallel unit — `tinya-adviento` repo) | done | `tinya-adviento@0cda6f6` (37 files, +569/−621) |
| T3 | all | inline seam check: both suites + both builds, parent spot check, work-unit commits | done | `tinya-adviento@f56cbbe` isolates the pre-existing mock-upload WIP the feature files depend on |

Route declaration: both units are independent pieces of behaviour with disjoint edit
surfaces (separate repositories) and each exceeds ~100 changed lines, so the Writer
trigger's parallelism reason fires; neither is split further because they share one
config contract.

---

## Log

### L1 — original request (verbatim)

> que modelo eres?
>
> con respectoa mimo v2.6 flash que tan bueno eres tu como trabajas?
>
> "calendario": {
>       "totalDias": 24,
>       "fechaInicio": "2026-12-01",
>       "unlockMode": "fecha"
>     }, esos datos ya no viene de la api seria setearlo en 12 dias hasta navidad. de aqui
> "diseno": {
>       "tipo": "arbol",
>       "icono": "☕",
>       "columnas": 4,
>       "separacion": 10,
>       "radio": 18,
>       "mezclar": true,
>       "semilla": 42,
>       "mosaico": ["2x1", "1x1", "1x1", "2x2", "1x1", "1x2", "1x1", "1x1"],
>       "tetrisColumnas": 6,
>       "mapa": ["...AA...", "..BAAC..", "..BBCC..", ".DDEEFF.", ".DGEEHF.", "IGGJJHHK", "IIIJJKKK", "...LL..."]
>     },  solo yo tendria que definir       "tipo": "arbol", cual de los pitos existentes enceisto. esto tambien debri de estar seteado "intro": {
>       "activa": true,
>       "animacion": "galleta",
>       "globo": "¡Feliz Navidad!",
>       "duracion": 5,
>       "frecuencia": "dia",
>       "mensajes": { ... }
>     }, . "redes": { ... },  esto eliminarlo. "contacto": { ... },  elimnarlo no es necesario. "nieve": { ... },  esto debe de estar seteado . "canje": {
>       "metodo": "pin",
>       "vence": "2026-12-31"
>     },  esto con los neuvos cambios no es necesario creo ya que todo es por QR. "dias": { ... },  esos tambien deberia de estar creados al crear un cuenta y ya solo seria solo editarlos. los src/app/schemas no tiene valores por defecto las demas opcines en el select. "dias": { ... },  aqui seria eliminar el tipo de foto y de video , el de video seria link nomas . "colores": { ... },  esto solo se debri ed escoger que tipo de coler o paleta se quiere . "pagina": { ... },  esto tambien debri de ser fijo y no venir de la api exceptp el nombre del negocio. "negocio": { ... },  aqui solo seria el nombre y el logo. en la api al crear un dueño de negocio tendria que creartambien esos datos ya seteados como un plantilla . vas hacer los cambios a nivel de api y anivel de schemas . "@tinya-code/gas-admin-ui": "^0.2.0-alpha.42", revisa el readme del pauete pra ssber que tipos correcto de lso schemas usar

### L2 — decisions taken while writing the specs

- **Fixed values source:** the pasted config is the café's live data (its
  `pagina.subtitulo` says "24 días" and two `intro.mensajes` mention coffee, which
  contradicts a 12-day, multi-tenant template). Fixed groups therefore take the
  canonical `CONFIG_INICIAL` values from `doc/calendario-adviento-v2.html` L458–486,
  overridden only by the explicit instructions: `calendario` → 12 days from
  `2026-12-13`, `diseno.tipo` → `arbol`, `dias` → the 12 pasted days.
- **`tema` lives at config root** (flat field with `section: 'theme'`), not nested
  under `colores`: `gas-admin-ui` renders flat root fields by `section`
  (`site.schema.ts` does exactly this), and a single value keeps one source of truth.
- **`canje.vence` → campaign last day** (`2026-12-24`): the alternative was leaving
  coupons with no expiry and breaking `applyDeadline`, which has no date source left.
- **Deep merge is mandatory** (S14): without it the first save after this change
  would delete `negocio.prefijo` and the whole fixed `diseno`.
- API `DiscountSpec.type` is aligned to the product's discount types
  (`percent | fixed | nxm | free`): the template writes `percent`, not `percentage`.

### L3 — verification, corrections and commits (2026-12-12)

**User decision:** the feature's files carried pre-existing uncommitted work (the mock
upload endpoint removal), so the user chose *"Dos commits separados"*: isolate that WIP
first, then the feature commit.

**Commits**

- `tinya-adviento@f56cbbe` — `refactor(mocks): remove the mock upload endpoint`
  (3 files, +2/−86). The upload symbols live only in those three files, so the commit is
  self-consistent; verified with `git grep` at the new HEAD.
- `tinya-adviento@0cda6f6` — `feat(campaign): slim admin form, seeded 12-day template,
  drop redes/contacto/canje/colores and video/imagen day types` (37 files, +569/−621).
  `mock-campaign.seed.ts`'s pre-existing `diseno.tipo: 'mosaico'` WIP line stays
  uncommitted; the commit carries `clasico`. The committed bytes were run green
  separately: 43 files / 275 tests.
- `adviento-api@2f64367` — `feat(campaign): 12-day default template, deep-merge updates,
  derived coupon deadline` (10 files, +1261, all previously untracked; the repo's history
  already lands per feature).

**Verification (seam check, both green)**

- `adviento-api`: 16 files / **50 tests** (baseline 39) + `nest build` exit 0 + `oxlint` clean.
- `tinya-adviento`: 43 files / **275 tests** (baseline 272) + `ng build` green (only the
  pre-existing budget/jsqr warnings).
- Native review assess (RDD on): `tinya-adviento` `f4d48e7..HEAD` → `medium` /
  `under_budget`; `adviento-api` `4d72ee8..HEAD` → `medium` / `under_budget`. No review
  due; both ranges stay pending in their slice until a later commit reaches the budget.

**Parent corrections over the writer output**

- `landing-page.ts` updated to the new 3-arg `applyCampaignTheme(theme, diseno, title)`.
- The five `video`/`imagen` card files were left empty by the writers; they are now
  really deleted (plus `video.spec.ts`).
- `video`/`imagen` days converted to `enlace` in `json/campaigns/aviento.json`,
  `json/campaigns/estacion-cafe.json` and `json/admin/days.json`.
- Two new tests fixed: a double `TestBed.setup` in `campaign.store.spec.ts` (now
  `TestBed.resetTestingModule()`), and the day-10 test rewritten against the real seed
  day 8 because `MockCampaignApi` deep-merges overrides.

**Assumption still flagged:** fixed groups (`diseno`, `intro`, `nieve`, `pagina`) use the
canonical spec values, not the café-specific ones pasted in the request (the pasted copy
says "24 días" and mentions coffee). Switching to those is one object in
`default-campaign.factory.ts`.

### L4 — independent verification and native review outcome (2026-12-12)

- Independent verifier (`gentle-ai-verify`) over `odd/tasks/campaign-config-template.md`:
  **S1–S14 `pass`, 0 blockers.** Probes: API 50/50 tests + `nest build` 0; front 271/275
  (the 4 reds in `orchestrators.spec.ts` are byte-identical at the base) + `ng build` 0.
  Scratch `verify-COUZAH` removed. 3 advisories, none blocking:
  1. 4 pre-existing red tests in `orchestrators.spec.ts`, unchanged across the range.
  2. `mock-campaign.seed.ts` does not strip inbound fields (mock-only, no persistence).
  3. `days.schema` filter field declares no `default`.
- S13 re-checked against the published package: `node_modules/@tinya-code/gas-admin-ui/README.md`
  §"Field types reference" L471–600 — `default` is a common property for all fields (L484),
  `select` with 6 options renders as a dropdown (L510), `rich-select` accepts `cardWidth`
  and `preview` HTML (L512/L563), `text`/`image`/`file` are supported types.
- Native review (RDD on), `adviento-api` `4d72ee8..2f64367`, assess escalated with
  `--escalate-item 1` → `high` / `review_due: high_risk`. Consent granted by the user.
  Lineage `review-c8421d05e1c9b676`, lenses `review-risk`, `review-resilience`,
  `review-reliability` — all 3 captured and admitted (`admission_decision: completed`).
- The refuter returned `correction_required` ("candidate-caused severe findings require
  one bounded correction"), but the follow-up collect `intended_untracked_selection_required`
  is unsatisfiable: its own submission asks for `--intended-untracked-selection=<json>`,
  which fails with "`--untracked-scope` must be exclude or select", while adding
  `--untracked-scope=exclude`/`select` fails with "mutually exclusive with legacy untracked
  selection flags" (same contradiction as gentle-ai #5482 / #6079); the only validating
  combination (`--untracked-scope=exclude --expected-untracked-inventory=<hash>`)
  reproducibly returns `stop | corrupted_or_unverifiable_authority`.
- Per the contract that stop is terminal. The user chose **`D`**: RDD disabled at
  clone-local scope for `adviento-api` (`off`, decided by `clone_local`). Delivery of this
  range is therefore `disabled/unmanaged` under ordinary repository policy — no approval
  is claimed, and the refuter's severe findings remain uncorrected.
- Risk: API `item 1` (`sanitizeCampaignConfig` strips `redes`/`contacto`/`colores` from
  persisted documents on every save). Front: `Risk: none`.

### L5 — user report: the frontend mock still carried the old data (2026-12-12)

> `dime si eso se realizo por que veo que el mock aun tiene eso dato o maneja los datos
> antiguios o nose`

**Verified before answering.** What was already done held: the API template writes
`totalDias: 12 / 2026-12-13 / fecha`; `redes`, `contacto`, `canje`, `colores` are gone from
types, schema, seed and fixtures (fixture root keys are `calendario, dias, diseno, intro,
negocio, nieve, pagina, tema`); zero occurrences of `video`/`imagen` in `src/`.

**Gap found — mine, an under-specification:** S1/S7 scoped "12 days" to the *API template*
and never told the frontend mock to follow it, so the mock still shipped the old window:

| File | Was |
| --- | --- |
| `mock-campaign.seed.ts` | `totalDias: 24, fechaInicio: '2026-12-01', unlockMode: 'todo'` + `length: 31` days |
| `json/campaigns/aviento.json` | `24 / 2026-12-01 / fecha` + **31** days of content |
| `json/campaigns/estacion-cafe.json` | `24 / 2026-12-01` but only 12 days; `pagina` copy "24 días de café y sorpresas para ti" / "…hasta el 31 de diciembre" |
| `mock-campaign-api.spec.ts` | pinned `totalDias === 24` |

Note `aviento.json` already declared 24 days while holding 31, and `estacion-cafe.json`
declared 24 while holding 12 — the window was inconsistent before this change too.

**User decision:** *"Mock completo"* — align the whole mock, not just `calendario`
(`landing.config.ts` excluded).

**Changes** (commit `6f0e3cc`, 9 files, +33/−175):

- `calendario` → `{ totalDias: 12, fechaInicio: '2026-12-13', unlockMode: 'fecha' }` in the
  seed and both fixtures; `dias` trimmed to 12 in `aviento.json` and in the seed
  (`Array.from({ length: 12 })`); `estacion-cafe.json` `pagina` now carries the canonical
  S9 copy.
- 13 tests rebased to the new window (test-first: the assertion `toBe(12)` was observed
  RED against `24` before touching the data):
  - `calendar.store.spec.ts` (10): `setToday` shifted +12 days (Dec 3→15, Dec 8→20,
    Dec 10→22), `24`→`12` in `dias()`/`disponibles()`/`estado`/`glifo`, and the start-date
    message is now `Empieza el 13 de diciembre`.
  - `campaign.store.spec.ts` (1): countdown test moved to Dec 20 so the campaign is running.
  - `modal.spec.ts` (1): `setToday(Dec 15)` so day 1 is available; the stale
    `todo mode → available` comment now reflects `fecha` mode.
  - `calendar-board.spec.ts` (1): grid length `24` → `12`.
  - `mock-coupon-api.spec.ts` (2): `validFrom` literals `2026-12-01`→`2026-12-13` (day 1)
    and `2026-12-07`→`2026-12-19` (day 7).

**Verification:** `npm test` → **43 files / 275 tests green** (baseline 275);
`npm run build` → green, only the pre-existing budget/jsqr warnings. The WIP
`diseno.tipo: 'mosaico'` line in `mock-campaign.seed.ts` was kept out of the commit by
staging the file with its HEAD value and restoring the worktree afterwards.

**Assess (RDD on, clone `tinya-adviento`):** `f4d48e7..HEAD` → `medium` / `under_budget`
(41 paths, 1545 lines); the new commit alone → `medium` / `under_budget`. No review due.

**Left out deliberately:** `landing.config.ts` still reads `24 / 2026-12-01`, and
`json/coupons.json` still carries `validFrom: '2026-12-01'` / `validUntil: '2026-12-31'`
persisted demo coupons — neither was part of the chosen scope.

- Risk: `none` (mock fixtures and their test expectations; no shared parser, option or
  published contract changes, and the suite pins the new window).
