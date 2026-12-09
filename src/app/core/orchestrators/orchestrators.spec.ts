import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { RestCampaignApi } from '../../data/apis/rest-campaign-api';
import { RestCouponApi } from '../../data/apis/rest-coupon-api';
import { MOCK_AUTH_USERS } from '../../data/mocks/mock-auth.seed';
import { AuthOrchestratorService } from './auth-orchestrator.service';
import { CampaignOrchestratorService } from './campaign-orchestrator.service';
import { CouponOrchestratorService } from './coupon-orchestrator.service';

describe('Orchestrators (Mock vs Real API flag)', () => {
  const restCampaignStub = {
    getBySlug: vi.fn(),
    openDay: vi.fn(),
  };
  const restCouponStub = {
    issue: vi.fn(),
    getByCode: vi.fn(),
    redeem: vi.fn(),
    listMine: vi.fn(),
  };

  beforeEach(() => {
    sessionStorage.clear();
    vi.clearAllMocks();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        { provide: API_URL, useValue: 'http://localhost:3000/api/v1' },
        { provide: RestCampaignApi, useValue: restCampaignStub },
        { provide: RestCouponApi, useValue: restCouponStub },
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

  it('CampaignOrchestratorService switches between Mock and Rest via useMocks flag', async () => {
    const orchestrator = TestBed.inject(CampaignOrchestratorService);
    restCampaignStub.getBySlug.mockResolvedValue({
      id: 'rest-id',
      slug: 'rest-slug',
      status: 'live',
      openedDays: [],
      config: {} as never,
    });

    orchestrator.useMocks.set(true);
    const mockCampaign = await orchestrator.getBySlug('aviento');
    expect(mockCampaign.slug).toBe('aviento');
    expect(restCampaignStub.getBySlug).not.toHaveBeenCalled();

    orchestrator.useMocks.set(false);
    const restCampaign = await orchestrator.getBySlug('rest-slug');
    expect(restCampaign.id).toBe('rest-id');
    expect(restCampaignStub.getBySlug).toHaveBeenCalledWith('rest-slug');
  });

  it('CouponOrchestratorService switches between Mock and Rest via useMocks flag', async () => {
    const orchestrator = TestBed.inject(CouponOrchestratorService);
    restCouponStub.listMine.mockResolvedValue([]);

    orchestrator.useMocks.set(true);
    const issued = await orchestrator.issue('aviento', 1);
    expect(issued.code).toBeTruthy();
    expect(restCouponStub.listMine).not.toHaveBeenCalled();

    orchestrator.useMocks.set(false);
    await orchestrator.listMine('aviento');
    expect(restCouponStub.listMine).toHaveBeenCalledWith('aviento');
  });
});
