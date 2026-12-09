import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { signal } from '@angular/core';
import { describe, expect, it } from 'vitest';
import type { Campaign, CampaignConfig, CampaignStatus } from '../../domain/campaign.types';
import { CampaignStore } from '../../core/state/campaign.store';
import { campaignLiveGuard } from './campaign-live.guard';

/** Stub of `CampaignStore`: only what the guard reads, fully controlled. */
class StubStore {
  campaign = signal<Campaign | null>(null);
  ensureLoaded = async (): Promise<void> => {};
}

const routeStub = () =>
  ({ snapshot: { paramMap: { get: () => 'aviento' } } } as unknown as ActivatedRouteSnapshot);

const stateStub = () =>
  ({ url: '/c/aviento/calendario' } as unknown as RouterStateSnapshot);

const campaign = (status: CampaignStatus): Campaign =>
  ({
    id: 'mock-campaign',
    slug: 'aviento',
    status,
    config: {} as CampaignConfig,
    openedDays: [],
  }) as Campaign;

describe('campaignLiveGuard', () => {
  let store: StubStore;
  let captured: unknown[] | null;

  const setup = (ensureLoaded?: () => Promise<void>) => {
    captured = null;
    TestBed.configureTestingModule({
      providers: [
        { provide: CampaignStore, useClass: StubStore },
        {
          provide: Router,
          useValue: {
            createUrlTree: (commands: unknown[]) => {
              captured = commands;
              return { url: '/cerrada' } as unknown as UrlTree;
            },
          },
        },
      ],
    });
    store = TestBed.inject(CampaignStore) as unknown as StubStore;
    if (ensureLoaded) store.ensureLoaded = ensureLoaded;
  };

  const activate = () =>
    TestBed.runInInjectionContext(() => campaignLiveGuard(routeStub(), stateStub()));

  it('lets a live campaign through and does not redirect', async () => {
    setup();
    store.campaign.set(campaign('live'));
    const result = await activate();
    expect(result).toBe(true);
    expect(captured).toBeNull();
  });

  it('redirects a draft campaign to /cerrada', async () => {
    setup();
    store.campaign.set(campaign('draft'));
    const result = await activate();
    expect(captured).toEqual(['/cerrada']);
    expect((result as unknown as { url: string }).url).toBe('/cerrada');
  });

  it('redirects a paused campaign to /cerrada', async () => {
    setup();
    store.campaign.set(campaign('paused'));
    const result = await activate();
    expect(captured).toEqual(['/cerrada']);
    expect((result as unknown as { url: string }).url).toBe('/cerrada');
  });

  it('lets through when ensureLoaded rejects (best-effort load)', async () => {
    setup(async () => {
      throw new Error('campaign not found');
    });
    store.campaign.set(null);
    const result = await activate();
    expect(result).toBe(true);
    expect(captured).toBeNull();
  });
});
