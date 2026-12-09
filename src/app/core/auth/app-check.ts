import { environment } from '../../../environments/environment';
import { getApps, initializeApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  getToken,
  type AppCheck,
} from 'firebase/app-check';

/**
 * Firebase App Check for REST drivers.
 *
 * Only activates when BOTH `firebase.apiKey` and `appCheckSiteKey` are set;
 * otherwise it stays off and `getAppCheckToken()` returns `null`. Never throws.
 */
let instance: AppCheck | null = null;

export function initAppCheck(): void {
  if (!environment.firebase.apiKey || !environment.appCheckSiteKey) return;
  if (instance) return;
  try {
    const app = getApps()[0] ?? initializeApp(environment.firebase);
    instance = initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(environment.appCheckSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch {
    instance = null;
  }
}

export async function getAppCheckToken(): Promise<string | null> {
  if (!environment.firebase.apiKey || !environment.appCheckSiteKey) return null;
  initAppCheck();
  if (!instance) return null;
  try {
    return (await getToken(instance)).token;
  } catch {
    return null;
  }
}
