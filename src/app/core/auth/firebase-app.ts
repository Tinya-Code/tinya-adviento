import { environment } from '../../../environments/environment';
import { getApps, initializeApp, type FirebaseApp } from 'firebase/app';

/**
 * Single entry point for the shared Firebase app instance.
 *
 * Every Firebase consumer (App Check, ID token, auth adapter) used to repeat
 * `getApps()[0] ?? initializeApp(environment.firebase)` inline; this keeps the
 * idempotent init in exactly one place.
 */
export function ensureFirebaseApp(): FirebaseApp {
  return getApps()[0] ?? initializeApp(environment.firebase);
}
