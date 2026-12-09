import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { environment } from '../../../environments/environment';
import { getIdTokenOrNull, type IdTokenDeps } from './id-token';

const apiKeyBackup = environment.firebase.apiKey;

describe('getIdTokenOrNull', () => {
  let deps: IdTokenDeps;

  beforeEach(() => {
    environment.firebase.apiKey = 'test-key';
    const auth: { currentUser: { getIdToken: () => Promise<string> } | null } = { currentUser: null };
    deps = {
      getApps: vi.fn(() => []),
      initializeApp: vi.fn(() => ({}) as never),
      getAuth: vi.fn(() => auth as never),
      signInAnonymously: vi.fn(async () => {
        const user = { getIdToken: () => Promise.resolve('ID-TOKEN') };
        auth.currentUser = user;
        return { user } as never;
      }),
    };
  });

  afterEach(() => {
    environment.firebase.apiKey = apiKeyBackup;
  });

  it('returns null without apiKey and makes no Firebase calls', async () => {
    environment.firebase.apiKey = '';
    expect(await getIdTokenOrNull(deps)).toBeNull();
    expect(deps.getApps).not.toHaveBeenCalled();
    expect(deps.getAuth).not.toHaveBeenCalled();
  });

  it('configures Firebase, signs in anonymously, and returns a fresh token when no user', async () => {
    expect(await getIdTokenOrNull(deps)).toBe('ID-TOKEN');
    expect(deps.initializeApp).toHaveBeenCalled();
    expect(deps.signInAnonymously).toHaveBeenCalled();
  });

  it('returns null when getIdToken fails (never throws)', async () => {
    const user = { getIdToken: () => Promise.reject(new Error('boom')) };
    vi.mocked(deps.getAuth).mockReturnValue({ currentUser: user } as never);

    expect(await getIdTokenOrNull(deps)).toBeNull();
  });
});
