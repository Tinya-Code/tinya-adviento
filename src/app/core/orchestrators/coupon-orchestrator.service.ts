import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { RestCouponApi } from '../../data/apis/rest-coupon-api';
import { MockCouponApi } from '../../data/mocks/mock-coupon-api';
import type { Coupon, CouponApi } from '../../domain/contracts';

/**
 * Coupon data orchestrator: switches between `MockCouponApi` and
 * `RestCouponApi` via the `useMocks` flag.
 */
@Injectable({ providedIn: 'root' })
export class CouponOrchestratorService implements CouponApi {
  private readonly restApi = inject(RestCouponApi);
  private readonly mockApi = new MockCouponApi();

  readonly useMocks = signal<boolean>(environment.useMocks);

  private active(): CouponApi {
    return this.useMocks() ? this.mockApi : this.restApi;
  }

  issue(campaignId: string, day: number): Promise<Coupon> {
    return this.active().issue(campaignId, day);
  }

  getByCode(code: string): Promise<Coupon> {
    return this.active().getByCode(code);
  }

  redeem(code: string): Promise<Coupon> {
    return this.active().redeem(code);
  }

  listMine(campaignId: string): Promise<Coupon[]> {
    return this.active().listMine(campaignId);
  }
}
