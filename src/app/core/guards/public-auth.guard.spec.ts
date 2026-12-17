import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tinya-code/gas-admin-ui';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { provideRouter, Router, type UrlTree } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../../environments/environment';
import { publicAuthGuard } from './public-auth.guard';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';
import { CampaignStore } from '../state/campaign.store';

/**
 * Access policy of the public shell (`/c/:slug/**`): an authenticated visitor
 * may bypass the Login Modal. Two identities count:
 * - the CLIENT phone session (`session_token` written by `POST /auth/login/phone`);
 *   the package AuthService only knows `admin.session.token` and cannot see
 *   this session. S9: a non-empty token is no longer trusted blindly — the
 *   guard confirms it with `GET /auth/me` (Bearer); invalid/expired clears
 *   the token and redirects to the campaign root.
 * - the package's admin session (orchestrator delegation): already validated
 *   by `AuthService.restore()` on boot, so it passes without an extra trip.
 */
describe('publicAuthGuard', () => {
  let orchestratorAuthenticated: boolean;
  const originalFetch = (globalThis as any).fetch;
  let fetchMock: any;
  let useMocksBackup: boolean;
  // S8: campaign context stub — the guard compares the session tenant
  // against the tenant of the campaign loaded for this URL.
  let storeCampaign: { slug: string; tenantId?: string } | null;
  let ensureLoadedMock: any;

  beforeEach(() => {
    sessionStorage.clear();
    orchestratorAuthenticated = false;
    useMocksBackup = environment.useMocks;
    environment.useMocks = false;
    storeCampaign = null;
    ensureLoadedMock = vi.fn(async () => {});
    fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ user: { id: 'u1' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    (globalThis as any).fetch = fetchMock;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: API_URL, useValue: '/api' },
        {
          provide: AuthOrchestratorService,
          useValue: { isAuthenticated: () => orchestratorAuthenticated },
        },
        {
          provide: CampaignStore,
          useValue: {
            campaign: () => storeCampaign,
            ensureLoaded: ensureLoadedMock,
          },
        },
      ],
    });
  });

  afterEach(() => {
    sessionStorage.clear();
    (globalThis as any).fetch = originalFetch;
    environment.useMocks = useMocksBackup;
  });

  function runGuard(slug = 'aviento') {
    const route = {
      paramMap: { get: (key: string) => (key === 'slug' ? slug : null) },
      parent: null,
    } as unknown as ActivatedRouteSnapshot;
    return TestBed.runInInjectionContext(() =>
      publicAuthGuard(route, {} as RouterStateSnapshot),
    );
  }

  function redirectUrl(result: unknown) {
    return TestBed.inject(Router).serializeUrl(result as UrlTree);
  }

  it('confirms the phone session with GET /auth/me before passing (S9)', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');

    await expect(runGuard()).resolves.toBe(true);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/auth/me');
    expect(init.headers['authorization']).toBe('Bearer SESSION-1');
  });

  it('clears an invalid session_token and redirects to the campaign root', async () => {
    sessionStorage.setItem('session_token', 'STALE-1');
    fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ statusCode: 401 }), { status: 401 }),
    );
    (globalThis as any).fetch = fetchMock;

    const result = await runGuard();

    expect(result).not.toBe(true);
    expect(redirectUrl(result)).toBe('/c/aviento');
    expect(sessionStorage.getItem('session_token')).toBeNull();
  });

  it('keeps the token and passes when the API is unreachable (no proof of invalidity)', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    fetchMock = vi.fn(async () => {
      throw new TypeError('network down');
    });
    (globalThis as any).fetch = fetchMock;

    await expect(runGuard()).resolves.toBe(true);
    expect(sessionStorage.getItem('session_token')).toBe('SESSION-1');
  });

  it('keeps the token and passes on a server error (5xx/429 is not proof of invalidity)', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ statusCode: 500, message: 'boom' }), {
          status: 500,
        }),
    );
    (globalThis as any).fetch = fetchMock;

    // A reachable-but-failing API must not log the client out: only a
    // rejected token (401/403) proves the session is dead.
    await expect(runGuard()).resolves.toBe(true);
    expect(sessionStorage.getItem('session_token')).toBe('SESSION-1');
  });

  it('keeps letting an admin session past without a client session or an extra trip', async () => {
    orchestratorAuthenticated = true;

    await expect(runGuard()).resolves.toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('redirects an anonymous visitor without asking the API', async () => {
    const result = await runGuard();

    expect(result).not.toBe(true);
    expect(redirectUrl(result)).toBe('/c/aviento');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps the local check in mock mode (no backend to ask)', async () => {
    environment.useMocks = true;
    sessionStorage.setItem('session_token', 'SESSION-1');

    await expect(runGuard()).resolves.toBe(true);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // --- adviento-config-cleanup S8: tenant de la sesión vs campaña de la URL ---

  function okWithUser(user: Record<string, unknown>) {
    fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ user }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
    );
    (globalThis as any).fetch = fetchMock;
  }

  it('clears a cross-tenant session and redirects to the campaign root', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    storeCampaign = { slug: 'aviento', tenantId: 't_aviento' };
    okWithUser({ id: 'u1', tenantId: 't_otro' });

    const result = await runGuard();

    expect(result).not.toBe(true);
    expect(redirectUrl(result)).toBe('/c/aviento');
    expect(sessionStorage.getItem('session_token')).toBeNull();
    expect(ensureLoadedMock).toHaveBeenCalledWith('aviento');
  });

  it('passes when the session tenant matches the campaign tenant', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    storeCampaign = { slug: 'aviento', tenantId: 't_aviento' };
    okWithUser({ id: 'u1', tenantId: 't_aviento' });

    await expect(runGuard()).resolves.toBe(true);
    expect(sessionStorage.getItem('session_token')).toBe('SESSION-1');
  });

  it('passes when the campaign has no tenantId (legacy, both-present rule)', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    storeCampaign = { slug: 'aviento' };
    okWithUser({ id: 'u1', tenantId: 't_aviento' });

    await expect(runGuard()).resolves.toBe(true);
    expect(sessionStorage.getItem('session_token')).toBe('SESSION-1');
  });

  it('passes when the session has no tenantId (legacy, both-present rule)', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    storeCampaign = { slug: 'aviento', tenantId: 't_aviento' };
    okWithUser({ id: 'u1' });

    await expect(runGuard()).resolves.toBe(true);
    expect(sessionStorage.getItem('session_token')).toBe('SESSION-1');
  });

  // Review finding R4: a FAILED load keeps the previous campaign (another
  // slug's) in the store — comparing against that stale tenant would destroy
  // a valid session. The comparison only applies to THIS route's campaign.
  it('keeps the session when the load fails and a stale campaign of another slug is held', async () => {
    sessionStorage.setItem('session_token', 'SESSION-1');
    storeCampaign = { slug: 'otro-negocio', tenantId: 't_otro' };
    ensureLoadedMock.mockImplementation(async () => {
      throw new TypeError('network down');
    });
    okWithUser({ id: 'u1', tenantId: 't_aviento' });

    await expect(runGuard()).resolves.toBe(true);
    expect(sessionStorage.getItem('session_token')).toBe('SESSION-1');
  });

  it('selects the active tenant token and preserves other businesses on mismatch or switch (S5)', async () => {
    sessionStorage.setItem(
      'client_sessions',
      JSON.stringify({ t_aviento: 'TOK-AVIENTO', t_mia: 'TOK-MIA' }),
    );
    storeCampaign = { slug: 'mia-beauty', tenantId: 't_mia' };
    okWithUser({ id: 'u2', tenantId: 't_mia' });

    await expect(runGuard('mia-beauty')).resolves.toBe(true);
    expect(fetchMock.mock.calls[0][1].headers['authorization']).toBe('Bearer TOK-MIA');

    // Cross-tenant rejection on mia-beauty must clear ONLY t_mia, never t_aviento.
    storeCampaign = { slug: 'mia-beauty', tenantId: 't_mia' };
    okWithUser({ id: 'u1', tenantId: 't_aviento' });
    const rejected = await runGuard('mia-beauty');
    expect(rejected).not.toBe(true);
    expect(redirectUrl(rejected)).toBe('/c/mia-beauty');
    expect(JSON.parse(sessionStorage.getItem('client_sessions') ?? '{}')).toEqual({
      t_aviento: 'TOK-AVIENTO',
    });
  });

  it('rotates the tenant token when /auth/me returns X-Renewed-Token or meta.renewedToken', async () => {
    sessionStorage.setItem(
      'client_sessions',
      JSON.stringify({ t_aviento: 'TOK-OLD', t_mia: 'TOK-MIA' }),
    );
    storeCampaign = { slug: 'aviento', tenantId: 't_aviento' };
    fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            user: { id: 'u1', tenantId: 't_aviento' },
            meta: { renewedToken: 'TOK-ROTATED' },
          }),
          {
            status: 200,
            headers: {
              'content-type': 'application/json',
              'x-renewed-token': 'TOK-ROTATED',
            },
          },
        ),
    );
    (globalThis as any).fetch = fetchMock;

    await expect(runGuard('aviento')).resolves.toBe(true);
    expect(JSON.parse(sessionStorage.getItem('client_sessions') ?? '{}')).toEqual({
      t_aviento: 'TOK-ROTATED',
      t_mia: 'TOK-MIA',
    });
  });
});
