import { inject, Injectable } from '@angular/core';
import { AuthService } from '@tinya-code/gas-admin-ui';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import type { AuthSessionUser } from '../mocks/mock-auth.service';

/**
 * Real API authentication adapter delegating to `@tinya-code/gas-admin-ui`'s
 * `AuthService` (password or Firebase token exchange).
 */
@Injectable({ providedIn: 'root' })
export class RestAuthService {
  private readonly auth = inject(AuthService);

  readonly user = this.auth.user;
  readonly isAuthenticated = this.auth.isAuthenticated;
  readonly role = this.auth.role;

  async login(email: string, password: string): Promise<AuthSessionUser> {
    const useFirebase = Boolean(environment.firebase.apiKey);
    const result = await firstValueFrom(
      useFirebase
        ? this.auth.loginWithFirebasePassword(email, password)
        : this.auth.login(email, password),
    );
    return {
      id: String((result as { id?: unknown }).id ?? ''),
      email: String((result as { email?: unknown }).email ?? email),
      name: String((result as { name?: unknown }).name ?? ''),
      role: String(result.role ?? this.auth.role()),
      tenantId: (result as { tenantId?: string }).tenantId,
    };
  }

  async loginWithGoogle(): Promise<AuthSessionUser> {
    const result = await firstValueFrom(this.auth.loginWithGoogle());
    return {
      id: String((result as { id?: unknown }).id ?? ''),
      email: String((result as { email?: unknown }).email ?? ''),
      name: String((result as { name?: unknown }).name ?? ''),
      role: String(result.role ?? this.auth.role()),
      tenantId: (result as { tenantId?: string }).tenantId,
    };
  }

  async logout(): Promise<void> {
    await firstValueFrom(this.auth.logout());
  }
}
