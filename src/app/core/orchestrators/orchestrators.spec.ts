import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { MOCK_AUTH_USERS } from '../../data/mocks/mock-auth.seed';
import { AuthOrchestratorService } from './auth-orchestrator.service';

describe('Orchestrators (Mock vs Real API flag)', () => {
  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
      ],
    });
  });

  it('AuthOrchestratorService authenticates all 3 mock roles when useMocks is true', async () => {
    const auth = TestBed.inject(AuthOrchestratorService);
    auth.useMocks.set(true);

    for (const seed of MOCK_AUTH_USERS) {
      const user = await auth.login(seed.email, seed.password);
      expect(user.role).toBe(seed.role);
      expect(auth.isAuthenticated()).toBe(true);
      expect(auth.role()).toBe(seed.role);
      await auth.logout();
      expect(auth.isAuthenticated()).toBe(false);
    }
  });
});
