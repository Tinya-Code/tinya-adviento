import type { AuthSchema } from '@tinya-code/gas-admin-ui';

/**
 * Login screen of the admin engine.
 * Fase 5: add `google` to providers and `firebase: { exchangeEndpoint: '/auth/firebase' }`
 * once the Firebase project config lives in `src/environments/environment*.ts`.
 */
export const authSchema: AuthSchema = {
  providers: ['password'],
  loginFields: [
    { key: 'email', type: 'email', required: true },
    { key: 'password', type: 'password', required: true },
  ],
  // Admin shell (PLAN-FASES §5.1). Fase 5 points it at the first resource
  // (e.g. `/admin/dashboard`) once the catalog has entries.
  redirectAfterLogin: '/admin',
  rememberMe: false,
};
