import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { firstValueFrom } from 'rxjs';

import { environment } from '../../../environments/environment';
import { LoadingScreenService } from '../../features/public/services/loading-screen.service';

/**
 * Authentication orchestrator — a thin delegate over the package's
 * `AuthService`, the single implementation of authentication (S1 of
 * `odd/tasks/unify-auth.md`). App-level policy is what stays here: the
 * `useMocks` flag the guards read, and the post-login role split
 * (`navigateAfterLogin`, S4).
 */
@Injectable({ providedIn: 'root' })
export class AuthOrchestratorService {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly loadingScreen = inject(LoadingScreenService);

  /** Flag deciding Mock vs Real API (defaults to `environment.useMocks`). */
  readonly useMocks = signal<boolean>(environment.useMocks);

  readonly user = computed(() => this.auth.user());
  readonly isAuthenticated = computed(() => this.auth.isAuthenticated());
  readonly role = computed(() => this.auth.role());

  /**
   * Password login through the single implementation. Keeps the Firebase
   * switch verbatim from the previous adapter: with a web config the password
   * goes through Firebase Auth and is exchanged for the session token (open
   * product question — behaviour unchanged until the user decides).
   */
  async login(email: string, password: string) {
    const useFirebase = Boolean(environment.firebase.apiKey);
    return firstValueFrom(
      useFirebase
        ? this.auth.loginWithFirebasePassword(email, password)
        : this.auth.login(email, password),
    );
  }

  async loginWithGoogle() {
    if (this.useMocks()) {
      throw new Error('Google login is only available when useMocks is false.');
    }
    return firstValueFrom(this.auth.loginWithGoogle());
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.auth.logout());
  }

  /**
   * Post-login routing by role (S4): the one place that decides where each
   * session lands — `superadmin` → `/super/tenants`, `admin` →
   * `/admin/dashboard`, `usuario` → loading/intro screen then
   * `/c/:slug/calendario`. The admin `Login` page keeps its own
   * returnUrl/`redirectAfterLogin` flow: a different context, not part of
   * this split.
   */
  async navigateAfterLogin(user: { role?: string } | null, slug?: string): Promise<boolean> {
    const role = user?.role || this.role();

    if (role === 'superadmin') {
      return this.router.navigate(['/super/tenants']);
    }
    if (role === 'admin') {
      return this.router.navigate(['/admin/dashboard']);
    }

    // Customer (`usuario`): show the loading/intro screen and enter the
    // calendar. multi-tenant-links S1: without a slug there is no tenant —
    // land on the landing instead of inventing a default business.
    if (!slug) return this.router.navigate(['/']);
    this.loadingScreen.show();
    return this.router.navigate(['/c', slug, 'calendario']);
  }
}
