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
import { TenantAwareAuthService } from './core/auth/tenant-aware-auth';
import { tenantScopeInterceptor } from './core/tenant/tenant-scope.interceptor';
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
        // Tenant scoping for superadmin `requiresTenant` resources (S2).
        // Registered after `apiErrorInterceptor` so error envelopes are still
        // produced first. A no-op unless an active tenant is set.
        tenantScopeInterceptor,
        // In-app backend for the admin engine (`driver: 'rest'`) while
        // `environment.useMocks` is on. Registered after apiErrorInterceptor
        // so error envelopes become ApiError exactly as with the real API;
        // `environment.prod.ts` keeps useMocks: false, so production never
        // registers it. See odd/tasks/admin-mock-http.md (S8).
        ...(environment.useMocks ? [mockAdminInterceptor] : []),
      ]),
    ),
    // driver: 'rest' → real verbs + Bearer header against the NestJS API.
    provideGasAdmin({ schemas, auth: authSchema, driver: 'rest' }),
    // S2: tenant-aware auth overrides `canAccess` so `requiresTenant` schemas
    // are hidden from the superadmin until a tenant is selected. Registered
    // after `provideGasAdmin()` — later registration wins, same pattern as
    // the existing `mockAdminInterceptor` comment above.
    { provide: AuthService, useClass: TenantAwareAuthService },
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
