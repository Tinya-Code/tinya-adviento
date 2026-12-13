import { inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import {
  API_URL,
  AuthService,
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
import { AppScopeProvider } from './core/scope/app-scope-provider';
import { RestCampaignApi } from './data/apis/rest-campaign-api';
import { RestCouponApi } from './data/apis/rest-coupon-api';
import { mockAdminInterceptor } from './data/mocks/mock-admin-http.interceptor';
import { MockCampaignApi } from './data/mocks/mock-campaign-api';
import { MockCouponApi } from './data/mocks/mock-coupon-api';
import { environment } from '../environments/environment';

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
    provideGasAdmin({
      schemas,
      auth: authSchema,
      driver: 'rest',
      scope: { provider: new AppScopeProvider(), attach: 'query' },
    }),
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
    },
  ],
};
