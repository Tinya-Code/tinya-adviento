/* Development environment: mock data sources on, local API. */
export const environment = {
  production: false,
  /** Fase 1–3: public app runs against mock APIs (CAMPAIGN_API / COUPON_API). */
  useMocks: true,
  apiUrl: 'http://localhost:3000/api/v1',
  /** Fase 4/5: paste the real Firebase web app config to activate Firebase Auth. */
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
  /**
   * Slug of the campaign this deployment serves. Used by the routes that
   * carry no `:slug` (`/v/:code`) to load campaign context.
   */
  campaignSlug: 'aviento',
};
