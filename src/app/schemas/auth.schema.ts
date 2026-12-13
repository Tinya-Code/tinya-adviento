import type { AuthSchema } from '@tinya-code/gas-admin-ui';
import { environment } from '../../environments/environment';

/**
 * Login screen of the admin engine.
 * Activates Google + Password once Firebase web credentials are configured,
 * otherwise uses Password auth against the REST API.
 */
export const authSchema: AuthSchema = {
  providers: environment.firebase.apiKey ? ['google', 'password'] : ['password'],
  loginFields: [
    { key: 'email', type: 'email', required: true },
    { key: 'password', type: 'password', required: true },
  ],
  redirectAfterLogin: ({ role }) =>
    role === 'superadmin' ? '/super/dashboard' : '/admin/dashboard',
  rememberMe: false,
  ...(environment.firebase.apiKey
    ? { firebase: { exchangeEndpoint: '/auth/firebase' } }
    : {}),
};
