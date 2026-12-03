/**
 * Public handles.
 *
 * A community post must never carry the author's phone number, so every account
 * gets a generated, readable handle instead. The word lists are deliberately
 * neutral — nothing here can be traced back to a person.
 */
const ADJECTIVES = [
  'alert', 'calm', 'careful', 'clever', 'curious', 'eagle', 'keen', 'kind', 'quiet', 'quick',
  'sharp', 'steady', 'swift', 'bright', 'brave', 'patient', 'wise', 'watchful', 'noble', 'sure',
]

const NOUNS = [
  'tiger', 'heron', 'falcon', 'otter', 'ibis', 'panther', 'lotus', 'cedar', 'comet', 'harbour',
  'lantern', 'compass', 'beacon', 'anchor', 'meadow', 'river', 'summit', 'orbit', 'ember', 'delta',
]

const pick = (list) => list[Math.floor(Math.random() * list.length)]

export const HANDLE_MAX = 20
export const HANDLE_RE = /^[a-z0-9_]{3,20}$/

/**
 * Longest adjective + longest noun + a 4-digit suffix can exceed HANDLE_MAX,
 * which the security rules reject — so retry until it fits, and trim as a
 * last resort. The trimmed form still matches HANDLE_RE.
 */
export function generateHandle() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = `${pick(ADJECTIVES)}_${pick(NOUNS)}_${Math.floor(Math.random() * 9000) + 1000}`
    if (candidate.length <= HANDLE_MAX) return candidate
  }
  return `${pick(NOUNS)}_${Math.floor(Math.random() * 9000) + 1000}`.slice(0, HANDLE_MAX)
}

export function normaliseHandle(raw) {
  return String(raw ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20)
}

/** Two letters for the avatar, derived from the handle only. */
export function initialsFor(handle) {
  const parts = String(handle ?? '').split('_').filter(Boolean)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return String(handle ?? '?').slice(0, 2).toUpperCase()
}

/** Stable colour per handle so an avatar looks the same everywhere. */
export function avatarHue(handle) {
  let hash = 0
  for (let i = 0; i < String(handle ?? '').length; i += 1) {
    hash = (hash * 31 + handle.charCodeAt(i)) % 360
  }
  return hash
}
