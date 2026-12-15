import { inject, provideBrowserGlobalErrorListeners, isDevMode } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import {
  API_URL,
  AuthService,
  SCOPE_PROVIDER,
  apiErrorInterceptor,
  provideFirebaseAdapter,
  provideGasAdmin,
} from '@tinya-code/gas-admin-ui';
import { routes } from './app.routes';
import { schemas } from './schemas/registry';
import { authSchema } from './schemas/auth.schema';
import { AppFirebaseAuthAdapter } from './core/auth/firebase-auth.adapter';
import { CAMPAIGN_API, COUPON_API } from './core/tokens';
import { initAppCheck } from './core/auth/app-check';
import { registerAdminActions } from './features/admin/admin-actions';
import { AppScopeProvider, appScopeHandle, attachAppScopeProvider } from './core/scope/app-scope-provider';
import { RestCampaignApi } from './data/apis/rest-campaign-api';
import { RestCouponApi } from './data/apis/rest-coupon-api';
import { mockAdminInterceptor } from './data/mocks/mock-admin-http.interceptor';
import { MockCampaignApi } from './data/mocks/mock-campaign-api';
import { MockCouponApi } from './data/mocks/mock-coupon-api';
import { environment } from '../environments/environment';
import { provideServiceWorker } from '@angular/service-worker';

// App Check activates at startup only with real credentials (Fase 4);
// with empty keys `initAppCheck()` no-ops and tokens stay null.
initAppCheck();
registerAdminActions();

export const appConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(
      withInterceptors([
        apiErrorInterceptor,
        // In-app backend for the admin engine (`driver: 'rest'`) while
        // `environment.useMocks` is on. Registered after apiErrorInterceptor
        // so error envelopes become ApiError exactly as with the real API;
        // `environment.prod.ts` keeps useMocks: false, so production never
        // registers it. See odd/tasks/admin-mock-http.md (S8).
        ...(environment.useMocks ? [mockAdminInterceptor] : []),
      ]),
    ),
    // driver: 'rest' → real verbs + Bearer header against the NestJS API.
    // Multitenant-scope S4: `scope: { provider, attach: 'query' }` adjunta
    // `?tenantId=` a peticiones de recursos `scope: 'tenant'` y falla ruidoso
    // sin scope activo. Cero impacto en recursos globales.
    // R2-DI-CONTEXT: el provider NO puede ser `new AppScopeProvider()` —
    // `provideGasAdmin()` se evalúa a nivel de módulo, fuera de contexto de
    // inyección (NG0203). Se pasa el handle de módulo y la factory de
    // `SCOPE_PROVIDER` más abajo adjunta la instancia real al inyectarse.
    provideGasAdmin({
      schemas,
      auth: authSchema,
      driver: 'rest',
      scope: { provider: appScopeHandle, attach: 'query' },
    }),
    // "Later registration wins": este registro pisa al `useValue` que
    // `provideGasAdmin()` declara para `SCOPE_PROVIDER`. La factory corre
    // dentro de contexto de inyección y adjunta la instancia real al handle
    // antes de devolverlo (multitenant-scope R2-DI-CONTEXT).
    {
      provide: SCOPE_PROVIDER,
      useFactory: () => {
        attachAppScopeProvider(inject(AppScopeProvider));
        return appScopeHandle;
      },
    },
    // Firebase Auth activates as soon as environment.firebase.apiKey is filled in.
    ...(environment.firebase.apiKey ? [provideFirebaseAdapter(new AppFirebaseAuthAdapter())] : []),
    { provide: API_URL, useValue: environment.apiUrl },
    // Components and stores talk exclusively to the CAMPAIGN_API/COUPON_API
    // tokens; the factory below picks Mock vs Real API at boot via
    // `environment.useMocks` (no runtime switching).
    {
      provide: CAMPAIGN_API,
      useFactory: () =>
        environment.useMocks ? new MockCampaignApi() : inject(RestCampaignApi),
    },
    {
      provide: COUPON_API,
      useFactory: () =>
        environment.useMocks ? new MockCouponApi() : inject(RestCouponApi),
    }, provideServiceWorker('ngsw-worker.js', {
            enabled: !isDevMode(),
            registrationStrategy: 'registerWhenStable:30000'
          }),
  ],
};
