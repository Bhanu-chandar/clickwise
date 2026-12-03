/**
 * Account handling for local mode.
 *
 * Mirrors the slice of the Firebase Auth API that ClickWise actually uses, so
 * AuthContext can treat the two interchangeably.
 */
import { KEYS, hashPassword, newId, newSalt, read, remove, save } from './localStore.js'

const listeners = new Set()

const loadUsers = () => read(KEYS.users, {})
const saveUsers = (users) => save(KEYS.users, users)

const normaliseEmail = (email) => String(email ?? '').trim().toLowerCase()

/** The shape AuthContext expects, matching Firebase's User where it matters. */
function toUser(record) {
  if (!record) return null
  return {
    uid: record.uid,
    email: record.email,
    displayName: record.displayName ?? '',
    // Local mode has no mail server, so an address cannot be proven. Saying
    // "verified" here would be a lie; the UI shows local mode instead.
    emailVerified: false,
    providerData: [{ providerId: 'password' }],
    isLocal: true,
  }
}

export function currentLocalUser() {
  const uid = read(KEYS.session, null)
  if (!uid) return null
  return toUser(loadUsers()[uid] ?? null)
}

function emit() {
  const user = currentLocalUser()
  for (const listener of listeners) listener(user)
}

/** Same contract as Firebase's onAuthStateChanged: returns an unsubscribe. */
export function onLocalAuthStateChanged(callback) {
  listeners.add(callback)
  // Deliver the current state asynchronously, as Firebase does.
  queueMicrotask(() => callback(currentLocalUser()))

  // Keep sessions in step across tabs of the same browser.
  const onStorage = (event) => {
    if (event.key === KEYS.session) callback(currentLocalUser())
  }
  window.addEventListener('storage', onStorage)

  return () => {
    listeners.delete(callback)
    window.removeEventListener('storage', onStorage)
  }
}

export async function localRegister({ email, password, displayName }) {
  const address = normaliseEmail(email)
  const users = loadUsers()
  if (Object.values(users).some((u) => u.email === address)) {
    return { ok: false, key: 'emailInUse' }
  }

  const salt = newSalt()
  const uid = newId('local')
  users[uid] = {
    uid,
    email: address,
    displayName: String(displayName ?? '').trim().slice(0, 40),
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: Date.now(),
  }
  saveUsers(users)
  save(KEYS.session, uid)
  emit()
  return { ok: true }
}

export async function localSignIn({ email, password }) {
  const address = normaliseEmail(email)
  const users = loadUsers()
  const record = Object.values(users).find((u) => u.email === address)
  // Same message whether the address is unknown or the password is wrong.
  if (!record) return { ok: false, key: 'badCredentials' }

  const attempt = await hashPassword(password, record.salt)
  if (attempt !== record.passwordHash) return { ok: false, key: 'badCredentials' }

  save(KEYS.session, record.uid)
  emit()
  return { ok: true }
}

export function localSignOut() {
  remove(KEYS.session)
  emit()
}

/**
 * There is no mail server in local mode, so a reset link cannot be sent. The
 * caller surfaces this honestly rather than pretending a mail is on its way.
 */
export function localResetPassword() {
  return { ok: false, key: 'localNoEmail' }
}

export function localHasAccounts() {
  return Object.keys(loadUsers()).length > 0
}
