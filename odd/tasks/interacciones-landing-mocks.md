# Interacciones, config propia de la landing y mocks en JSON

Fix the positioning of the decoration/footer interactions, give the campaign landing its own
local config object (no API dependency for its content), and restructure the mocks as per-resource
REST-shaped JSON files that back multiple campaign configurations.
Branch `feat/migracion-angular` (no push) · delivery **stacked to main** · runner
`npx ng test --watch=false` + `npx tsc --noEmit -p tsconfig.app.json` +
`npx ng build --configuration development`.

## Specs

- **S1 — Interaction positioning.** Anchor (verbatim): *"falta arreglar el tema de las
  intereacciones por que veo que no estan bien posiionesadas"*. Acceptance: a shape's aviso bubble
  is anchored at `rect.top - 6` horizontally centred on the shape (spec `Deco.tocar`:
  `Efectos.aviso(T[0], r.left+r.width/2, r.top-6)`), never at the vertical centre; the bubble is
  clamped like the spec (`left` between 120 and `innerWidth-120`, `top ≥ 70`) and rendered above
  its anchor point (`-translate-y-full`, `origin-bottom` + tail); Santa plays at its fixed
  screen position like the spec (`Efectos.santa(frase)` takes no coordinates) instead of starting
  at the clicked shape; `confeti` stays anchored at the shape centre (spec:
  `r.left+r.width/2, r.top+r.height/2`); footer interactions (snowman `y-60`, chimney `y-30`,
  social links at `centro(red)`) keep their spec offsets; `ng test`, `tsc`, `ng build` green.
- **S2 — Landing has its own config object.** Anchors (verbatim): *"el c/aviento que viene a ser
  la pagina de inicio no debe de estar sujeto al objeto de configuraconq ue vien de la api sino
  que debe tener su pbjeto propio de configuracion"*. User decision (verbatim): *"Archivo local
  propio (Recomendado)"* — *"Un objeto/JSON de la landing en el repo (p. ej.
  src/app/data/landing.config), sin llamar a la API para el contenido de la portada. La campaña
  solo se carga al entrar al calendario."*. Acceptance: `LandingPageComponent` renders its content
  (title/subtitle/logo, date range, contact lines, theme) from a local `LandingConfig` object in
  the repo, not from `CampaignStore.config()`; the landing no longer triggers a campaign load for
  its own content; existing landing behaviour (login modal, header, guard redirects) keeps working;
  `ng test`, `tsc`, `ng build` green.
- **S3 — Multiple campaign configurations.** Anchor (verbatim): *"el objeto de conifguracion que
  define el grid nobre y demas cosas eso es lo que biene de eun api segu la config del admin que
  es el dueño de negocion por locual se deve de nuetriri o mejroar el objeto para sioorta eso y
  poder er multiples configuraicones"*. User decision (verbatim): *"Varias campañas/negocios"* —
  *"El mock sirve varios objetos CampaignConfig completos (varios JSON de campaña, cada uno con su
  negocio, grid y días). El objeto actual se nutre para que cada campaña traiga su config
  completa."*. Acceptance: the mock serves at least two complete, distinct `CampaignConfig`
  objects (different business, grid/design and days), addressable by slug; `CampaignConfig` is
  reviewed against the admin/spec surface and extended only where the admin's configuration
  (grid, name, etc.) is not representable; `ng test`, `tsc`, `ng build` green.
- **S4 — Mocks as per-resource REST-shaped JSON.** Anchors (verbatim): *"el @src/app/data/mocks/
  tiene que tener una carpeta con json nose donde esten los obejtos separado no todos juntos por
  que se supone que viene de eun api tipo rest por lo cual tiene que tner el formato adecuado y
  tener el una buena estructura tambien para poder hacer la api en nestjs"*. Acceptance: a folder
  under `src/app/data/mocks/` holds one JSON file per resource (campaigns split per slug, coupons,
  auth — never one big TS object), each file shaped like the REST response the future NestJS API
  will serve (same field names as the domain DTOs, documented endpoint mapping); the TS mock
  services load and serve those JSON files instead of inline seeds; `ng test`, `tsc`, `ng build`
  green.
- **S5 — Gutted footer cleanup.** Anchor (verbatim): *"el tema de footer yo lo modifique cosas
  como redes y demas que no estan en el html eliminalos no son necesairo cosas como los svg que
  ya no estan siendo utlizado borralos"*. Acceptance: `HouseFooterComponent` keeps only what the
  user's template renders (the business sign); the spec expectations for the removed sections
  (`pagina.pie`, redes links, address chip) are deleted, not made to pass; unused SVG/decor code
  (`carambanosPath`) and the components orphaned by the edit (`chimney`, `snowman`,
  `social-wall` — referenced only by the footer) are removed with their specs; no unused-import
  warnings; `ng test`, `tsc`, `ng build` green.
- **S6 — Santa renders in front.** Anchor (verbatim): *"el papanoel que aparece al precionar o al
  abiir un cupon debe de estar con fixed prpo que veo que aparece muy atras"*. Acceptance: when a
  coupon opens and the Santa effect plays, Santa renders **in front of** the modal/content (fixed
  stacking position above it), never behind it; existing effect behaviour (position, fade,
  reduced-motion) stays; regression test pins the stacking; `ng test`, `tsc`, `ng build` green.

### Assumptions (flagged, not user-confirmed)

- **A1**: the campaign **guard** on the landing (`campaignLiveGuard`) stays: S2 removes the
  landing's dependence on the campaign config for *content*, not the live/closed access check.
- **A2**: `CampaignConfig` is only *extended* where the spec's admin surface has a field the
  domain type cannot express; existing field names and shapes stay stable (they are consumed by
  every component and the future API).
- **A3**: JSON files are imported statically (`resolveJsonModule`) so the mock keeps working in
  tests and dev builds without a server; the file shape, not the loading mechanism, is what the
  NestJS API will reuse.

## Tasks

- [x] T1 · S1 · inline · Anchor every effect to the spec coordinates: `reaccionar()` uses
      `rect.top - 6` for the aviso and keeps `confeti` at the centre; `.fx-aviso` gets
      `translate(-50%,-100%)` + spec clamp + tail; `santa()` renders at its fixed position
      without click coordinates; regression tests for the three anchors. · Commit pending.
- [x] T2 · S2 · inline · Add `LandingConfig` (domain type + local data object), rewire
      `LandingPageComponent` off `CampaignStore.config()` for its content, drop the landing's
      campaign-load-for-content, keep guard/login/header behaviour, update landing specs.
- [x] T3 · S3,S4 · inline · Create `src/app/data/mocks/json/` with per-resource REST-shaped
      JSON (≥2 campaign configs by slug, coupons, auth), rewrite the mock services to serve them,
      review/extend `CampaignConfig` for the admin surface, update mock specs.
- [x] T4 · S5 · inline · Gutted footer cleanup: drop the obsolete spec expectations (pie, redes,
      address chip) the user's template no longer renders, remove `carambanosPath` and the
      orphaned `chimney`/`snowman`/`social-wall` components (only referenced by the footer) with
      their specs, keep the business sign.
- [x] T5 · S6 · inline · Santa must render in front when a coupon opens: give the Santa effect a
      `fixed` stacking position above the modal/content layer (it currently appears behind),
      with a regression test.

## Log

- **L1** (petición original, verbatim) "falta arreglar el tema de las intereacciones por que veo
  que no estan bien posiionesadas ademas el c/aviento que viene a ser la pagina de inicio no debe
  de estar sujeto al objeto de configuraconq ue vien de la api sino que debe tener su pbjeto
  propio de configuracion . ademas el tema del mock el objeto de conifguracion que define el grid
  nobre y demas cosas eso es lo que biene de eun api segu la config del admin que es el dueño de
  negocion por locual se debe de nuetriri o mejroar el objeto para sioorta eso y poder er multiples
  configuraicones ademas el @src/app/data/mocks/ tiene que tener una carpeta con json nose donde
  esten los obejtos separado no todos juntos por que se supone que viene de eun api tipo rest por
  lo cual tiene que tner el formato adecuado y tener el una buena estructura tambien para poder
  hacer la api en nestjs"
- **L2** (decisiones de alcance, verbatim) Pregunta "¿qué significa 'múltiples configuraciones'?"
  → **"Varias campañas/negocios"** (*"El mock sirve varios objetos CampaignConfig completos
  (varios JSON de campaña, cada uno con su negocio, grid y días). El objeto actual se nutre para
  que cada campaña traiga su config completa."*). Pregunta "¿de dónde debe salir la config de la
  landing?" → **"Archivo local propio (Recomendado)"** (*"Un objeto/JSON de la landing en el repo
  (p. ej. src/app/data/landing.config), sin llamar a la API para el contenido de la portada. La
  campaña solo se carga al entrar al calendario."*).
- **L3** (mapa, solo lectura) Bugs de posicionamiento verificados contra la spec:
  `shape-reaction.ts` pasa `centroDe(el).y - 6` al aviso donde la spec usa `r.top - 6`
  (`doc/calendario-adviento-v2.html:1205`); `.fx-aviso` carece de `-translate-y-full` y del clamp
  `left: min(max(x,120), innerWidth-120)` / `top: max(y,70)` de la spec (`:1126`); `santa()` en la
  spec ignora coordenadas (`:1140`) mientras `effects-layer.html` posiciona `.fx-santa` con
  `left/top` del clic. `landing-page.ts:50-73` lee `this.campaign.config` para rango de fechas,
  contacto y `applyCampaignTheme`. Mock actual: un único `CAMPAIGN_SEED` TS de 66 líneas.
- **L4** (T1 completado — posicionamiento) RED: `TS2554: Expected 2-3 arguments, but got 1`
  (`service.santa('…')`). GREEN: `EffectsService.santa(texto)` ya no recibe coordenadas
  (spec `Efectos.santa(frase)`), `EffectRequest.x/y` pasaron a opcionales y `dia('cupon')`
  ahora llama `santa('¡Jo, jo, jo! 🎟️')` con el emoji de la spec; `aviso()` aplica el clamp
  `left: min(max(x,120), innerWidth-120)` / `top: max(y, 70)`; `reaccionar()` ancla el
  globo en `rect.top - 6` y el confeti en el centro; `.fx-aviso` suma las clases de la spec
  (`-translate-x-1/2 -translate-y-full origin-bottom` + cola `after:border-t-14`) y su
  keyframe ya no duplica `translateX(-50%)`; `.fx-santa` pasa a `inset: 0` con fade 4.7 s
  (hold 4.2 s + fade 0.5 s, como la spec) en lugar de arrancar en el clic, y su
  `animationend` se filtra con `finishOwn()` para que las animaciones internas del Santa no
  lo cierren. Tests nuevos: anclaje del globo/confeti, Santa sin coordenadas, clamp del
  aviso, clases de anclaje en el render y permanencia del Santa. Verificación: `ng test`
  246/246 ✅, `tsc --noEmit` ✅, `ng build --configuration development` ✅ + grep en
  `dist/.../styles.css` confirmando `after:border-t-14`/`translate-y-full` generados.
- **L5** (T2 completado — config propia de la landing) RED: `TS2307: Cannot find module
  '../../../data/landing.config'` (el módulo nuevo no existía). GREEN: creado
  `src/app/data/landing.config.ts` (`LandingConfig` + `LANDING_CONFIG` con negocio, página,
  calendario, contacto, `nieve`, colores y diseño); `LandingPageComponent` lee esa config local
  (ya no inyecta `CampaignStore` ni dispara `resource`), su template perdió el `@if (config())`
  y pasa `[nieve]="config.nieve"` a la nieve; `applyCampaignTheme` ahora acepta cualquier fuente
  con `colores`/`diseno` (firma estructural genérica, ya no exige `CampaignConfig`);
  `SnowComponent` dejó de inyectar el store y recibe todo por el input `nieve` (opcional no
  servía: `CampaignStore` es `providedIn: 'root'` y su constructor exige `CAMPAIGN_API`, así que
  `inject(..., { optional: true })` igual explotaba en el test sin proveedores —
  `NG0201`); `public-layout` le pasa `snowConfig = computed(() => config()?.nieve ?? null)`;
  el guard `campaignLiveGuard` se movió del nodo `c/:slug` al subtree del calendario/cupones
  (A1), así la landing no carga la campaña y `/cerrada` sigue funcionando al entrar; el test
  nuevo "renders from its own local config, without injecting the campaign store" mockea
  `LoadingScreenService` (pertenece al flujo de login, no al contenido de la portada).
  Verificación: `ng test` 247/247 ✅ (1 test nuevo), `tsc --noEmit` ✅,
  `ng build --configuration development` ✅.
- **L6** (T3 completado — mocks en JSON por recurso) RED: `TS2307` ×5 (`./mock-campaigns` y los
  4 JSON no existían). GREEN: `resolveJsonModule: true` en `tsconfig.json`;
  `src/app/data/mocks/json/` con `README.md` (mapeo endpoint→archivo documentado),
  `campaigns/aviento.json` (generado desde el seed vigente con esbuild → transcripción exacta,
  incluye el cambio `tipo: 'mosaico'`), `campaigns/estacion-cafe.json` (2ª campaña completa:
  Café Estación, grid `arbol`, tema polar, `unlockMode: 'fecha'`, 12 días propios),
  `coupons.json` (3 cupones ya emitidos de `campaign-estacion-cafe`, uno canjeado) y
  `auth/users.json`; loader `mock-campaigns.ts` (`CAMPAIGNS`, `MOCK_SLUG`, `AVIENTO_CONFIG` —
  cast único en la frontera porque los módulos JSON amplían literales). Servicios:
  `MockCampaignApi` sirve todos los slugs del mapa (los overrides del constructor parchean solo
  aviento, como antes), `MockCouponApi` usa `AVIENTO_CONFIG` por defecto y siembra sus mapas
  desde `coupons.json`, `mock-auth.seed.ts` re-exporta `users.json` (consumidores intactos).
  Revisión S3: la superficie del admin (`CONTROLES`, spec :505-557) está toda representable en
  `CampaignConfig` — rutas `intro/redes/contacto/calendario/diseno/colores/negocio/pagina/nieve/canje`
  presentes; las eliminaciones deliberadas (`fechaSimulada`→`unlockMode`, `canje.pin/secreto`)
  ya estaban documentadas en el tipo → sin extensión necesaria. `mock-campaign.seed.ts` quedó
  con **cero importadores** (archivo tuyo, no se toca). Tests nuevos: `mock-campaign-api.spec` (4),
  `mocks-json.spec` (3), +1 en `mock-coupon-api.spec`; el spec de cupones migró
  `CAMPAIGN_SEED`→`AVIENTO_CONFIG`. Verificación: focales 27/27 ✅, `tsc` ✅, `ng build` ✅;
  suite 252/255 — los 3 fallos son `house-footer.spec` contra tu edición en curso del footer (L7).
- **L7** (footer, verbatim) "continua pero el tema de footer yo lo modifique cosas como redes y
  demas que no estan en el html eliminalos no son necesairo cosas como los svg que ya no estan
  siendo utlizado borralos"
- **L8** (Santa, verbatim) "ademas el papanoel que aparece al precionar o al abiir un cupon debe
  de estar con fixed prpo que veo que aparece muy atras"
- **L9** (T4 completado — limpieza del footer) RED observado antes de tocar nada: los 3 tests de
  `house-footer.spec` fallaban contra tu template podado (el HTML ya no renderiza
  `pagina.pie`, redes ni dirección). GREEN: spec reescrito con el contrato nuevo (renderiza la
  placa del negocio; **no** tiene links, `📮` ni el pie — en vez de hacer pasar los viejos);
  `house-footer.ts` sin `carambanosPath` (el SVG de carambanos) ni los imports huérfanos;
  borrados `chimney.*`, `snowman.*` y `social-wall.*` (12 archivos: componentes + estilos +
  specs — cero referencias fuera del footer, verificado con grep); comentario de
  `house-footer.css` actualizado. Verificación: `ng test` 244/244 ✅ (42 archivos: 3 specs
  borrados), `tsc` ✅, `ng build` ✅ sin el warning `NG8113: SnowmanComponent is not used`.
- **L10** (T5, S6): la causa del apilamiento: el modal (`ui-modal-shell.html`) usa `z-50` y la
  capa `app-effects-layer` no tenía ningún z-index → Santa quedaba debajo del modal. En la spec,
  `#efectos` es un `popover="manual"` (`doc/calendario-adviento-v2.html:197`) y el top layer del
  popover siempre queda por encima. Fix: `z-[60]` en el host de `effects-layer.ts`, por encima del
  `z-50` del modal. De paso se corrigió el typo `pointer-effects-none` → `pointer-events-none`
  (clase inexistente; con la capa ahora encima de todo, sin ella bloquearía los clicks — y es lo
  que la spec pone en `:197`). RED: test nuevo en `effects-layer.spec.ts` ("stacks above the
  coupon modal"); GREEN: 4/4. Verificación: `ng test` 245/245 ✅.
