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
    sessionStorage.clear();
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

  it('getBySlug sends app-check and no Authorization without a session, and never calls Google auth', async () => {
    authPresent();
    fetchMock = vi.fn(async () => bodyOf({ id: 'c1', slug: 'aviento', config: {} }));
    (globalThis as any).fetch = fetchMock;

    await api().getBySlug('aviento');
    const headers = lastInit().headers;
    // Ruta pública: sin sesión no se manda token, así que el front no debe
    // disparar signInAnonymously (signUp 400 en consola del usuario).
    expect(headers['authorization']).toBeUndefined();
    expect(headers['x-firebase-appcheck']).toBe('APP-CHECK');
    expect(signInAnonymously).not.toHaveBeenCalled();
  });

  it('getBySlug sends the API session token when present (S11b openedDays)', async () => {
    authPresent();
    sessionStorage.setItem('session_token', 'SESSION-1');
    fetchMock = vi.fn(async () => bodyOf({ id: 'c1', slug: 'aviento', config: {} }));
    (globalThis as any).fetch = fetchMock;

    await api().getBySlug('aviento');
    const headers = lastInit().headers;
    // With a session the API resolves the caller and returns THAT client's
    // openedDays (OptionalSessionGuard); invalid/absent token stays 200.
    expect(headers['authorization']).toBe('Bearer SESSION-1');
    expect(headers['x-firebase-appcheck']).toBe('APP-CHECK');
    expect(signInAnonymously).not.toHaveBeenCalled();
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

  it('openDay sends the API session token (sessionStorage) + app-check + Content-Type', async () => {
    authPresent();
    sessionStorage.setItem('session_token', 'SESSION-1');
    fetchMock = vi.fn(async () => bodyOf({ openedDays: [] }));
    (globalThis as any).fetch = fetchMock;

    await api().openDay('c1', 1);
    const headers = lastInit().headers;
    expect(headers['authorization']).toBe('Bearer SESSION-1');
    expect(headers['content-type']).toBe('application/json');
    expect(headers['x-firebase-appcheck']).toBe('APP-CHECK');
    // La identidad del cliente la da la sesión de la API (loginByPhone),
    // nunca Google: sin signUp anónimo en consola.
    expect(signInAnonymously).not.toHaveBeenCalled();
  });

  it('openDay without a session omits Authorization and never calls Google auth', async () => {
    authPresent();
    sessionStorage.clear();
    fetchMock = vi.fn(async () => bodyOf({ openedDays: [] }));
    (globalThis as any).fetch = fetchMock;

    await api().openDay('c1', 1);
    const headers = lastInit().headers;
    expect(headers['authorization']).toBeUndefined();
    expect(headers['content-type']).toBe('application/json');
    expect(signInAnonymously).not.toHaveBeenCalled();
  });

  it('listLive fetches GET /public/campaigns without Authorization (S3)', async () => {
    authPresent();
    fetchMock = vi.fn(async () => bodyOf([{ slug: 'cafe', nombre: 'Café', logo: '☕' }]));
    (globalThis as any).fetch = fetchMock;

    const list = await api().listLive();
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/public/campaigns`);
    expect(lastInit().headers['authorization']).toBeUndefined();
    expect(list).toEqual([{ slug: 'cafe', nombre: 'Café', logo: '☕' }]);
  });

  it('sends only the matching tenant token for getBySlug and openDay (S5)', async () => {
    authAbsent();
    sessionStorage.setItem(
      'client_sessions',
      JSON.stringify({ t_cafe: 'TOK-CAFE', t_mia: 'TOK-MIA' }),
    );
    sessionStorage.setItem(
      'client_slug_tenants',
      JSON.stringify({ 'cafe-sol': 't_cafe', 'mia-beauty': 't_mia' }),
    );
    fetchMock = vi.fn(async () =>
      bodyOf({ id: 'c_mia', slug: 'mia-beauty', tenantId: 't_mia', config: {} }),
    );
    (globalThis as any).fetch = fetchMock;

    await api().getBySlug('mia-beauty');
    expect(lastInit().headers['authorization']).toBe('Bearer TOK-MIA');

    fetchMock.mockClear();
    await api().openDay('c_mia', 1);
    expect(lastInit().headers['authorization']).toBe('Bearer TOK-MIA');
  });

  it('rotates the tenant token when openDay returns X-Renewed-Token', async () => {
    authAbsent();
    sessionStorage.setItem(
      'client_sessions',
      JSON.stringify({ t_cafe: 'TOK-CAFE', t_mia: 'TOK-MIA' }),
    );
    sessionStorage.setItem(
      'client_campaign_tenants',
      JSON.stringify({ c_mia: 't_mia' }),
    );
    fetchMock = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ openedDays: [1], meta: { renewedToken: 'TOK-MIA-NEW' } }),
          {
            status: 200,
            headers: {
              'content-type': 'application/json',
              'x-renewed-token': 'TOK-MIA-NEW',
            },
          },
        ),
    );
    (globalThis as any).fetch = fetchMock;

    await api().openDay('c_mia', 1);
    expect(JSON.parse(sessionStorage.getItem('client_sessions') ?? '{}')).toEqual({
      t_cafe: 'TOK-CAFE',
      t_mia: 'TOK-MIA-NEW',
    });
  });
});
