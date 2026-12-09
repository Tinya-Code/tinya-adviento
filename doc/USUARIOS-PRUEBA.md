# Usuarios y Roles de Prueba

Este documento detalla las cuentas de prueba disponibles cuando la aplicación corre en modo mock (`environment.useMocks: true`) mediante `AuthOrchestratorService` → `MockAuthService` (`src/app/data/mocks/mock-auth.seed.ts`).

---

## Cuentas disponibles

| Rol | Correo | Contraseña | Tenant ID | Comportamiento al ingresar desde el Modal |
|---|---|---|---|---|
| `usuario` (cliente) | `cliente@tinya.test` | `Cliente2026!` | `tenant-estilo-norte` | Cierra el modal → muestra la **pantalla de carga / bienvenida** (`LoadingOverlayComponent`) → entra al **Calendario** (`/c/aviento/calendario`) con sus estilos, atmósfera, grilla y casa/footer. |
| `admin` (dueño) | `admin@tinya.test` | `Admin2026!` | `tenant-estilo-norte` | Cierra el modal → navega directo al **Panel Administrativo** (`/admin/dashboard`) con acceso a `dashboard`, `campaign`, `days`, `coupons` y `redemptions`. |
| `superadmin` (devs) | `super@tinya.test` | `Super2026!` | `tenant-root` | Cierra el modal → navega directo a **`/super/tenants`** con acceso completo a `tenants`, `super-admins` y todos los recursos de `/admin`. |

---

## Cómo funciona la bandera Mock vs API Real

Toda comunicación de datos y autenticación pasa por los **Servicios Orquestadores** (`src/app/core/orchestrators/`):

| Dominio | Servicio Mock | Servicio API Real | Servicio Orquestador |
|---|---|---|---|
| Autenticación | `MockAuthService` | `RestAuthService` (`AuthService` de `gas-admin-ui`) | `AuthOrchestratorService` |
| Campaña / Calendario | `MockCampaignApi` | `RestCampaignApi` | `CampaignOrchestratorService` |
| Cupones | `MockCouponApi` | `RestCouponApi` | `CouponOrchestratorService` |

- **Desarrollo (`src/environments/environment.ts`)**: `useMocks: true` → los orquestadores delegan a los servicios mock (simulan la API real sin necesitar backend levantado).
- **Producción (`src/environments/environment.prod.ts`)**: `useMocks: false` → los orquestadores delegan a los servicios REST reales contra `environment.apiUrl`.
- Los componentes y páginas **nunca** importan directamente los servicios mock ni los REST: consumen únicamente los **orquestadores**.
