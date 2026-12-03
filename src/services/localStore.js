/**
 * Browser-backed storage for ClickWise's local mode.
 *
 * When no Firebase project is configured, the community runs against this
 * instead. It is a real implementation — accounts, posts, comments, likes and
 * saves all persist across reloads — but everything lives in this browser's
 * localStorage, so nothing is shared with other people or other devices. The
 * UI says exactly that; local mode is never presented as a live backend.
 */

const PREFIX = 'clickwise.local'
export const KEYS = {
  users: `${PREFIX}.users`,
  session: `${PREFIX}.session`,
  posts: `${PREFIX}.posts`,
  comments: `${PREFIX}.comments`,
  likes: `${PREFIX}.likes`,
  saves: `${PREFIX}.saves`,
  reports: `${PREFIX}.reports`,
  seeded: `${PREFIX}.seeded`,
}

const memory = new Map()

/** localStorage can throw (private mode, blocked site data); fall back to memory. */
function raw(key) {
  try {
    const value = window.localStorage.getItem(key)
    return value == null ? null : value
  } catch {
    return memory.get(key) ?? null
  }
}

function write(key, value) {
  try {
    window.localStorage.setItem(key, value)
  } catch {
    memory.set(key, value)
  }
}

export function read(key, fallback) {
  const value = raw(key)
  if (value == null) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

export function save(key, value) {
  write(key, JSON.stringify(value))
}

export function remove(key) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    memory.delete(key)
  }
}

/** Collision-resistant enough for a single browser. */
export function newId(prefix = 'id') {
  const random =
    globalThis.crypto?.randomUUID?.().replace(/-/g, '').slice(0, 12) ??
    Math.random().toString(36).slice(2, 14)
  return `${prefix}_${Date.now().toString(36)}${random}`
}

/**
 * Password hashing for local accounts.
 *
 * This is NOT a substitute for a real auth backend — a determined person with
 * access to this browser can read the store. It exists so a password is never
 * sat in localStorage as plain text. Real deployments use Firebase Auth.
 */
export async function hashPassword(password, salt) {
  const encoder = new TextEncoder()
  const data = encoder.encode(`${salt}:${password}`)
  if (globalThis.crypto?.subtle) {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', data)
    return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
  }
  // Last resort for a browser without SubtleCrypto (http on a non-localhost host).
  let hash = 0
  for (const byte of data) hash = (hash * 31 + byte) >>> 0
  return `weak-${hash.toString(16)}`
}

export function newSalt() {
  const bytes = new Uint8Array(16)
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes)
  else for (let i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256)
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** Clears every local-mode key. Used by the "reset local data" control. */
export function clearLocalData() {
  for (const key of Object.values(KEYS)) remove(key)
}
