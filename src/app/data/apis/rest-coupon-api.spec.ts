import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { API_URL } from '@tinya-code/gas-admin-ui';
import {
  AlreadyRedeemedError,
  CouponExpiredError,
  CouponNotFoundError,
  ForbiddenError,
  InvalidCouponError,
  type Coupon,
} from '../../domain/contracts';
import { RestCouponApi } from './rest-coupon-api';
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

describe('RestCouponApi', () => {
  beforeEach(() => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}));
    (globalThis as any).fetch = fetchMock;
    fetchMock.mockClear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: API_URL, useValue: BASE }, RestCouponApi],
    });
  });
  afterEach(() => {
    (globalThis as any).fetch = originalFetch;
    environment.firebase.apiKey = apiKeyBackup;
    environment.appCheckSiteKey = siteKeyBackup;
  });

  const api = () => TestBed.inject(RestCouponApi);

  it('issue POSTs to /campaigns/:id/days/:n/open and returns body.coupon', async () => {
    const coupon = { code: 'CP-01', campaignId: 'c1', day: 1 } as Coupon;
    fetchMock = vi.fn(async () => bodyOf({ openedDays: [1], coupon }));
    (globalThis as any).fetch = fetchMock;

    const result = await api().issue('c1', 1);
    expect(result).toStrictEqual(coupon);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/campaigns/c1/days/1/open`);
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('getByCode GETs /coupons/:code and returns the coupon', async () => {
    const coupon = { code: 'CP-01' } as Coupon;
    fetchMock = vi.fn(async () => bodyOf(coupon));
    (globalThis as any).fetch = fetchMock;

    expect(await api().getByCode('CP-01')).toStrictEqual(coupon);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/coupons/CP-01`);
  });

  it('listMine GETs /public/campaigns/:id/coupons and returns Coupon[]', async () => {
    const list = [{ code: 'CP-01' }] as Coupon[];
    fetchMock = vi.fn(async () => bodyOf(list));
    (globalThis as any).fetch = fetchMock;

    expect(await api().listMine('c1')).toStrictEqual(list);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/public/campaigns/c1/coupons`);
  });

  it('redeem POSTs to /coupons/:code/redeem and returns the coupon', async () => {
    const coupon = { code: 'CP-01', status: 'redeemed' } as Coupon;
    fetchMock = vi.fn(async () => bodyOf(coupon));
    (globalThis as any).fetch = fetchMock;

    expect(await api().redeem('CP-01')).toStrictEqual(coupon);
    expect(fetchMock.mock.calls[0][0]).toBe(`${BASE}/coupons/CP-01/redeem`);
    expect(fetchMock.mock.calls[0][1].method).toBe('POST');
  });

  it('omits auth headers when helpers return null', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}));
    (globalThis as any).fetch = fetchMock;

    await api().getByCode('CP-01');
    const headers = lastInit().headers;
    expect(headers['authorization']).toBeUndefined();
    expect(headers['x-firebase-appcheck']).toBeUndefined();
  });

  it('attaches Authorization and X-Firebase-AppCheck headers when helpers return values', async () => {
    authPresent();
    fetchMock = vi.fn(async () => bodyOf({}));
    (globalThis as any).fetch = fetchMock;

    await api().getByCode('CP-01');
    const headers = lastInit().headers;
    expect(headers['authorization']).toBe('Bearer ID-TOKEN');
    expect(headers['x-firebase-appcheck']).toBe('APP-CHECK');
    expect(headers['content-type']).toBeUndefined();
  });

  it('POSTs send Content-Type: application/json', async () => {
    authPresent();
    fetchMock = vi.fn(async () => bodyOf({ openedDays: [1], coupon: { code: 'X' } }));
    (globalThis as any).fetch = fetchMock;

    await api().issue('c1', 1);
    expect(lastInit().headers['content-type']).toBe('application/json');
  });

  it('404 → CouponNotFoundError(code)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}, 404));
    (globalThis as any).fetch = fetchMock;
    await expect(api().getByCode('NOPE')).rejects.toBeInstanceOf(CouponNotFoundError);
    await expect(api().getByCode('NOPE')).rejects.toThrow('Coupon not found: NOPE');
  });

  it('409 → AlreadyRedeemedError(code, redeemedAt)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({ redeemedAt: '2026-12-01T10:00' }, 409));
    (globalThis as any).fetch = fetchMock;
    await expect(api().redeem('CP-01')).rejects.toBeInstanceOf(AlreadyRedeemedError);
    await expect(api().redeem('CP-01')).rejects.toThrow(
      'Coupon already redeemed: CP-01 at 2026-12-01T10:00',
    );
  });

  it('410 → CouponExpiredError(code, validUntil)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({ validUntil: '2026-12-25' }, 410));
    (globalThis as any).fetch = fetchMock;
    await expect(api().redeem('CP-01')).rejects.toBeInstanceOf(CouponExpiredError);
  });

  it('400 → InvalidCouponError(code)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}, 400));
    (globalThis as any).fetch = fetchMock;
    await expect(api().redeem('CP-01')).rejects.toBeInstanceOf(InvalidCouponError);
  });

  it('401/403 → ForbiddenError(status)', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}, 401));
    (globalThis as any).fetch = fetchMock;
    await expect(api().getByCode('CP-01')).rejects.toBeInstanceOf(ForbiddenError);
    fetchMock = vi.fn(async () => bodyOf({}, 403));
    (globalThis as any).fetch = fetchMock;
    await expect(api().getByCode('CP-01')).rejects.toBeInstanceOf(ForbiddenError);
  });

  it('other non-ok → generic Error', async () => {
    authAbsent();
    fetchMock = vi.fn(async () => bodyOf({}, 500));
    (globalThis as any).fetch = fetchMock;
    await expect(api().getByCode('CP-01')).rejects.toThrow('Coupon request failed: 500');
  });
});
