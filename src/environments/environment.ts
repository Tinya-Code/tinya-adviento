/* Development environment: connected to local adviento-api (`useMocks: false`). */
export const environment = {
  production: false,
  /** Connected to real NestJS API (`http://localhost:3000/api/v1`). */
  useMocks: false,
  apiUrl: 'http://localhost:3000/api/v1',
  /** Fase 4/5: paste the real Firebase web app config to activate Firebase Auth. */
  firebase: {
    apiKey: 'AIzaSyAia_YOVSYoo7eJF5UF78ixaVkrqxDwPCQ',
    authDomain: 'tinya-adviento.firebaseapp.com',
    projectId: 'tinya-adviento',
    storageBucket: 'tinya-adviento.firebasestorage.app',
    messagingSenderId: '925389441316',
    appId: '1:925389441316:web:fbab96dd42f45fac878bb1',
    measurementId: 'G-3K5PXRG4B0',
  },
  /**
   * ReCAPTCHA v3 site key for Firebase App Check (Fase 4). Empty = App Check
   * stays off; fill it together with `firebase.apiKey` to activate it.
   */
  appCheckSiteKey: '',
  /**
   * Slug of the campaign this deployment serves. Used by the routes that
   * carry no `:slug` (`/v/:code`) to load campaign context.
   */
  campaignSlug: 'aviento',
};
