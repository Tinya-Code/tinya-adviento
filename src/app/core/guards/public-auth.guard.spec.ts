import { TestBed } from '@angular/core/testing';
import type { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { provideRouter, Router, type UrlTree } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { publicAuthGuard } from './public-auth.guard';
import { AuthOrchestratorService } from '../orchestrators/auth-orchestrator.service';

/**
 * Access policy of the public shell (`/c/:slug/**`): an authenticated visitor
 * may bypass the Login Modal. Two identities count:
 * - the CLIENT phone session (`session_token` written by `POST /auth/login/phone`);
 *   the package AuthService only knows `admin.session.token` and cannot see
 *   this session, so the guard checks it directly;
 * - the package's admin session (orchestrator delegation), preserving the
 *   access admins had before the client session existed.
 */
describe('publicAuthGuard', () => {
  let orchestratorAuthenticated: boolean;

  beforeEach(() => {
    sessionStorage.clear();
    orchestratorAuthenticated = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthOrchestratorService,
          useValue: { isAuthenticated: () => orchestratorAuthenticated },
        },
      ],
    });
  });

  afterEach(() => {
    sessionStorage.clear();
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

  it('lets a client with the phone session past the Login Modal', () => {
    sessionStorage.setItem('session_token', 'SESSION-1');

    expect(runGuard()).toBe(true);
  });

  it('keeps letting an admin session past without a client session', () => {
    orchestratorAuthenticated = true;

    expect(runGuard()).toBe(true);
  });

  it('redirects an anonymous visitor to the campaign root', () => {
    const result = runGuard();

    expect(result).not.toBe(true);
    const url = TestBed.inject(Router).serializeUrl(result as UrlTree);
    expect(url).toBe('/c/aviento');
  });
});
