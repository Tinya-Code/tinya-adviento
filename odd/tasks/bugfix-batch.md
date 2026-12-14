# Bug batch: phone login, tenant scope, save flow, users CRUD, form styles

Objective: fix the 9 issues reported by the user across `tinya-adviento` (front),
`gas-admin-ui` (package) and `adviento-api`, grouped by root cause.
Branches: front `feat/migracion-angular`, package `feat/multitenant-scope`, API current branch.
Delivery: work-unit commits per root cause; push/PR/merge remain user decisions.
Test runners: front `npx ng test --watch=false` + `npx ng build`; package `npx ng test` + `npx ng build`; API `npm test` + `npx nest build`.

## Specs

### S1 — Phone login must redirect to the calendar
"cuando intengo loguearme con telefono y abro el modal y pongo el numero este no funciona por que no me redirige al calendario"
Acceptance: submitting a valid phone in the login page and in the login modal authenticates and navigates to `/c/<slug>/calendario` (modal) or `/c/<slug>` (page). Root cause per explorer: the submitted phone never exactly matches the stored phone, so Firestore `where('phone','==',phone)` returns 404 and the redirect code never runs.

### S2 — Users resource must expose edit and delete
"en el schema de usuario no esta ahabilitado la edicion ni elimniacnio de un recurso"
Acceptance: the admin users resource offers update and delete actions end to end (front schema `uiViews` + API endpoints). Note: `users-schema.md` S1 documented "no update or delete endpoint for clients" as an intentional decision; the user now explicitly requests it, which supersedes that decision for this scope.

### S3 — Tenant selector in the admin sidebar must not break the project
"cuando uso el selecctor de tenat que esta en el sidebar del panel administravo este hace que todo el proyecto se rompa"
Acceptance: switching tenant/scope from the sidebar selector updates the scope without breaking the admin panel.

### S4 — User creation must store the phone as digits only
"la creaion de usuario ... pide un telefono este lo guarda con un + osea +924932128 lo cual es incorrecto asi que solo debe ser le numenro"
Acceptance: a phone saved through user creation is stored without `+` or other formatting — only the number. Existing documents that already contain `+` must still resolve for login (compat), since Firestore equality is exact-match.

### S5 — Tenant component lives in the package
"revisa el componte tennat creo que esta en el paquete"
Acceptance: the tenant/scope component is verified in `gas-admin-ui` (`gas-scope-switcher`) and whatever defect S3 exposes there is fixed in the package.

### S6 — The package must ship a toast and the current project must render it
"el paquete necesita un toast por que no tinee el proyecto actual tambien lo necesita"
Acceptance: `gas-admin-ui` exports `Toast` + `NotificationService` (already present per explorer) and `tinya-adviento` provides the service and renders `<app-toast>` so toasts are visible.

### S7 — Saving a resource must toast, not prompt, and redirect to the list
"al actualizar algun recurso y querer guardar el cambio no aparece el toasy y ademas me aparece el modal de olvidaste guardar el cambio cuando yo en si quiero guardar ademas no me redirige a list cuando termino de editar o crear"
Acceptance: (a) saving shows the success toast; (b) the unsaved-changes modal does not appear when the user is saving; (c) after create or edit completes, navigation goes to the resource list.

### S8 — API endpoint and Firestore coverage report
"revisa la api si soporta todo los endpoint y no hay un problema en como se maneja el tema de firestiore"
Acceptance: a read-only report listing which endpoints the front calls vs which `adviento-api` exposes, and how Firestore is queried (including the exact-match phone issue from S1/S4). Report only; no code change unless a concrete gap is confirmed and authorized.

### S9 — Form styles are not applied
"revisa el tema de los stilo de los forma sospecho que no se utilizan po que hay un problema con el rednerizado o el estlo"
Acceptance: form field styles render; explorer found `field-input` referenced by `FieldPhone` (and likely other field components) with no CSS rule defining it anywhere — define it in the package so fields are styled.

## Tasks

| ID | Specs | Route | Status | Commit |
|----|-------|-------|--------|--------|
| T1 | S1, S4 | delegated (context backstop; auth = high-risk item 2) | done — API `b3ce1dd`, package `187e215` (review approved/burned `review-6d3dfa72710bfa5f`), front `24317b7`+`db90720` (independent verifier PASS; front review `review-5462ebae031ea9ff` terminal `native_stop_required` — see L4) | |
| T2 | S6, S7 | delegated (context backstop) | done — package `442e881`, front `ae64b48`; suites 729 + 307, builds OK; assess medium/under_budget both (slice pending) | |
| T3 | S3, S5 | pending (diagnose first) | pending | |
| T4 | S2 | pending | pending | |
| T5 | S9 | inline (small) | pending | |
| T6 | S8 | read-only report | pending | |

## Log

 L1 (verbatim): "encontre un problema cuando intengo loguearme con telefono y abro el modal y pongo el numero este no funciona por que no me redirige al calendario . ademas en el schema de usuario no esta ahabilitado la edicion ni elimniacnio de un recurso . veo que cuando uso el selecctor de tenat que esta en el sidebar del panel administravo este hace que todo el proyecto se rompa tambein detecte el problema de la creaion de usuario por que si bien pide un telefono este lo guarda con un + osea +924932128 lo cual es incorrecto asi que solo debe ser le numenro . tamien detecte que requiere reviso el componte tennat creo que esta en el paquete tambien creo que el paquete necesita un toast por que no tinee el proyecto actual tambien lo necesita . tamien detecte que al actualizar algun recurso y querer guardar el cambio no aparece el toasy y ademas me aparece el modal de olvidaste guardar el cambio cuando yo en si quiero guardar ademas no me redirige a list cuando termino de editar o crear . revisa la api si soporta todo los endpoint y no hay un problema en como se maneja el tema de firestiore . tambien revisa el tema de los stilo de los forma sospecho que no se utilizan po que hay un problema con el rednerizado o el estlo poque"

L2 (T1 evidence): implemented test-first across 3 repos — API `b3ce1dd` (normalizePhone digits + dual `in [digits, '+'+digits]` query, no data migration), package `187e215` (FieldPhone.normalize digits-only, `format` input kept), front `24317b7`+`936bb72` (login page + modal). Suites: API 81/81, package 724/724, front 306/306; builds OK. Independent verifier: PASS, 0 blockers.

L3 (T1 reviews): package RDD review approved and acknowledged (`review-6d3dfa72710bfa5f`, authority burned, 0 findings). Front RDD review `review-5462ebae031ea9ff`: bounded correction applied — front now transmits as-typed (trim only), API is the single normalizer; amended to `db90720`, 306/306 green + build OK; correction plan captured (forecast 30 / budget 68).

L4 (T1 front review terminal): targeted validator rejected the correction claiming formatted input no longer matches (its frozen R4 view is front-repo-only). Verified against `adviento-api b3ce1dd`: `loginByPhone` normalizes to digits and queries `in [digits, '+'+digits]`, DTO accepts any string ≥1 char — the main regression claim is refuted cross-repo; the only real nuance is garbage input (`abc`) now reaching the server instead of the local empty-phone error (both fail with an error). Native STATUS then returned terminal stop `native_stop_required` (maintainer inspects authority/lineage, or `D`). One **Needs your decision** surfaced to the user; delivery stays under ordinary repo policy.

L5 (decision, verbatim answer): "Dejarla terminal (Recomendado)" — the front T1 review stays terminal (no receipt for `db90720`), correction stands, continue with T2.

L6 (T2 evidence): test-first RED→GREEN. S6: front `AppComponent` now injects `NotificationService` and renders `<app-toast [toasts]="notifications.toasts()">` beside `<router-outlet />` (`ae64b48`) — the service is a root `@Service()`, no extra provider needed. S7: package `442e881` — `canDeactivate` returns true while `saving()` (failed save still prompts: tree stays dirty), edit path resets tree + clears draft BEFORE `router.navigate(shellNav(...))` to the resource list, removed the post-save reload block. New tests: front `app.spec.ts` toast render (307 total); package 5 S7 tests (729 total); both builds OK. Assess: medium/under_budget both repos.
