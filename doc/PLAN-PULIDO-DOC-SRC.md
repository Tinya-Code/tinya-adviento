# Crítica Técnica y Plan de Pulido desde `doc/src`

Este documento analiza por partes la implementación de referencia en `doc/src/`, realiza una crítica objetiva de lo construido en `src/`, y define un plan por fases con tareas pequeñas para pasar con criterio lo mejor de `doc/src/` respetando las reglas del proyecto (sin botones de prueba, con orquestadores Mock/API, sin `innerHTML`/`bypassSecurityTrust*`, y con separación estricta de responsabilidades).

---

## 1. Crítica técnica de lo realizado hasta ahora

### Lo que está bien encaminado
- **Separación Público vs Admin**: `features/public/` y `features/admin/` + `schemas/` tienen cero importaciones cruzadas; el admin vive íntegramente en schemas declarativos de `@tinya-code/gas-admin-ui`.
- **Arquitectura de datos en 3 capas**: Datos Mock + Servicios Mock (`MockAuthService`, `MockCampaignApi`, `MockCouponApi`) + Servicios API Real (`RestAuthService`, `RestCampaignApi`, `RestCouponApi`) + Orquestadores con bandera `useMocks` (`AuthOrchestratorService`, `CampaignOrchestratorService`, `CouponOrchestratorService`).
- **Flujo de entrada limpio**: `/c/:slug` muestra solo Landing + Header simple (logo + "Ingresar") + Login Modal centrado que bifurca por rol (`usuario` → pantalla de carga → calendario; `admin`/`superadmin` → `/admin` o `/super`).
- **Seguridad SVG**: `DecorationLayerComponent` usa templates SVG declarativos sin `innerHTML` ni `bypassSecurityTrustHtml` (mejor que `doc/src` en seguridad).

### Problemas, deuda técnica y faltantes detectados al comparar con `doc/src/`
1. **Bug en animación `avion` (`AvionAnimationComponent`)**: falta `<animateMotion dur="4s" repeatCount="indefinite" rotate="auto"><mpath href="#ruta"/></animateMotion>` que sí está en `doc/src/app/intro/animations/plane-anim.component.ts`. Hoy el avión queda estático.
2. **Efecto Papá Noel incompleto (`EffectsService` vs `InteractionService`)**: en `doc/src/app/interactions/santa-fx.component.ts`, Papá Noel asoma por la derecha **con burbuja de diálogo (`phrase`)** al abrir un cupón o tocar un regalo; en `src/`, `EffectsService.santa(x, y)` no monta el personaje con su globo.
3. **Falta `partyMode` visual en los focos de `DecorationLayerComponent`**: `doc/src/app/interactions/decor-layer.component.ts` acelera los focos (`[style.animation-duration]="fx.partyMode() ? '.25s' : null"`) cuando está activo el modo fiesta; en `src/` los focos no reaccionan al `partyMode`.
4. **Duplicación de lógica entre `TetrisGridComponent` y `HandMapGridComponent`**: en `doc/src/app/calendar/layouts/shapes-grid.component.ts` + `grid-math.ts`, ambas estrategias comparten un único motor de piezas y `elementWidth()` (`ResizeObserver` + `DestroyRef`). En `src/`, ambos grids duplican cálculo de ancho/piezas.
5. **Falta `ChangeDetectionStrategy.OnPush`** en varios componentes públicos (`LandingPageComponent`, `LoadingOverlayComponent`, `DecorationLayerComponent`, `CalendarActionsComponent`), mientras que `doc/src/` lo aplica de forma consistente en componentes zoneless.
6. **Archivos legacy y carpeta `shell/` mezclada**:
   - `src/app/features/public/shell/intro.ts` y `intro.spec.ts` siguen existiendo como puente de compatibilidad hacia `loading-screens/`.
   - Componentes propios del Calendar Shell (`campaign-header.ts`, `house-footer.ts`, `chimney.ts`, `snowman.ts`, `social-wall.ts`, `guirnalda.ts`, `snow.ts`, `effects-layer.ts`, `effects.service.ts`) siguen viviendo en `shell/` en lugar de `calendar-shell/`.
7. **Dependencia residual de `CalculatorComponent` / `calculadora`**: el usuario indicó eliminar botones/herramientas de prototipo; revisar si `CalculatorComponent` queda solo para uso interno/admin o se retira del modal público.

---

## 2. Plan por fases de pulido (referencia `doc/src/`)

### Fase 1 — Animaciones, `SantaFxComponent` y `partyMode` ✅ (hecha)

- [x] **1.1** Agregar `<animateMotion>` con `<mpath href="#ruta"/>` en `AvionAnimationComponent` (`loading-screens/animations/avion-animation.ts`).
- [x] **1.2** Crear `SantaFxComponent` en `calendar-shell/atmosphere/santa-fx.ts` reutilizando `SantaAnimationComponent`.
- [x] **1.3** Actualizar `EffectsService` + `EffectsLayer` para renderizar `SantaFxComponent` con frase y exponer `fiestaMode`.
- [x] **1.4** Conectar `[style.animation-duration]="effects.fiestaMode() ? '0.25s' : null"` en los focos de `DecorationLayerComponent` y deduplicar ramas con `@for`.
- [x] **1.5** Tests unitarios de `AvionAnimationComponent`, `SantaFxComponent` y `partyMode`.

---

### Fase 2 — `elementWidth()` y unificación de Grids (`ShapesGridComponent`) ✅ (hecha)

- [x] **2.1** Crear `src/app/shared/ui/utils/element-width.ts` (signal reactivo con `ResizeObserver` + `DestroyRef`).
- [x] **2.2** Consolidar la matemática compartida de piezas (`toGridPieceLayout`, `mapPieces` en `domain/grid-pieces.ts`) eliminando duplicación entre `TetrisGrid` y `HandMapGrid`.
- [x] **2.3** Aplicar `ChangeDetectionStrategy.OnPush` y `elementWidth()` en `TetrisGrid` y `HandMapGrid`.
- [x] **2.4** Verificados los tests de los grids.

---

### Fase 3 — Reorganización definitiva de `calendar-shell/` y limpieza de `shell/` ✅ (hecha)

- [x] **3.1** `DecorationLayerComponent`, `SantaFxComponent` y `CalendarActionsComponent` organizados bajo `calendar-shell/`.
- [x] **3.2** Migrados los tests de `shell/intro.spec.ts` dentro de `loading-screens/loading-screens.spec.ts` y eliminado el shim `shell/intro.ts`.
- [x] **3.3** Aplicado `ChangeDetectionStrategy.OnPush` en `LandingHeaderComponent`, `LandingPageComponent`, `LoginModalComponent`, `LoadingOverlayComponent`, `DecorationLayerComponent`, `SantaFxComponent`, `AvionAnimationComponent`, `EffectsLayer` y `CalendarActionsComponent`.
- [x] **3.4** Confirmado que la navegación del calendario solo expone acciones de producción (`🎟️ Mis cupones`).

---

### Fase 4 — Verificación integral y cierre ✅ (hecha)

- [x] **4.1** Cero importaciones cruzadas entre `features/public/` y `features/admin/` + `schemas/`.
- [x] **4.2** Cero `innerHTML` / `bypassSecurityTrust*` y cero botones de prototipo en el público.
- [x] **4.3** `ng test --watch=false` (**37 archivos, 226 tests** ✅) y `ng build --configuration development` ✅.
- [x] **4.4** Commiteado en `feat/migracion-angular`.
