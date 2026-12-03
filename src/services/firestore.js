/**
 * The Firestore handle.
 *
 * Imported only by the community data layer, which is a lazy route — so the
 * Firestore SDK never lands in the initial bundle.
 */
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore'
import { app, emulatorHosts, isFirebaseConfigured, useEmulators } from './firebase.js'

function makeDb() {
  if (!isFirebaseConfigured || !app) return null
  const instance = getFirestore(app)
  if (useEmulators) {
    const [host, port] = emulatorHosts.firestore.split(':')
    connectFirestoreEmulator(instance, host, Number(port))
  }
  return instance
}

export const db = makeDb()
