/**
 * Firebase bootstrap.
 *
 * ClickWise refuses to fake a backend. If the environment is not configured,
 * `firebaseStatus()` reports exactly which variables are missing and every
 * feature that depends on Firebase shows that instead of pretending to work.
 *
 * Only `firebase/app` and `firebase/auth` are imported here. Firestore and
 * Storage live in firestore.js so they stay out of the initial bundle for the
 * many visitors who only use the analyzer.
 */
import { initializeApp, getApps } from 'firebase/app'
import { connectAuthEmulator, getAuth } from 'firebase/auth'

const REQUIRED = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_APP_ID',
]

const env = import.meta.env ?? {}

/**
 * Local development against the Firebase Emulator Suite. No cloud project and
 * no real SMS: the Auth emulator accepts any Indian number and prints the
 * verification code to its own log instead of sending it. Never enable this
 * against a deployed build.
 */
export const useEmulators = env.VITE_USE_FIREBASE_EMULATORS === 'true'

export const missingFirebaseVars = useEmulators ? [] : REQUIRED.filter((key) => !env[key])
export const isFirebaseConfigured = missingFirebaseVars.length === 0

export const emulatorHosts = {
  auth: env.VITE_EMULATOR_AUTH ?? 'http://127.0.0.1:9099',
  firestore: env.VITE_EMULATOR_FIRESTORE ?? '127.0.0.1:8080',
}

const config = useEmulators
  ? {
      apiKey: 'emulator-key',
      authDomain: 'localhost',
      projectId: env.VITE_FIREBASE_PROJECT_ID ?? 'clickwise-test',
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET ?? 'clickwise-test.appspot.com',
      appId: 'emulator-app',
    }
  : {
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    }

let appInstance = null
let authInstance = null
let initError = null

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length ? getApps()[0] : initializeApp(config)
    authInstance = getAuth(appInstance)
    if (useEmulators) {
      connectAuthEmulator(authInstance, emulatorHosts.auth, { disableWarnings: true })
    }
  } catch (error) {
    initError = error?.message ?? 'Firebase failed to initialise'
  }
}

export const app = appInstance
export const auth = authInstance
export const firebaseConfig = config
export const hasStorageBucket = Boolean(config.storageBucket)

export function firebaseStatus() {
  if (!isFirebaseConfigured) {
    return { ready: false, reason: 'missing-config', missing: missingFirebaseVars }
  }
  if (initError) return { ready: false, reason: 'init-failed', detail: initError }
  return { ready: true, projectId: config.projectId, storage: hasStorageBucket, emulated: useEmulators }
}
