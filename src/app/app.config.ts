import { provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideRouter } from '@angular/router';
import {
  API_URL,
  apiErrorInterceptor,
  provideFirebaseAdapter,
  provideGasAdmin,
} from '@tinya-code/gas-admin-ui';
import { routes } from './app.routes';
import { schemas } from './schemas/registry';
import { authSchema } from './schemas/auth.schema';
import { AppFirebaseAuthAdapter } from './core/auth/firebase-auth.adapter';
import { CAMPAIGN_API, COUPON_API } from './core/tokens';
import { MockCampaignApi } from './data/mocks/mock-campaign-api';
import { MockCouponApi } from './data/mocks/mock-coupon-api';
import { RestCampaignApi } from './data/apis/rest-campaign-api';
import { RestCouponApi } from './data/apis/rest-coupon-api';
import { initAppCheck } from './core/auth/app-check';
import { registerAdminActions } from './features/admin/admin-actions';
import { environment } from '../environments/environment';

// App Check activates at startup only with real credentials (Fase 4);
// with empty keys `initAppCheck()` no-ops and tokens stay null.
initAppCheck();
registerAdminActions();

export const appConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([apiErrorInterceptor])),
    // driver: 'rest' → real verbs + Bearer header against the NestJS API.
    provideGasAdmin({ schemas, auth: authSchema, driver: 'rest' }),
    // Firebase Auth activates as soon as environment.firebase.apiKey is filled in.
    ...(environment.firebase.apiKey ? [provideFirebaseAdapter(new AppFirebaseAuthAdapter())] : []),
    { provide: API_URL, useValue: environment.apiUrl },
    // Public campaign data: mock while the API does not exist (Fase 1–3),
    // REST client once environment.useMocks is turned off (Fase 4).
    // The mocks have constructor defaults and no @Injectable(), so they are
    // built with useFactory (useClass would throw NG0204).
    environment.useMocks
      ? { provide: CAMPAIGN_API, useFactory: () => new MockCampaignApi() }
      : { provide: CAMPAIGN_API, useClass: RestCampaignApi },
    // Coupons: mock while the API does not exist (Fase 1–3), REST client
    // once environment.useMocks is turned off (Fase 4). Same useFactory
    // pattern as CAMPAIGN_API (mocks have no @Injectable()).
    environment.useMocks
      ? { provide: COUPON_API, useFactory: () => new MockCouponApi() }
      : { provide: COUPON_API, useClass: RestCouponApi },
  ],
};
