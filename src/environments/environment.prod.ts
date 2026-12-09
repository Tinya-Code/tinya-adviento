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
  /** Campaign served by this deployment (routes without `:slug`). */
  campaignSlug: 'aviento',
};
