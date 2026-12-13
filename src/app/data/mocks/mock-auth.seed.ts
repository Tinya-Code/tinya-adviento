import users from './json/auth/users.json';

export type MockRole = 'usuario' | 'admin' | 'superadmin';

export interface MockUserRecord {
  id: string;
  email: string;
  password: string;
  name: string;
  role: MockRole;
  tenantId: string;
  /** Optional: only client accounts carry it (`POST /auth/register`). */
  phone?: string;
  /** Optional: absent in older seeds, `true` for every live account. */
  active?: boolean;
}

/**
 * Seed accounts for local development and QA across all 3 roles, loaded from
 * `json/auth/users.json` (the mock's credential resource behind
 * `POST /auth/login`; never exposed by the real API). Documented in
 * `doc/USUARIOS-PRUEBA.md`.
 */
export const MOCK_AUTH_USERS = users as unknown as readonly MockUserRecord[];
