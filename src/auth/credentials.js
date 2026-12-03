/**
 * Pure credential checks, kept out of the React context so they can be unit
 * tested directly and reused by any form.
 */

/** Firebase enforces 6; we ask for 8, which is a meaningful difference. */
export const PASSWORD_MIN = 8

// Deliberately permissive: the authority on an address is the mail that reaches
// it, not a regex. This only catches obvious typos before a round trip.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const isValidEmail = (value) => EMAIL_RE.test(String(value ?? '').trim())

export function passwordProblem(value) {
  const password = String(value ?? '')
  if (!password) return 'required'
  if (password.length < PASSWORD_MIN) return 'passwordShort'
  // A password that is only digits or only letters falls to a dictionary pass.
  if (/^\d+$/.test(password) || /^[a-zA-Z]+$/.test(password)) return 'passwordWeak'
  return null
}
