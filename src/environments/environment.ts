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
   * Slug of the campaign this deployment serves. Used by the routes that
   * carry no `:slug` (`/v/:code`, `/caja`) to load campaign context.
   */
  campaignSlug: 'aviento',
};
