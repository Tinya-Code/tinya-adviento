# User Registration + Phone Login

Objetivo: (1) el admin puede registrar usuarios con **nombre + teléfono** (nuevo endpoint protegido admin/superadmin); (2) el cliente entra al calendario/login con **solo teléfono** (nuevo flujo de login). Cada uno con su propio form.

Repos/ramas: `adviento-api` → `feat/user-registration-phone-login`; `tinya-adviento` → `feat/migracion-angular`. `gas-admin-ui` sin cambios (no tocó nada).

Test runners: API `npm test` + `npx nest build`; app `npx ng test` + `npx ng build`.

Delivery strategy: **stacked-to-main** (usuario eligió tras >400 líneas; cada repo su PR apilado sobre su base). Push/merge = decisión del usuario, ordinary repository policy.

## Specs (todas cumplidas)

S1 — Registro de usuarios por el admin:
- `POST /auth/register` protegido (SessionAuthGuard + RolesGuard + @Roles('admin','superadmin')) crea usuario con `name`+`phone`.
- `UserDocument` en Firestore `users/{uid}` gana el campo `phone` (opcional).
- Solo el admin crea usuarios; no hay registro público.
- Tests RED→GREEN para el nuevo endpoint.

S2 — Login del cliente solo por teléfono (decisión del usuario):
- `POST /auth/login/phone` busca el usuario por `phone` en Firestore; si existe, crea sesión y devuelve token.
- Si no existe, 404 con mensaje claro.
- Tests RED→GREEN (éxito, no encontrado).

S3 — Form de login propio para el usuario/cliente:
- `ClientLoginComponent` en `tinya-adviento/src/app/pages/client-login/` (distinto del login del admin).
- **NUEVO:** `ClientLoginModalComponent` en `src/app/pages/landing/login-modal/` (modal dedicado al cliente, solo teléfono), conectado al botón "🎁 Abrir mi calendario" del hero del landing (abre el modal de cliente por teléfono). El header "🔑 Ingresar" sigue abriendo el login de admin (correo+contraseña, `LoginModalComponent`).
- Ruta `/cliente/login`, pide solo teléfono, llama a `POST /auth/login/phone`, guarda token en `sessionStorage` y redirige al calendario.
- El login del admin (`/login`, email+password, `LoginModalComponent`) se mantiene intacto.

S4 — Alcance y protección:
- Registro solo admin protegido; login del cliente público (puerta de entrada).
- Login del admin sin cambios.

## Tasks

T1 — API registro de usuarios: **GREEN** (3 specs + commit `4d72ee8`).
T2 — API login por teléfono: **GREEN** (misma rama, commit `4d72ee8`).
T3 — App / paquete: **GREEN** (`ClientLoginComponent` + ruta `/cliente/login`, commit `d79ce87`; `ClientLoginModalComponent` + conexión en landing, commits `6da2553`, `209ddc8`, `1f6af05`; app 270/270 + build OK).
T4 — Cierre inline: suites API 39/39 + build OK; app 270/270 + build OK; E2E pendiente (no hay infra dedicada en la app); commits hechos (stacked-to-main); Risk lines abajo.

## Log

L1 — Solicitud original de esta sesión (verbatim): "si vamos con esto pasamos a las siguientes: registro de usuarios (nombre + teléfono) y login del cliente nombre+teléfono. y creo tambien seria ponerle su propio form de logueo para el usuario no? ya que solo es el tema del telefono y el nombre aun que nose si solo debri de ser solo telefono por que l tema del nombre que se pida para el logueo puede fallar aun que nose . pero para el registro de usuario solo seria el nombre y telefono" — decisión de usuario: login **solo teléfono**; registro **nombre + teléfono**.

L2 — Contexto verificado antes de implementar: `AuthController` tiene `POST /auth/login` (LoginDto: email+password) y `POST /auth/firebase` (Firebase ID token); `AuthService.loginWithPassword` busca por email en Firestore `users/{uid}`; `UserDocument` = {email, name?, role, tenantId?, active, passwordHash?} (sin `phone`); `IdentityResolutionService.resolveByUid` resuelve sesión contra Firestore; `createSession` genera token de sesión; no existe endpoint de registro.

L3 — T1/T2 verificado por el padre: se agregó `phone?: string` a `UserDocument` (no `email` opcional, para no romper TS en otros sitios); `register()` escribe directo en Firestore con rol `usuario`; `loginByPhone()` consulta por `phone` y crea sesión; el endpoint `/auth/register` hereda los guards de clase del controller? No: se pusieron explícitamente en la ruta. Cliente Firebase intacto. Suite 39/39 + `npx nest build` OK.

L4 — T3 verificado por el padre: `ClientLoginComponent` independiente del `Login` del paquete (que usa email+password y no se tocó); ruta `/cliente/login` añadida a `app.routes.ts`; app 270/270 + `npx ng build` OK.

L5 — Modal de cliente en el landing (esta sesión): `ClientLoginModalComponent` conectado al botón "🎁 Abrir mi calendario" (hero) del landing; abre el modal de cliente por teléfono (solo teléfono). El header "🔑 Ingresar" sigue abriendo el login de admin (correo+contraseña). Tests de landing y fase3-seam actualizados. App 270/270 + build OK. Commit final `1f6af05` (hero button → client phone modal).

## Cierre de cambios — Risk lines

- **adviento-api `4d72ee8` feat(auth)**: `POST /auth/register` (admin/superadmin) + `POST /auth/login/phone` (público); `UserDocument` con `phone`. **Risk: item 1** (datos/persistidos que no se pueden reconstruir fácilmente: crea usuarios en Firestore; `email` vacío en registros de admin) y **item 3** (contrato: dos nuevos endpoints públicos/protegidos).
- **tinya-adviento `d79ce87` feat(client)**: `ClientLoginComponent` solo lectura/envío de teléfono; no toca el login del admin ni el paquete. **Risk: none**.
- **tinya-adviento `6da2553`, `209ddc8`, `1f6af05` (modal de cliente)**: `ClientLoginModalComponent` solo lectura/envío de teléfono; conectado al botón "🎁 Abrir mi calendario" del hero; el login del admin (header "Ingresar") queda intacto. **Risk: none**.

Entregables pendientes de decisión del usuario:
- Push y PR creation en cada repo (stacked-to-main) quedan al usuario bajo ordinary repository policy.
- E2E con teléfono real (requiere backend corriendo y credenciales de test) — no se ejecutó porque no hay infra E2E dedicada en la app.
