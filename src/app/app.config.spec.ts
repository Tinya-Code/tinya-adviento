/**
 * app.config must load at module level without an injection context
 * (multitenant-scope R2-DI-CONTEXT): `provideGasAdmin()` runs when the
 * module is imported, before bootstrap, so no `new AppScopeProvider()`
 * with `inject()` field initializers may sit in the providers array.
 */
describe('app.config (multitenant-scope S4)', () => {
  it(
    'imports at module level without an injection context (R2-DI-CONTEXT)',
    async () => {
      await expect(import('./app.config')).resolves.toBeTruthy();
    },
    // Module load is slow under full-suite contention (default is 5000ms).
    30000,
  );
});
