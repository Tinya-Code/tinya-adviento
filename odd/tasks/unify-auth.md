# Unificar la autenticación en una sola implementación

Make the package's `AuthService` (`@tinya-code/gas-admin-ui`) the single implementation of
authentication for the whole app, removing the parallel `MockAuthService`/`RestAuthService` stack,
while the orchestrator keeps only post-login navigation and the loading screen. Branch
`feat/migracion-angular` (no push) · delivery **stacked to main** · runner for the app
`npx ng test --watch=false` + `npx tsc --noEmit -p tsconfig.app.json` +
`npx ng build --configuration development`; for the package `npm test` inside
`/Users/alejandro/Desktop/trabajo/gas-admin-ui`.

## Specs

- **S1 — One implementation, not two.** Anchor (verbatim, user's selected option): *"Unificar el
  auth primero (Recomendado)"*, whose description reads *"La app pasa a usar el `AuthService` de
  gas-admin-ui … y el orquestador se queda solo con navegación por rol y loading screen. Elimina
  la causa raíz de la duplicación … va con su batería de tests."* Acceptance: after the change
  `src/app/data/mocks/mock-auth.service.ts` and `src/app/data/apis/rest-auth.service.ts` no longer
  exist; `AuthOrchestratorService` no longer contains its own login/logout/session logic and only
  delegates to the package's `AuthService`; every authentication operation issued from `src/app`
  resolves to `AuthService`, and exactly one module writes `SESSION_TOKEN_KEY`/`SESSION_USER_KEY`
  (today `auth-orchestrator.service.ts:59-60` and `auth.service.ts:403-408` both do).
- **S2 — Observable behaviour of both screens is unchanged.** Anchor (verbatim): *"si vamos con eso
  pero quiero una solucion completa no parcial y que siga las buenas practicas"* (carried from
  L1 of `admin-mock-http.md`). Acceptance: `POST /auth/login` with valid credentials still ends in
  a session visible to both the admin `Login` page and the public `LoginModalComponent`; bad
  credentials still surface the backend's Spanish message; `logout()` still clears the session;
  the demo-user buttons (`loginWithMock`) still authenticate; Google login still behaves exactly
  as it does today (it throws when `useMocks` is true, and routes through
  `FIREBASE_AUTH_ADAPTER` when Firebase is configured); no screen gains or loses a visible
  control.
- **S3 — Guards keep protecting exactly the same routes.** Anchor (verbatim): *"el orquestador se
  queda solo con navegación por rol y loading screen"*. Acceptance: `sessionAuthGuard`,
  `publicAuthGuard`, `rolesGuard` and `tenantGuard` return the same allow/redirect decisions as
  before for: no session, session with role `usuario`, session with role `admin`, session with
  role `superadmin`, superadmin exempt from tenant binding, and a `tenantId` route mismatch. The
  guards read one source of truth; the current `orchestrator || gasAuth` fallback in
  `roles.guard.ts` and `tenant.guard.ts` collapses to a single provider because the orchestrator
  now delegates to `AuthService`.
- **S4 — Post-login navigation lives in one place.** Anchor (verbatim): *"navegación por rol y
  loading screen"*. Acceptance: `AuthOrchestratorService` owns the role split that today sits
  inline in `login-modal.ts:63-94` — `superadmin` → `/super/tenants`, `admin` →
  `/admin/dashboard`, `usuario` → `LoadingScreenService.show()` then
  `/c/:slug/calendario` — and `LoginModalComponent.authenticate()` calls it instead of
  duplicating the branches; the admin `Login` page keeps navigating to
  `consumeReturnUrl()` ?? `schema.redirectAfterLogin`, because that is a different context and is
  not part of this duplication.
- **S5 — Verification.** Acceptance: test-first with an observed RED before the GREEN;
  the app suite (`npx ng test --watch=false`) and the package suite both pass; `tsc --noEmit` and
  `ng build --configuration development` pass; the specs that pin auth
  (`orchestrators.spec.ts`, `landing.spec.ts`, `fase3-seam.spec.ts`, `fase4-seam.spec.ts` in the
  app; `auth.service.spec.ts`, `login.spec.ts` in the package) are updated only where the
  behaviour they pin genuinely moved, never to make a failure go away; this unit closes with a
  `Risk:` line naming the high-risk item it touches.

### Out of scope (deliberate)

- Whether login becomes user+password only or keeps Firebase anonymous — an open product question
  the user has not answered; this change must not decide it.
- The cashier/wallet route question.
- Merging `LoginForm` out of `Login` inside the package — a separate follow-up that becomes
  trivial once auth has a single implementation.

### Assumptions (flagged, not user-confirmed)

- **A1**: `environment.useMocks` is a build-time constant (`app.config.ts` documents "no runtime
  switching"), so the orchestrator's `useMocks` signal keeps its shape but its value never flips
  at runtime; the `sessionAuthGuard` mock short-circuit therefore keeps working unchanged.
- **A2**: the mock HTTP layer shipped in `admin-mock-http` already answers `POST /auth/login`,
  `GET /auth/me` and `POST /auth/logout`, so routing the mock path through the package's
  `AuthService` (which issues exactly those calls under `driver: 'rest'`) preserves the demo-user
  login without any local credential seed.
- **A3**: `LoginModalComponent.loginWithMock` stays in the app (it is demo UI, not
  authentication); it authenticates through the single implementation like any other credential.

## Tasks

- **T1** · S1, S3, S5 · inline · **done (RED observed)** — rewrote
  `src/app/core/orchestrators/orchestrators.spec.ts` pinning the unified contract: (1) every
  mock-role login is visible to the package `AuthService` with storage mirroring its state,
  (2) orchestrator and `AuthService` share one session state, (3) the four guards' decisions
  from that unified session (S3). RED at 2/3 new tests: `auth.isAuthenticated()` → `false`
  (`orchestrators.spec.ts:109`) and `orchestrator.isAuthenticated() !== auth.isAuthenticated()`
  (`:137`) while `MockAuthService`/`RestAuthService` still exist; the guard pin already passes.
  Suite at RED: 265 passed / 2 failed (267).
- **T2** · S1, S2 · inline · **done (GREEN)** — deleted `src/app/data/mocks/mock-auth.service.ts`
  and `src/app/data/apis/rest-auth.service.ts` (one consumer each: the orchestrator) and rewrote
  `AuthOrchestratorService` as a thin delegate over the package `AuthService`: `user`/
  `isAuthenticated`/`role` computed from its signals, `login` keeps the verbatim Firebase switch
  (`environment.firebase.apiKey` → `loginWithFirebasePassword`, else `login`), `loginWithGoogle`
  keeps the `useMocks` throw, `logout` delegates. `navigateAfterLogin` landed in T3. GREEN at
  267/267, `tsc` ✓, `ng build` ✓.
- **T3** · S3, S4 · inline · **done (RED → GREEN)** — RED observed as `TS2339
  navigateAfterLogin` ×4 while the role split was still inline in the modal; then
  `navigateAfterLogin()` added to the orchestrator (injects `Router` + `LoadingScreenService`),
  `LoginModalComponent.authenticate()` reduced to `closed.emit()` + delegation (its `Router` and
  `LoadingScreenService` injections removed), `roles.guard.ts`/`tenant.guard.ts` collapsed to
  `inject(AuthService)` only (the `orchestrator || gasAuth` fallback is gone), and
  `landing.spec.ts`'s bifurcation tests rewritten as delegation tests (the split's assertions
  moved to `orchestrators.spec` S4). GREEN at 268/268, `tsc` ✓, `ng build` ✓.
- **T4** · S2, S5 · inline · **done** — package side has **no source changes** (tree clean on
  `main`, nothing to publish): verified anyway — package suite **610/610** (`npm test`), library
  build ✓ (`ng build` → `dist/gas-admin-ui`). App side: **268/268**, `tsc --noEmit` ✓,
  `ng build --configuration development` ✓.
- **Risk: item 2** (authentication/session handling and the route guards — a regression here
  would lock users out or expose admin routes; pinned by 4 orchestrator tests, 8 guard tests and
  the landing delegation tests).

## Log

- **L1** (2026-12-11, user): the orchestrator asked *"¿qué alcance le doy a la extracción de
  `LoginForm`?"* presenting three options; the user selected **"Unificar el auth primero
  (Recomendado)"**, whose full description was: *"La app pasa a usar el `AuthService` de
  gas-admin-ui —el mock HTTP que acabamos de construir ya responde `/auth/login`, `/auth/me` y
  `/auth/logout`— y el orquestador se queda solo con navegación por rol y loading screen. Elimina
  la causa raíz de la duplicación y es la opción «completa, no parcial»; es el cambio más grande
  y toca credenciales, así que va con su batería de tests."*
- **L2** (evidence, explorer session `ses_d9ae45b5bffeqMC77OrRvOATXS` + parent spot check): both
  stacks write the SAME keys — `auth-orchestrator.service.ts:2` imports `SESSION_TOKEN_KEY` from
  the package and `:59` writes it, while `auth.service.ts:57-58` defines
  `SESSION_TOKEN_KEY = 'admin.session.token'` / `SESSION_USER_KEY = 'admin.session.user'` and
  `AuthService` reads them at `:101` — so the unification needs no storage migration. Divergences
  that block reuse: `restore()` short-circuits with no token (`auth.service.ts:200`) while the
  orchestrator has no restore at all; `MockAuthService` never writes sessionStorage (only the
  orchestrator's `syncMockSessionStorage` does, `:56-65`); Google/Firebase-password need
  `FIREBASE_AUTH_ADAPTER` (`:134`, `:147`) and the orchestrator throws under `useMocks`; post-login
  target is `schema.redirectAfterLogin` in the package vs role-hardcoded routes in
  `login-modal.ts:72-84`; the package interprets `applyAuthCode` (`:238`) while guards consume
  `isAuthenticated`/`role` directly; the driver toggle is `API_DRIVER` (`:74`) vs
  `environment.useMocks`; both write `SESSION_TOKEN_KEY`. `AuthService` is `providedIn: 'root'`
  (`auth.service.ts:68-69`) and exported from `public-api.ts:39`, so the app can inject it today.
  `MockAuthService` and `RestAuthService` have exactly one consumer each (the orchestrator).
  `roles.guard.ts` and `tenant.guard.ts` already fall back to `AuthService` with
  `orchestrator || gasAuth`; `session-auth.guard.ts:16` short-circuits on `auth.useMocks()`.
- **L3** (design decision, parent): the orchestrator keeps its public shape (so the four guards'
  contracts are untouched) but becomes a pure delegate — one implementation of auth behind it,
  and the role split that is inline in `login-modal.ts:63-94` moves into
  `navigateAfterLogin()`. This satisfies the selected option literally while avoiding a rewrite
  of every guard call site, which is where the regression risk sits.
- **L4** (2026-12-11, user): *"utiliza la key … para publicar el paquete si es que hiciste
  cambios"* — publish the package with the user's npm token **if** this work changed it. It did
  not (package tree clean on `main`, all T4 checks are verification-only), so nothing was
  published and the credential was deliberately **not** stored anywhere. If a later package
  change lands (e.g. the `LoginForm` extraction), publishing needs a version bump first — the
  installed app consumes published `0.2.0-alpha.33`, and `SessionUser` is not in its public API,
  so the orchestrator types its returns by inference instead of naming the type.
- **L5** (evidence): T2 GREEN — the unification needed **no storage migration** (both stacks
  already used `admin.session.token`/`admin.session.user`) and **no package change**: `AuthService`
  was already exported and root-provided. `RestAuthService` turned out to be a thin wrapper over
  the same service, so the only behavioural preservation required was its verbatim Firebase
  switch (`environment.firebase.apiKey` → `loginWithFirebasePassword`). Package `logout()` also
  navigates via `goLogin()`, which previously only happened in real-API mode — no app call site
  invoked `logout()` at all, so no observable change.
- **L6** (detour, fixed): giving the orchestrator `inject(LoadingScreenService)` dragged
  `LoadingScreenService → CampaignStore → CAMPAIGN_API` into every TestBed that constructs it —
  8 failures (`NG0201` in `orchestrators.spec`, `NG0200` re-entrant hydration in the guard specs).
  There is **no runtime cycle** (`CampaignStore` only injects `CAMPAIGN_API`; nothing in
  `core/state` or `features` injects the orchestrator); the fix was (a) the planned guard
  collapse — `roles.guard`/`tenant.guard` no longer construct the orchestrator at all — and
  (b) stubbing `LoadingScreenService` in `orchestrators.spec` so this unit spec stays a unit.
- **L7** (evidence, verification + review): independent verifier (`gentle-ai-verify`) on `f9b5222`
  vs baseline `f2a183a` → **APPROVED, no blockers** (11/11 probes; app 268/268 vs baseline
  265/265, `tsc`, build, S1/S3/S4 structural probes, package 610/610 + build + clean tree).
  Native RDD review (lineage `review-0d7e22f290c7dbb4`, 4 lenses risk/resilience/readability/
  reliability, correction budget 200) → **APPROVED, authority burned**; no correction was opened,
  9 advisory findings only (stale `useMocks` doc comment, stale RED narrative in the spec header,
  untested bad-credentials/logout-navigation/default-slug paths). Those advisories are separate
  later work — they do not reopen this candidate.
