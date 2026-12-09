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
let inFlight: Promise<User | null> | null = null;

export async function getIdTokenOrNull(): Promise<string | null> {
  if (!environment.firebase.apiKey) return null;

  try {
    const app = getApps()[0] ?? initializeApp(environment.firebase);
    const auth = getAuth(app);

    let user = auth.currentUser;
    if (!user) {
      if (!inFlight) {
        inFlight = signInAnonymously(auth)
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
