# Plan de Conexión a `adviento-api` y Eliminación de Subida de Archivos

Este plan alinea el frontend Angular (`tinya-adviento`) con el contrato real de `adviento-api` ([frontend-integration.md](./frontend-integration.md) y [removed-endpoints.md](./removed-endpoints.md)), elimina el soporte de subida de archivos (solo links URL para imágenes/videos) y desactiva el modo mock (`useMocks: false`).

---

## 1. Cambios requeridos

### Fase 1 — Eliminación de soporte de subida de archivos (`removed-endpoints.md`)
- [x] **1.1** Eliminar `POST /admin/upload-signature` y `MOCK_UPLOAD_PATH` de `src/app/data/mocks/mock-admin-http.interceptor.ts`.
- [x] **1.2** Eliminar `signUpload`, `completeUpload` y constantes de upload de `src/app/data/mocks/mock-admin.store.ts`.
- [x] **1.3** Eliminar los tests `S7 · upload flow` de `src/app/data/mocks/mock-admin-http.spec.ts`.
- [x] **1.4** Confirmar que `campaign.schema.ts` y `days.schema.ts` usen únicamente campos `text` / `url` para logos, imágenes y videos (sin `type: 'image'` ni `type: 'file'`).
- [x] **1.5** Quitar la sección `storage` de `firebase.json` (ya no se suben archivos a Firebase Storage ni Cloudinary).

### Fase 2 — Alineación de contrato REST y Schemas (`frontend-integration.md`)
- [x] **2.1** Configurar `responseUnwrap: { dataKey: 'config' }` en `campaignSchema.endpoint` (`GET` / `PUT /admin/campaigns/current`) para que el singleton reciba y edite `campaign.config` directamente en sus 8 secciones.
- [x] **2.2** Verificar que `RestCampaignApi`, `RestCouponApi`, `dashboardSchema`, `daysSchema`, `couponsSchema`, `redemptionsSchema`, `tenantsSchema` y `superAdminsSchema` coincidan 1 a 1 con los 33 endpoints activos de `frontend-integration.md`.
- [x] **2.3** Verificar que `authSchema` (`providers: ['google', 'password']`, `firebase: { exchangeEndpoint: '/auth/firebase' }`) y `AuthOrchestratorService` trabajen contra `POST /auth/firebase` y `POST /auth/login`.

### Fase 3 — Cambio de bandera (`useMocks: false`) y verificación
- [x] **3.1** Cambiar `useMocks: false` en `src/environments/environment.ts` (apuntando a `http://localhost:3000/api/v1` con la config real de Firebase ya cargada).
- [x] **3.2** Ejecutar `ng test --watch=false` y `ng build --configuration development` verificando 0 errores y 0 referencias residuales a `upload-signature`.
