import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { API_URL } from '@tinya-code/gas-admin-ui';
import { CampaignNotFoundError } from '../../domain/contracts';
import { RestCampaignApi } from './rest-campaign-api';
import { environment } from '../../../environments/environment';

vi.mock('firebase/app', () => ({
  getApps: vi.fn(),
  initializeApp: vi.fn(),
}));
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(),
  signInAnonymously: vi.fn(),
}));
vi.mock('firebase/app-check', () => ({
  initializeAppCheck: vi.fn(),
  ReCaptchaV3Provider: vi.fn(),
  getToken: vi.fn(),
}));

import { getApps } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';
import { initializeAppCheck, getToken } from 'firebase/app-check';

const BASE = 'http://localhost:3000/api/v1';
const originalFetch = (globalThis as any).fetch;
let fetchMock: any;

const apiKeyBackup = environment.firebase.apiKey;
const siteKeyBackup = environment.appCheckSiteKey;

const bodyOf = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

const lastInit = () => fetchMock.mock.calls[0]?.[1] as any;

const authAbsent = () => {
  environment.firebase.apiKey = '';
  environment.appCheckSiteKey = '';
  vi.mocked(getApps).mockReturnValue([]);
  vi.mocked(initializeAppCheck).mockReturnValue(null as any);
  vi.mocked(getToken).mockResolvedValue({ token: '' } as any);
};

const authPresent = () => {
  environment.firebase.apiKey = 'test-key';
  environment.appCheckSiteKey = 'site-key';
  const auth: any = { currentUser: null };
  vi.mocked(getApps).mockReturnValue([]);
  vi.mocked(initializeAppCheck).mockReturnValue({} as any);
  vi.mocked(getAuth).mockReturnValue(auth);
  vi.mocked(signInAnonymously).mockImplementation(async () => {
    const user = { getIdToken: () => Promise.resolve('ID-TOKEN') };
    auth.currentUser = user;
    return { user } as any;
  });
  vi.mocked(getToken).mockResolvedValue({ token: 'APP-CHECK' } as any);
};

describe('RestCampaignApi', () => {
  beforeEach(() => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}));
    (globalThis as any).fetch = fetchMock;
    fetchMock.mockClear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: API_URL, useValue: BASE }, RestCampaignApi],
    });
  });
  afterEach(() => {
    (globalThis as any).fetch = originalFetch;
    environment.firebase.apiKey = apiKeyBackup;
    environment.appCheckSiteKey = siteKeyBackup;
  });

  const api = () => TestBed.inject(RestCampaignApi);

  it('getBySlug GETs /public/campaigns/:slug (not /campaigns/:slug)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () =>
      bodyOf({ id: 'c1', slug: 'aviento', status: 'live', config: {}, openedDays: [1] }),
    );
    (globalThis as any).fetch = fetchMock;

    const campaign = await api().getBySlug('aviento');
    expect(campaign.slug).toBe('aviento');
    expect(campaign.openedDays).toEqual([1]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/public/campaigns/aviento`);
    expect(fetchMock.mock.calls[0][0]).not.toBe(`${BASE}/campaigns/aviento`);
  });

  it('getBySlug 404 → CampaignNotFoundError(slug)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}, 404));
    (globalThis as any).fetch = fetchMock;
    await expect(api().getBySlug('nope')).rejects.toBeInstanceOf(CampaignNotFoundError);
    await expect(api().getBySlug('nope')).rejects.toThrow('Campaign not found: nope');
  });

  it('omits auth headers when helpers return null', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({ id: 'c1', slug: 'aviento', config: {} }));
    (globalThis as any).fetch = fetchMock;

    await api().getBySlug('aviento');
    const headers = lastInit().headers;
    expect(headers['authorization']).toBeUndefined();
    expect(headers['x-firebase-appcheck']).toBeUndefined();
  });

  it('attaches auth headers when helpers return values', async () => {
    authPresent();
    fetchMock = vi.fn(async () => bodyOf({ id: 'c1', slug: 'aviento', config: {} }));
    (globalThis as any).fetch = fetchMock;

    await api().getBySlug('aviento');
    const headers = lastInit().headers;
    expect(headers['authorization']).toBe('Bearer ID-TOKEN');
    expect(headers['x-firebase-appcheck']).toBe('APP-CHECK');
  });

  it('openDay POSTs /campaigns/:id/days/:n/open, returns openedDays, ignores coupon', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({ openedDays: [1, 2], coupon: { code: 'CP-01' } }));
    (globalThis as any).fetch = fetchMock;

    const opened = await api().openDay('c1', 3);
    expect(opened).toEqual([1, 2]);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/campaigns/c1/days/3/open`);
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('openDay attaches auth headers and Content-Type', async () => {
    authPresent();
    fetchMock = vi.fn(async () => bodyOf({ openedDays: [] }));
    (globalThis as any).fetch = fetchMock;

    await api().openDay('c1', 1);
    const headers = lastInit().headers;
    expect(headers['authorization']).toBe('Bearer ID-TOKEN');
    expect(headers['content-type']).toBe('application/json');
  });
});
