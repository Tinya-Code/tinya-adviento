import type { FirebaseAuthAdapter } from '@tinya-code/gas-admin-ui';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
} from 'firebase/auth';
import { environment } from '../../../environments/environment';

/**
 * Firebase Auth bridge for `gas-admin-ui` (REST driver).
 *
 * Registered in `app.config.ts` only when `environment.firebase.apiKey` is set,
 * so the app boots without Firebase credentials during Fase 0.
 */
export class AppFirebaseAuthAdapter implements FirebaseAuthAdapter {
  private app: FirebaseApp = getApps()[0] ?? initializeApp(environment.firebase);
  private auth: Auth = getAuth(this.app);

  async signInWithGoogle(): Promise<string> {
    const cred = await signInWithPopup(this.auth, new GoogleAuthProvider());
    return cred.user.getIdToken();
  }

  async signInWithEmailAndPassword(email: string, password: string): Promise<string> {
    const cred = await signInWithEmailAndPassword(this.auth, email, password);
    return cred.user.getIdToken();
  }

  async signOut(): Promise<void> {
    await signOut(this.auth);
  }

  /** Fresh ID token for `Authorization: Bearer` (Firebase tokens expire after 1h). */
  async getIdToken(): Promise<string> {
    const user = this.auth.currentUser;
    if (!user) throw new Error('No Firebase user signed in');
    return user.getIdToken(true);
  }
}
