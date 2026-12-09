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
import { CampaignOrchestratorService } from './core/orchestrators/campaign-orchestrator.service';
import { CouponOrchestratorService } from './core/orchestrators/coupon-orchestrator.service';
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
    // Components and stores talk exclusively to the Orchestrator services,
    // which switch between Mock and Real API via `environment.useMocks`.
    { provide: CAMPAIGN_API, useExisting: CampaignOrchestratorService },
    { provide: COUPON_API, useExisting: CouponOrchestratorService },
  ],
};
