export type MockRole = 'usuario' | 'admin' | 'superadmin';

export interface MockUserRecord {
  id: string;
  email: string;
  password: string;
  name: string;
  role: MockRole;
  tenantId: string;
}

/**
 * Seed accounts for local development and QA across all 3 roles.
 * Documented in `doc/USUARIOS-PRUEBA.md`.
 */
export const MOCK_AUTH_USERS: readonly MockUserRecord[] = [
  {
    id: 'user-cliente-1',
    email: 'cliente@tinya.test',
    password: 'Cliente2026!',
    name: 'Cliente Demo',
    role: 'usuario',
    tenantId: 'tenant-estilo-norte',
  },
  {
    id: 'user-admin-1',
    email: 'admin@tinya.test',
    password: 'Admin2026!',
    name: 'Dueño Estilo Norte',
    role: 'admin',
    tenantId: 'tenant-estilo-norte',
  },
  {
    id: 'user-super-1',
    email: 'super@tinya.test',
    password: 'Super2026!',
    name: 'Superadmin Dev',
    role: 'superadmin',
    tenantId: 'tenant-root',
  },
];
