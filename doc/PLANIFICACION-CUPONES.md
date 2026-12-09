# Planificación: calendario de cupones multi-negocio

Stack: **Angular** (front) · **NestJS** (API) · **Firebase** (Auth, Firestore, Hosting).

## 1. Enlace dinámico: ¿se genera la UI por cliente?

**No.** Hay **una sola UI** (la plantilla) y **un documento de configuración por campaña**. El enlace solo dice cuál documento cargar:

```
https://app.tudominio.com/c/estilo-norte-2026      ← slug de la campaña
```

1. Angular lee el `slug` de la URL.
2. Pide `GET /public/campaigns/estilo-norte-2026` (o lee Firestore directo, solo lectura).
3. Recibe el objeto `config` (lo que hoy es `CONFIG_INICIAL`).
4. Pinta tema, diseño, días, intro y redes con ese objeto.

Crear un cliente nuevo = crear un documento, no programar. Opcional: dominio propio del negocio (`promo.minegocio.com`) apuntando al mismo Hosting; la API resuelve el tenant por `host`.

| Ruta | Quién | Para qué |
|---|---|---|
| `/c/:slug` | público | Inicio de la campaña |
| `/c/:slug/calendario` | público | Página del usuario (con pantalla de carga) |
| `/v/:codigo` | cajero | Destino del QR del cupón: valida y canjea |
| `/admin` | dueño (admin) | Configura sus campañas |
| `/super` | devs (superadmin) | Crea negocios y dueños |

## 2. Roles

| Rol | Lo crea | Puede |
|---|---|---|
| `superadmin` | manual (devs) | Crear tenants y cuentas `admin`, ver todo, suspender |
| `admin` (dueño) | superadmin | Editar sus campañas, crear cajeros, ver reportes de su negocio |
| `cajero` | admin | Validar y canjear cupones de su negocio |
| cliente final | nadie | Sin cuenta: ID anónimo (Firebase Anonymous Auth). Login opcional más adelante |

El rol y el `tenantId` viajan en **custom claims** del token (`{role, tenantId}`), asignados solo desde NestJS con Admin SDK. Cada petición se filtra por `tenantId`; nunca se confía en un `tenantId` enviado por el front.

> Supuesto: entendí "usuarios para los clientes" como clientes finales anónimos y las cuentas con login como dueños y cajeros. Si quieres que el cliente final también tenga cuenta, solo cambia el Anonymous Auth por email/teléfono.

## 3. Modelo de datos (Firestore)

```
tenants/{tenantId}
  name, plan, status: "active"|"suspended", createdAt

users/{uid}
  email, role, tenantId, active

campaigns/{campaignId}            ← 1 documento = 1 página pública
  tenantId, slug (único), status: "draft"|"live"|"ended"
  config: { ...mismo objeto de CONFIG_INICIAL... }
  secret            ← NO va en config público; vive en campaigns_private/{id}

slugs/{slug}  →  { campaignId }   ← garantiza unicidad y lookup O(1)

coupons/{code}                    ← se crea al abrir la casilla
  tenantId, campaignId, day, clientId, issuedAt
  discount: { type, value, ... }  ← copia (snapshot) al emitir
  validFrom, validUntil           ← Timestamps
  status: "issued"|"redeemed"|"expired"
  redeemedAt, redeemedBy (uid cajero)

redemptions/{auto}                ← bitácora inmutable (auditoría, CSV)
  couponId, tenantId, cashierUid, at
```

Separar `config` (público) de `campaigns_private` (secreto, PIN) evita filtrar claves al navegador, como hoy ocurre en el HTML de demo.

### Objeto de un día

```json
{ "tipo": "cupon", "titulo": "Corte de cabello",
  "discount": { "type": "percent", "value": 20 },
  "label": "20% OFF",
  "condiciones": "No acumulable.",
  "validUntil": "2026-12-31" }
```

Tipos de `discount`: `percent` (value), `fixed` (value en S/), `nxm` (buy, pay), `free` (ítem gratis).
`label` se autogenera desde `discount` para que el texto nunca contradiga el cálculo.

## 4. Flujo del cupón

1. **Abrir casilla** → `POST /campaigns/:id/days/:n/open` (token anónimo).
   La API revisa que el día ya esté disponible (hora del servidor, zona `America/Lima`), crea `coupons/{code}` **idempotente** (mismo cliente + día = mismo cupón) y lo devuelve.
2. **Mostrar** → QR con `https://app.tudominio.com/v/{code}`.
3. **Validar** → `GET /coupons/:code` (cajero): estado, beneficio, vigencia.
4. **Canjear** → `POST /coupons/:code/redeem` (cajero). Corre en **transacción** de Firestore: lee el cupón, comprueba `status==="issued"` y `now<=validUntil`, escribe `redeemed` y la bitácora. Dos cajeros a la vez: solo uno gana.

### Código

```
PREFIJO-DD-CLIENTE-FIRMA     ej. EN-08-K3F9-7QX2M
```

- `FIRMA = base31( HMAC_SHA256(secret_campaña, campaignId|día|clientId) )[0..5]`
- Sirve para descartar códigos falsos sin consultar la base. La **verdad** es el documento `coupons/{code}`: si no existe, no vale.
- Alfabeto sin `0/O/1/I/L` para evitar errores al dictar. Limitar intentos de validación por IP/cajero (rate limit en NestJS).
- Anti-captura: el reloj en vivo del ticket se mantiene.

## 5. Fecha límite del cupón

Campos: `validFrom` (= fecha de su día) y `validUntil`.

Precedencia: `cupón.validUntil` → `campaña.validUntil` → sin límite.

Reglas:

- Se guarda como `Timestamp` al **final del día en Lima** (23:59:59 `America/Lima`).
- El servidor decide: `now <= validUntil`. Nunca el reloj del celular.
- `validUntil >= validFrom`; el admin lo ve validado en el formulario.
- Un cron (Cloud Scheduler) marca `expired` por lotes, solo para reportes; la validación real siempre compara fechas.
- Mostrar al cliente: "Válido hasta el 31 de diciembre (quedan 23 días)". El HTML ya lo hace.
- Botón de admin "aplicar esta fecha a todos los cupones" (ya está en el HTML v2).

## 6. Descuentos y fórmulas (calculadora)

`P` = precio normal · `F` = precio final · `d` = descuento % · `C` = costo

| Caso | Fórmula |
|---|---|
| Precio final | `F = P × (1 − d/100)` |
| Ahorro | `P − F` |
| % de descuento | `d = (P − F) / P × 100` |
| Precio normal desde el final | `P = F / (1 − d/100)`  (d < 100) |
| Promo NxM (lleva N, paga M) | `d = (N − M) / N × 100` → 2x1 = 50 %, 3x2 = 33,33 % |
| Margen con descuento | `m = (F − C) / F × 100` |
| Descuento máximo sin perder | `d_max = (P − C) / P × 100` |

Dos descuentos seguidos **no se suman**: 20 % + 10 % = `1 − 0,8 × 0,9` = **28 %**, no 30 %.
Redondeo: calcular con decimales y redondear solo al mostrar (2 decimales). En backend, usar enteros en céntimos para precios.

## 7. Seguridad (resumen)

- Reglas de Firestore: lectura pública solo de `campaigns.config` con `status=="live"`; `coupons`, `redemptions` y `users` solo por API (Admin SDK) o por rol y `tenantId` del token.
- NestJS: `AuthGuard` (verifica ID token) + `RolesGuard` (`@Roles('admin')`) + `TenantGuard` (compara `tenantId` del token con el recurso).
- Validar el `config` entrante con DTO (`class-validator`): colores hex, URLs solo `http/https`, tamaños máximos. El front ya escribe con `textContent`; mantener esa regla en Angular (no usar `innerHTML` ni `bypassSecurityTrust*`).
- Subida de imágenes y logos: Firebase Storage con límite de tamaño y tipo.
- App Check activado para frenar bots en `open`.

## 8. API (NestJS)

| Método | Ruta | Rol |
|---|---|---|
| GET | `/public/campaigns/:slug` | público |
| POST | `/campaigns/:id/days/:n/open` | cliente anónimo |
| GET | `/coupons/:code` | cajero, admin |
| POST | `/coupons/:code/redeem` | cajero, admin |
| GET/PUT | `/admin/campaigns/:id` | admin |
| GET | `/admin/campaigns/:id/redemptions.csv` | admin |
| POST | `/admin/cashiers` | admin |
| POST | `/super/tenants` · `/super/admins` | superadmin |

## 9. Del HTML actual a Angular

| Hoy (HTML) | Angular |
|---|---|
| `CONFIG_INICIAL`, `config` | interfaz `CampaignConfig` + `CampaignStore` (signals) |
| `Fechas`, `Calendario` | `DateService` (hora del servidor como referencia) |
| `Cupones` (hash, firma) | **API** (emisión, firma, canje) |
| `DISENOS` | un componente por layout (`ClassicGrid`, `Tetris`, …) |
| `CONTENIDOS` | un componente por tipo de día |
| `Intro`, `Nieve` | `IntroComponent`, `SnowComponent` |
| `Panel` (+ pestaña Objeto) | módulo `/admin` con formularios reactivos |
| `Ruta` (hash) | Angular Router (`/c/:slug`, `/c/:slug/calendario`) |
| `Calculadora` | `DiscountCalculatorComponent` + `DiscountService` (fórmulas §6, testeables) |
| `Almacen` (localStorage) | reemplazado por API; localStorage solo para el ID anónimo |

## 10. Fases

1. **Núcleo**: proyecto Firebase, modelo §3, `GET` público, UI de plantilla leyendo `config` por `slug`.
2. **Cupones**: emisión idempotente, QR `/v/:code`, canje transaccional, vigencia §5.
3. **Admin**: login, editor de campaña (formularios del HTML v2), subida de logo, CSV.
4. **Super admin**: alta de negocios y dueños, suspender tenants.
5. **Extras**: dominio propio, plantillas de campaña (Navidad, Día de la Madre), métricas (aperturas y canjes por día).
