import { computed, inject, Injectable, signal } from '@angular/core';
import { SESSION_TOKEN_KEY, SESSION_USER_KEY } from '@tinya-code/gas-admin-ui';
import { environment } from '../../../environments/environment';
import { RestAuthService } from '../../data/apis/rest-auth.service';
import { MockAuthService, type AuthSessionUser } from '../../data/mocks/mock-auth.service';

/**
 * Authentication orchestrator: routes auth operations to `MockAuthService`
 * or `RestAuthService` based on the `useMocks` flag.
 */
@Injectable({ providedIn: 'root' })
export class AuthOrchestratorService {
  private readonly mockAuth = inject(MockAuthService);
  private readonly restAuth = inject(RestAuthService);

  /** Flag deciding Mock vs Real API (defaults to `environment.useMocks`). */
  readonly useMocks = signal<boolean>(environment.useMocks);

  readonly user = computed(() =>
    this.useMocks() ? this.mockAuth.user() : this.restAuth.user(),
  );

  readonly isAuthenticated = computed(() =>
    this.useMocks() ? this.mockAuth.isAuthenticated() : this.restAuth.isAuthenticated(),
  );

  readonly role = computed(() =>
    this.useMocks() ? this.mockAuth.role() : this.restAuth.role(),
  );

  async login(email: string, password: string): Promise<AuthSessionUser> {
    if (this.useMocks()) {
      const user = await this.mockAuth.login(email, password);
      this.syncMockSessionStorage(user, this.mockAuth.token());
      return user;
    }
    return this.restAuth.login(email, password);
  }

  async loginWithGoogle(): Promise<AuthSessionUser> {
    if (this.useMocks()) {
      throw new Error('Google login is only available when useMocks is false.');
    }
    return this.restAuth.loginWithGoogle();
  }

  async logout(): Promise<void> {
    if (this.useMocks()) {
      await this.mockAuth.logout();
      this.clearSessionStorage();
      return;
    }
    await this.restAuth.logout();
  }

  private syncMockSessionStorage(user: AuthSessionUser, token: string | null): void {
    try {
      if (token) {
        sessionStorage.setItem(SESSION_TOKEN_KEY, token);
        sessionStorage.setItem(SESSION_USER_KEY, JSON.stringify(user));
      }
    } catch {
      /* ignore storage errors in restricted contexts */
    }
  }

  private clearSessionStorage(): void {
    try {
      sessionStorage.removeItem(SESSION_TOKEN_KEY);
      sessionStorage.removeItem(SESSION_USER_KEY);
    } catch {
      /* ignore */
    }
  }
}
