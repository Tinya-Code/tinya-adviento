import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../environments/environment';

vi.mock('firebase/app', () => ({
  getApps: vi.fn(),
  initializeApp: vi.fn(),
}));
vi.mock('firebase/app-check', () => ({
  initializeAppCheck: vi.fn(),
  ReCaptchaV3Provider: vi.fn(),
  getToken: vi.fn(),
}));

import { initAppCheck, getAppCheckToken } from './app-check';
import { getApps, initializeApp } from 'firebase/app';
import { initializeAppCheck, ReCaptchaV3Provider, getToken } from 'firebase/app-check';

const apiKeyBackup = environment.firebase.apiKey;
const siteKeyBackup = environment.appCheckSiteKey;

describe('app-check', () => {
  beforeEach(() => {
    environment.firebase.apiKey = 'key';
    environment.appCheckSiteKey = 'site';
    vi.clearAllMocks();
    vi.mocked(getApps).mockReturnValue([]);
    vi.mocked(initializeApp).mockReturnValue({} as any);
  });
  afterEach(() => {
    environment.firebase.apiKey = apiKeyBackup;
    environment.appCheckSiteKey = siteKeyBackup;
  });

  it('is a no-op without apiKey (no init, token is null)', async () => {
    environment.firebase.apiKey = '';
    initAppCheck();
    expect(initializeAppCheck).not.toHaveBeenCalled();
    expect(await getAppCheckToken()).toBeNull();
  });

  it('is a no-op without siteKey', async () => {
    environment.appCheckSiteKey = '';
    initAppCheck();
    expect(initializeAppCheck).not.toHaveBeenCalled();
    expect(await getAppCheckToken()).toBeNull();
  });

  it('init is idempotent: initializeAppCheck runs once even on repeated calls', () => {
    vi.mocked(initializeAppCheck).mockReturnValue({} as any);
    initAppCheck();
    initAppCheck();
    initAppCheck();
    expect(initializeAppCheck).toHaveBeenCalledTimes(1);
  });

  it('returns the app check token when configured', async () => {
    const instance = {} as any;
    vi.mocked(initializeAppCheck).mockReturnValue(instance);
    vi.mocked(getToken).mockResolvedValue({ token: 'APP-CHECK-TOKEN' } as any);
    expect(await getAppCheckToken()).toBe('APP-CHECK-TOKEN');
    expect(getToken).toHaveBeenCalledWith(instance);
  });

  it('getAppCheckToken returns null when getToken fails', async () => {
    const instance = {} as any;
    vi.mocked(initializeAppCheck).mockReturnValue(instance);
    vi.mocked(getToken).mockRejectedValue(new Error('boom'));
    expect(await getAppCheckToken()).toBeNull();
  });
});
