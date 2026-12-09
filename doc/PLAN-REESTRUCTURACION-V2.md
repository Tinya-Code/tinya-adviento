# Plan de Reestructuración v2: Traspaso fiel de `calendario-adviento-v2.html` → Angular + Atomic Design

Este documento define el plan por fases para corregir el traspaso visual, de flujo de navegación y de arquitectura entre `doc/calendario-adviento-v2.html` y la aplicación Angular (`@tinya-code/gas-admin-ui` + Tailwind v4).

---

## 1. Intención y restricciones (Scope estricto)

### 1.1 Qué está mal hoy y qué se corrige
1. **Inicio contaminado por el shell del calendario**: hoy `PublicLayout` renderiza `<app-campaign-header />`, `<app-public-nav />` (con los 6 botones del prototipo) y `<app-house-footer />` encima de `Home`. En `doc/calendario-adviento-v2.html`, `#vista-inicio` es una **landing limpia sin header de calendario, sin nav de pruebas y sin casa/footer**.
2. **Header del Inicio**: el Inicio (`/c/:slug`) debe tener un **header simple** con **únicamente el logo del negocio y el botón "Ingresar"**.
3. **Login como Modal (no como página aislada `/login`)**:
   - Al hacer clic en **"Ingresar"** en el header del Inicio, se abre un **Modal de Login**.
   - Según el rol autenticado, el flujo bifurca:
     - **Rol `usuario` (cliente)**: cierra el modal → muestra la **pantalla de carga / bienvenida** (las animaciones `santa` / `galleta` / `avion` / `regalo` / `arbol`) → al finalizar, entra al **Calendario** (`/c/:slug/calendario`) con todos sus estilos, nieve, guirnalda, efectos, grilla y casa/footer.
     - **Rol `admin` / `superadmin`**: cierra el modal → redirige directamente al **Panel Administrativo** (`/admin` o `/super` vía `@tinya-code/gas-admin-ui`), sin pasar por el calendario público.
4. **Limpieza de botones de prototipo en producción**:
   - En `doc/calendario-adviento-v2.html`, `<nav class="barra">` tenía botones para probar rápido en un solo HTML (`🏠 Inicio`, `🗓️ Calendario`, `🎟️ Mis cupones`, `🧮 Calculadora`, `✨ Ver bienvenida`, `🔑 Entrar` / `⚙️ Configurar` / `🧾 Modo caja`).
   - En producción, esa barra **no se replica como menú de pruebas**:
     - La configuración (`<aside id="panel">`) vive **solo en `/admin`** (schemas de `gas-admin-ui`).
     - La lógica de negocio (emisión, vigencia, canje) la delega la **API**.
     - En la vista del calendario del cliente solo quedan las acciones reales de usuario (ej. `🎟️ Mis cupones`, volver al inicio/salir), sin botones de prueba ni accesos administrativos mezclados.

### 1.2 Restricciones de arquitectura
- **Separación estricta de responsabilidades**:
  - **Pantallas de carga (`loading-screens/`)**: aisladas en su propia carpeta, con las 5 animaciones (`santa`, `galleta`, `avion`, `regalo`, `arbol`) y su servicio de orquestación.
  - **Grids del calendario (`calendar/grids/`)**: las 6 estrategias (`clasico`, `mosaico`, `arbol`, `rompecabezas`, `tetris`, `mapa`) aisladas bajo una interfaz común.
  - **Diseño Atómico (`shared/ui/`)**: `atoms/`, `molecules/`, `organisms/` con nombres significativos de dominio (sin componentes gigantes monolíticos).
  - **Público vs Admin**: `features/public/` **nunca** importa de `features/admin/` ni de `schemas/`, y viceversa. Solo comparten `domain/`, `core/` y `shared/`.
- **Seguridad y calidad**:
  - Cero `innerHTML` / `bypassSecurityTrust*` con datos de campaña.
  - Cero `pin`, `secreto` o `fechaSimulada` en el cliente.
  - `ng test` (Vitest, zoneless) y `ng build` verdes al cierre de cada fase.

---

## 2. Arquitectura objetivo de carpetas (Atomic Design + Responsabilidades)

```text
src/app/
├── shared/
│   ├── pipes/                         # Pipes puros (benefitLabel, daysLeft, couponStatus, safeUrl)
│   └── ui/                            # Diseño Atómico reutilizable
│       ├── atoms/                     #   Button, Badge, Pill, Icon, Spinner
│       ├── molecules/                 #   ModalShell, EmptyState, StepCard, CountdownBadge
│       └── organisms/                 #   (compuestos genéricos si aplican)
├── features/
│   ├── public/
│   │   ├── landing/                   # Inicio limpio (solo header simple + hero #vista-inicio)
│   │   │   ├── landing-header/        #   Header simple: logo + botón "Ingresar"
│   │   │   ├── login-modal/           #   Modal de login con bifurcación por rol
│   │   │   └── landing-page/          #   Vista #vista-inicio fiel al HTML
│   │   ├── loading-screens/           # Pantallas de carga / bienvenida aisladas
│   │   │   ├── loading-screen.service.ts
│   │   │   ├── loading-overlay/       #   Contenedor + temporizador + botón "Entrar"
│   │   │   └── animations/            #   santa, galleta, avion, regalo, arbol
│   │   ├── calendar-shell/            # Layout exclusivo de la experiencia Calendario + Billetera
│   │   │   ├── calendar-header/       #   Header completo del calendario (título, saludo, contador)
│   │   │   ├── calendar-actions/      #   Acciones mínimas de producción (Mis cupones, Salir)
│   │   │   ├── atmosphere/            #   Nieve (canvas), Guirnalda, Capa de efectos
│   │   │   └── house-footer/          #   Casa (techo, fachada, chimenea, muñeco, redes)
│   │   ├── calendar/                  # Tablero y estrategias de grilla
│   │   │   ├── calendar-board/
│   │   │   ├── cells/                 #   DayCell, ShapeCell (átomos/moléculas de casilla)
│   │   │   └── grids/                 #   classic, mosaic, tree, puzzle, tetris, hand-map
│   │   ├── content/                   # Renderers por tipo de día (mensaje, imagen, video, enlace, cupon)
│   │   ├── wallet/                    # Mis cupones + ticket con QR
│   │   └── cashier/                   # /v/:code (destino del QR)
│   └── admin/                         # Panel administrativo (gas-admin-ui schemas + actions)
```

---

## 3. Fases y tareas detalladas

### Fase A — Cimiento Atómico y limpieza de rutas/layouts ✅ (hecha)

- [x] **A.1** Crear `src/app/shared/ui/atoms/` con componentes base (`ui-button`, `ui-badge`, `ui-pill`).
- [x] **A.2** Crear `src/app/shared/ui/molecules/` con `ui-modal-shell` (backdrop, cierre por `Esc` y clic fuera, foco accesible) y `ui-step-card` (tarjetas de pasos del Inicio).
- [x] **A.3** Reemplazar el `ModalComponent` acoplado por `ui-modal-shell` reutilizable tanto para contenido de días, billetera y el nuevo Login Modal.
- [x] **A.4** Separar las rutas bajo `/c/:slug` en `app.routes.ts`:
  - `/c/:slug` → carga `LandingPage` (sin `CalendarShell`).
  - `/c/:slug/calendario` y `/c/:slug/cupones` → cargan bajo `CalendarShell`.
- [x] **A.5** Verificar con tests que `/c/:slug` renderiza sin `<app-campaign-header>`, sin `<app-public-nav>` y sin `<app-house-footer>`.

---

### Fase B — Landing fiel al HTML + Header simple + Login Modal por rol ✅ (hecha)

- [x] **B.1** Crear `LandingHeaderComponent` (`features/public/landing/landing-header/`): barra superior minimalista con **solo el logo** (`config.negocio.logo` + nombre opcional) a la izquierda y el botón **"Ingresar"** a la derecha.
- [x] **B.2** Crear `LandingPageComponent` (`features/public/landing/landing-page/`): portar `#vista-inicio` (`doc/calendario-adviento-v2.html` líneas 100–116) usando `ui-step-card` y los tokens dinámicos del tema (`--fondo1`, `--fondo2`, `--acento`). Eliminar botones de prueba de la landing.
- [x] **B.3** Crear `LoginModalComponent` (`features/public/landing/login-modal/`) dentro de `ui-modal-shell`:
  - Formulario email/password (+ Google si `environment.firebase.apiKey` está configurado) conectado a `AuthService` de `@tinya-code/gas-admin-ui`.
  - Manejo de estado de carga y errores accesibles (`role="alert"`).
- [x] **B.4** Implementar la **bifurcación por rol** al autenticar en `LoginModalComponent`:
  - Si `role === 'admin'` o `role === 'superadmin'` → cerrar modal y navegar a `/admin/dashboard` (o `/super/tenants`).
  - Si `role === 'usuario'` (cliente) → cerrar modal, disparar pantalla de carga/intro y navegar a `/c/:slug/calendario`.
- [x] **B.5** Tests unitarios de `LandingHeaderComponent`, `LandingPageComponent` y `LoginModalComponent` (verificando ambas ramas de rol).

---

### Fase C — Pantallas de carga / bienvenida aisladas (`loading-screens/`) ✅ (hecha)

- [x] **C.1** Crear `LoadingScreenService` (`features/public/loading-screens/loading-screen.service.ts`) con estado por signals (`visible`, `animacion`, `mensaje`, `globo`) y soporte `show()`, `open()`, `openAuto()`, `close()`.
- [x] **C.2** Crear `LoadingOverlayComponent` (`features/public/loading-screens/loading-overlay/`): fondo radial del tema, mensaje dinámico, barra de progreso y botón "Saltar".
- [x] **C.3** Extraer cada una de las 5 animaciones (`santa`, `galleta`, `avion`, `regalo`, `arbol`) a su propio subcomponente atómico en `features/public/loading-screens/animations/`.
- [x] **C.4** Conectar el cierre de `LoadingOverlayComponent` con la entrada limpia al tablero del calendario (`/c/:slug/calendario`) y desde `LoginModalComponent` (`usuario`).
- [x] **C.5** Tests unitarios de las 5 animaciones, `show()` y botón "Saltar" en `loading-screens.spec.ts`.

---

### Fase D — Calendar Shell, Atmósfera y Grids fieles al HTML ✅ (hecha)

- [x] **D.1** Atmósfera (`Snow`, `Guirnalda`, `EffectsLayer`) conectada exclusivamente en el Calendar Shell (y `Snow` en Landing).
- [x] **D.2** `CampaignHeader` fiel a líneas 117–124 del HTML (logo, título navideño, subtítulo, negocio, saludo calculado y pill de contador).
- [x] **D.3** Reemplazar `PublicNav` (6 botones de prototipo) por `CalendarActionsComponent` (`features/public/calendar-shell/calendar-actions/`) con acciones mínimas de producción (`🗓️ Calendario`, `🎟️ Mis cupones`, `🏠 Inicio`), sin `Calculadora`, `Ver bienvenida`, `Configurar`, `Modo caja` ni `Entrar`.
- [x] **D.4** Verificados los 6 grids en `features/public/calendar/grids/` (`classic`, `mosaic`, `tree`, `puzzle`, `tetris`, `hand-map`) y sus celdas (`DayCell`, `ShapeCell`).
- [x] **D.5** Verificado `HouseFooterComponent` al pie del calendario (y ausente en el Inicio).
- [x] **D.6** Tests de integración actualizados en `public-layout.spec.ts`, `fase3-seam.spec.ts` y `fase4-seam.spec.ts`.

---

### Fase E — Alineación final del Admin (`<aside id="panel">` → `gas-admin-ui`) y limpieza ✅ (hecha)

- [x] **E.1** Auditados los grupos de `<aside id="panel">` (`Ajustes`, `Días`, `TEMAS`/`PRESENTACIONES`, `apply-deadline`, `redemptions.csv`) contra `src/app/schemas/`.
- [x] **E.2** Verificado `/admin/dashboard` y `/super/tenants` con `shellRoutes` + `@source` en `src/styles.css`, sin chrome del layout público.
- [x] **E.3** Eliminados archivos huérfanos (`shell/public-nav.ts`, `shell/intro.html`, `shell/intro.css`, `features/public/home/`).
- [x] **E.4** Verificado `ng test --watch=false` (**37 archivos, 229 tests** ✅), `ng build --configuration development` ✅ y cero importaciones cruzadas entre `public/` y `admin/` / `schemas/`.
