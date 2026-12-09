import { environment } from '../../../environments/environment';
import { getApps, initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, type User } from 'firebase/auth';

/**
 * Firebase ID token for REST drivers.
 *
 * Returns `null` when Firebase is not configured (no `apiKey`), so the app
 * boots without Firebase during development. Otherwise ensures an anonymous
 * user (one shared in-flight promise for concurrent callers) and returns a
 * fresh ID token. Never throws.
 */
export interface IdTokenDeps {
  getApps: typeof getApps;
  initializeApp: typeof initializeApp;
  getAuth: typeof getAuth;
  signInAnonymously: typeof signInAnonymously;
}

const DEFAULT_DEPS: IdTokenDeps = {
  getApps,
  initializeApp,
  getAuth,
  signInAnonymously,
};

let inFlight: Promise<User | null> | null = null;

export async function getIdTokenOrNull(deps: IdTokenDeps = DEFAULT_DEPS): Promise<string | null> {
  if (!environment.firebase.apiKey) return null;

  try {
    const app = deps.getApps()[0] ?? deps.initializeApp(environment.firebase);
    const auth = deps.getAuth(app);

    let user = auth.currentUser;
    if (!user) {
      if (!inFlight) {
        inFlight = deps
          .signInAnonymously(auth)
          .then(
            (cred) => cred.user,
            () => null,
          )
          .finally(() => {
            inFlight = null;
          });
      }
      user = await inFlight;
      if (!user) return null;
    }

    return await user.getIdToken(true);
  } catch {
    return null;
  }
}
