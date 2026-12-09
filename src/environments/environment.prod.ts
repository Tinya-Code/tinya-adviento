/* Production environment: real REST API, mock sources off. */
export const environment = {
  production: true,
  useMocks: false,
  apiUrl: 'https://api.tudominio.com/api/v1',
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: '',
  },
  /**
   * ReCAPTCHA v3 site key for Firebase App Check (Fase 4). Empty = App Check
   * stays off; fill it together with `firebase.apiKey` to activate it.
   */
  appCheckSiteKey: '',
  /** Campaign served by this deployment (routes without `:slug`). */
  campaignSlug: 'aviento',
};
