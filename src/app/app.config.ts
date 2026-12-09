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
import { environment } from '../environments/environment';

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
  ],
};
