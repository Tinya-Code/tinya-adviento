# Usuarios y Roles de Prueba

Cuentas de prueba para recorrer la aplicación en modo mock (`environment.useMocks: true`), que
es lo que trae `src/environments/environment.ts` — el entorno por defecto al correr en
desarrollo.

---

## Cómo iniciar sesión (modo mock, sin backend)

1. `npm install` (solo la primera vez).
2. `npm start` → abre `http://localhost:4200`.
3. Entrá por cualquiera de las dos vías:

| Vía | Dónde | Uso recomendado |
|---|---|---|
| Modal **"Ingresar"** del header | `/` → botón en el header de la landing | cualquier prueba; es la que aplica el reparto por rol |
| Página de login del paquete | `/login` | sesiones de administración que llegan con `returnUrl` |

Con `useMocks: true` **no hace falta tener el backend levantado**: las llamadas de
autenticación las responde el interceptor local (ver "Cómo funciona" más abajo). El modal
además muestra tres botones de acceso rápido con las cuentas de abajo — solo aparecen en modo
mock.

> Si vas a probar como `cliente`, usá el **modal**: `/login` redirige a `/admin/dashboard`
> (`authSchema.redirectAfterLogin`), y ahí el guard de roles te devuelve al calendario.

En `/login` el formulario es de **solo contraseña**: el `authSchema` ofrece `['google',
'password']` únicamente cuando `environment.firebase.apiKey` está cargado, y hoy está vacío.

---

## Cuentas disponibles

| Rol | Correo | Contraseña | Tenant ID | Comportamiento al ingresar desde el Modal |
|---|---|---|---|---|
| `usuario` (cliente) | `cliente@tinya.test` | `Cliente2026!` | `tenant-estilo-norte` | Cierra el modal → muestra la **pantalla de carga / bienvenida** (`LoadingOverlayComponent` vía `LoadingScreenService.show()`) → entra al **Calendario** (`/c/aviento/calendario`) con sus estilos, atmósfera, grilla y casa/footer. |
| `admin` (dueño) | `admin@tinya.test` | `Admin2026!` | `tenant-estilo-norte` | Cierra el modal → navega directo al **Panel Administrativo** (`/admin/dashboard`) con acceso a `dashboard`, `campaign`, `days`, `coupons` y `redemptions`. |
| `superadmin` (devs) | `super@tinya.test` | `Super2026!` | `tenant-root` | Cierra el modal → navega directo a **`/super/tenants`** con acceso completo a `tenants`, `super-admins` y todos los recursos de `/admin`. |

Las credenciales viven en `src/app/data/mocks/json/auth/users.json` (recurso seed local). El
mismo archivo alimenta el interceptor de login **y** los botones de acceso rápido del modal, así
que siempre coinciden.

---

## Qué pasa después de iniciar sesión

El reparto por rol vive en un solo lugar: `AuthOrchestratorService.navigateAfterLogin(user, slug)`
(`src/app/core/orchestrators/auth-orchestrator.service.ts`).

| Rol | Destino |
|---|---|
| `superadmin` | `/super/tenants` |
| `admin` | `/admin/dashboard` |
| `usuario` | `LoadingScreenService.show()` → `/c/aviento/calendario` |

Si el usuario llegara sin payload (por ejemplo un `login()` sin respuesta), se usa el rol de la
sesión ya establecida.

---

## Cómo funciona Mock vs API Real

### Autenticación — una sola implementación

Ruta real de un login en desarrollo:

```
LoginModal  o  página /login
  → AuthOrchestratorService.login()          delegador: no decide nada, solo delega
  → AuthService  (@tinya-code/gas-admin-ui)  driver: 'rest'
  → HttpClient POST {apiUrl}/auth/login
  → mockAdminInterceptor                     solo se registra si environment.useMocks
  → MockAdminStore.login() valida contra MOCK_AUTH_USERS
```

- `MockAuthService` y `RestAuthService` **ya no existen**: fueron eliminados en la feature
  `odd/tasks/unify-auth.md`. El `AuthService` del paquete es la única implementación de
  autenticación de la app.
- El **paquete no tiene interruptor de mock**: su `API_DRIVER` es `'gas' | 'rest'` y la app lo
  registra siempre con `driver: 'rest'` (`app.config.ts:45`). Quien decide es la app, mediante
  el interceptor.
- En **producción** (`environment.prod.ts`, `useMocks: false`) el interceptor no se registra y
  la misma llamada va a `environment.apiUrl`.
- El switch Firebase sigue intacto pero inerte acá: `environment.firebase.apiKey` está vacío,
  así que `login()` usa la ruta HTTP normal.

### Post-login y guards

- `LoginModalComponent.authenticate()` solo emite `closed` y delega en `navigateAfterLogin()`:
  el split por rol no está más en el componente.
- Los cuatro guards deciden sobre la **misma sesión**:
  - `rolesGuard` y `tenantGuard` inyectan el `AuthService` del paquete directamente.
  - `sessionAuthGuard` y `publicAuthGuard` inyectan el orquestador (que delega en ese mismo
    servicio) y leen `useMocks`.

### Resto de los datos

| Dominio | Mock (dev) | API real (prod) | Quién lo selecciona |
|---|---|---|---|
| Campaña / Calendario | `MockCampaignApi` | `RestCampaignApi` | factory de `CAMPAIGN_API` en `app.config.ts` |
| Cupones | `MockCouponApi` | `RestCouponApi` | factory de `COUPON_API` en `app.config.ts` |

No hay orquestadores para campaña ni cupones: los consumidores hablan directamente con esos
tokens (`CampaignStore`, `CalendarStore`, `cupon.ts`, `cashier/coupon-view.ts`, `wallet.ts`,
`public-layout.ts`). La selección Mock vs Real se hace **una vez, en boot**, sin switching en
runtime.

---

## Producción

`environment.prod.ts` → `useMocks: false`: sin interceptor, sin botones de acceso rápido, API
real en `environment.apiUrl`. Las contraseñas de este documento **no existen en ningún
backend**: son seed local y jamás son expuestas por la API real.
