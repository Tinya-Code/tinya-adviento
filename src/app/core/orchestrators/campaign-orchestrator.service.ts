import { inject, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { RestCampaignApi } from '../../data/apis/rest-campaign-api';
import { MockCampaignApi } from '../../data/mocks/mock-campaign-api';
import type { Campaign } from '../../domain/campaign.types';
import type { CampaignApi } from '../../domain/contracts';

/**
 * Campaign data orchestrator: switches between `MockCampaignApi` and
 * `RestCampaignApi` via the `useMocks` flag.
 */
@Injectable({ providedIn: 'root' })
export class CampaignOrchestratorService implements CampaignApi {
  private readonly restApi = inject(RestCampaignApi);
  private readonly mockApi = new MockCampaignApi();

  readonly useMocks = signal<boolean>(environment.useMocks);

  private active(): CampaignApi {
    return this.useMocks() ? this.mockApi : this.restApi;
  }

  getBySlug(slug: string): Promise<Campaign> {
    return this.active().getBySlug(slug);
  }

  openDay(campaignId: string, day: number): Promise<number[]> {
    return this.active().openDay(campaignId, day);
  }
}
