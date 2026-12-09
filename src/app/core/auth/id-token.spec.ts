import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../environments/environment';

vi.mock('firebase/app', () => ({
  getApps: vi.fn(),
  initializeApp: vi.fn(),
}));
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(),
  signInAnonymously: vi.fn(),
}));

import { getIdTokenOrNull } from './id-token';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously } from 'firebase/auth';

const apiKeyBackup = environment.firebase.apiKey;

describe('getIdTokenOrNull', () => {
  beforeEach(() => {
    environment.firebase.apiKey = 'test-key';
    vi.clearAllMocks();
    vi.mocked(getApps).mockReturnValue([]);
    vi.mocked(initializeApp).mockReturnValue({} as any);
    const auth: any = { currentUser: null };
    vi.mocked(getAuth).mockReturnValue(auth);
    vi.mocked(signInAnonymously).mockImplementation(async () => {
      const user = { getIdToken: () => Promise.resolve('ID-TOKEN') };
      auth.currentUser = user;
      return { user } as any;
    });
  });
  afterEach(() => {
    environment.firebase.apiKey = apiKeyBackup;
  });

  it('returns null without apiKey and makes no Firebase calls', async () => {
    environment.firebase.apiKey = '';
    expect(await getIdTokenOrNull()).toBeNull();
    expect(getApps).not.toHaveBeenCalled();
    expect(getAuth).not.toHaveBeenCalled();
  });

  it('configures Firebase, signs in anonymously, and returns a fresh token when no user', async () => {
    expect(await getIdTokenOrNull()).toBe('ID-TOKEN');
    expect(initializeApp).toHaveBeenCalled();
    expect(signInAnonymously).toHaveBeenCalled();
  });

  it('returns null when getIdToken fails (never throws)', async () => {
    const user: any = { getIdToken: () => Promise.reject(new Error('boom')) };
    vi.mocked(getAuth).mockReturnValue({ currentUser: user } as any);

    expect(await getIdTokenOrNull()).toBeNull();
  });
});
