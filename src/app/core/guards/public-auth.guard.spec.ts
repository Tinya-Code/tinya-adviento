import { TestBed } from '@angular/core/testing';
import { API_URL } from '@tinya-code/gas-admin-ui';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { provideRouter, Router, type UrlTree } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { environment } from '../../../environments/environment';
import { publicAuthGuard } from './public-auth.guard';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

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

  beforeEach(() => {
    sessionStorage.clear();
    orchestratorAuthenticated = false;
    useMocksBackup = environment.useMocks;
    environment.useMocks = false;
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
});
