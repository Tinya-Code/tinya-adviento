import { computed, Injectable, signal } from '@angular/core';
import { MOCK_AUTH_USERS, type MockUserRecord } from './mock-auth.seed';

export interface AuthSessionUser {
  id: string;
  email: string;
  name: string;
  role: string;
  tenantId?: string;
}

/**
 * Mock authentication service simulating backend role login (`usuario`,
 * `admin`, `superadmin`) against `MOCK_AUTH_USERS`.
 */
@Injectable({ providedIn: 'root' })
export class MockAuthService {
  private readonly _user = signal<AuthSessionUser | null>(null);
  private readonly _token = signal<string | null>(null);

  readonly user = this._user.asReadonly();
  readonly token = this._token.asReadonly();
  readonly isAuthenticated = computed(() => this._user() !== null && this._token() !== null);
  readonly role = computed(() => this._user()?.role ?? '');

  async login(email: string, password: string): Promise<AuthSessionUser> {
    const normalized = email.trim().toLowerCase();
    const match: MockUserRecord | undefined = MOCK_AUTH_USERS.find(
      (u) => u.email.toLowerCase() === normalized && u.password === password,
    );

    if (!match) {
      throw new Error('Credenciales incorrectas. Revisa doc/USUARIOS-PRUEBA.md.');
    }

    const sessionUser: AuthSessionUser = {
      id: match.id,
      email: match.email,
      name: match.name,
      role: match.role,
      tenantId: match.tenantId,
    };

    this._user.set(sessionUser);
    this._token.set(`mock-jwt-${match.role}-${match.id}`);
    return sessionUser;
  }

  async logout(): Promise<void> {
    this._user.set(null);
    this._token.set(null);
  }
}
