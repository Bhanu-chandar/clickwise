import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getRedirectResult,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut as fbSignOut,
  updateProfile,
} from 'firebase/auth'
import { auth, isFirebaseConfigured } from '../services/firebase.js'

import { isValidEmail } from './credentials.js'
import {
  currentLocalUser,
  localRegister,
  localResetPassword,
  localSignIn,
  localSignOut,
  onLocalAuthStateChanged,
} from '../services/localAuth.js'

const AuthContext = createContext(null)

/**
 * With no Firebase project configured the app runs in LOCAL MODE: accounts and
 * sessions live in this browser. Everything below branches once, here, so the
 * rest of the app never has to care which backend is behind it.
 */
export const isLocalMode = !isFirebaseConfigured

// Imported above for use inside this module, and re-exported so callers can
// reach them from one place. A bare `export … from` would NOT put the names in
// this module's scope — which is exactly how `resetPassword` once threw.
export { PASSWORD_MIN, isValidEmail, passwordProblem } from './credentials.js'

/** Maps Firebase error codes onto i18n keys the auth pages can render. */
function authErrorKey(error) {
  switch (error?.code) {
    case 'auth/invalid-email':
      return 'invalidEmail'
    case 'auth/email-already-in-use':
      return 'emailInUse'
    case 'auth/weak-password':
      return 'passwordShort'
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      // Firebase collapses these by design; echoing that avoids telling an
      // attacker which addresses are registered.
      return 'badCredentials'
    case 'auth/user-disabled':
      return 'disabled'
    case 'auth/too-many-requests':
      return 'tooMany'
    case 'auth/network-request-failed':
      return 'network'
    case 'auth/popup-closed-by-user':
      return 'popupClosed'
    case 'auth/popup-blocked':
      return 'popupBlocked'
    case 'auth/operation-not-supported-in-this-environment':
      return 'popupBlocked'
    case 'auth/account-exists-with-different-credential':
      return 'differentProvider'
    case 'auth/operation-not-allowed':
      return 'notEnabled'
    case 'auth/unauthorized-domain':
      return 'unauthorizedDomain'
    default:
      return 'generic'
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [initialising, setInitialising] = useState(true)

  // Completes a Google sign-in that went through the redirect fallback. Safe to
  // call unconditionally: it resolves with null when no redirect is pending.
  useEffect(() => {
    if (isLocalMode || !auth) return
    getRedirectResult(auth).catch(() => {
      /* onAuthStateChanged remains the source of truth for the session */
    })
  }, [])

  /** Local-mode session watcher; mirrors the Firebase listener below. */
  useEffect(() => {
    if (!isLocalMode) return
    return onLocalAuthStateChanged(async (next) => {
      setUser(next)
      if (next) {
        const { ensureUserProfile } = await import('../services/community.js')
        setProfile(await ensureUserProfile(next))
      } else {
        setProfile(null)
      }
      setInitialising(false)
    })
  }, [])

  useEffect(() => {
    if (isLocalMode || !auth) {
      if (!isLocalMode) setInitialising(false)
      return
    }
    return onAuthStateChanged(auth, async (next) => {
      setUser(next)
      if (next) {
        try {
          // Loaded on demand so Firestore stays out of the initial bundle.
          const { ensureUserProfile } = await import('../services/community.js')
          setProfile(await ensureUserProfile(next))
        } catch {
          // A profile write can fail if rules are not deployed yet; the session
          // is still valid, so do not sign the user out over it.
          setProfile(null)
        }
      } else {
        setProfile(null)
      }
      setInitialising(false)
    })
  }, [])

  const notConfigured = () => ({ ok: false, key: 'notConfigured' })

  /** Register with an email address and a password. */
  const register = useCallback(async ({ email, password, displayName }) => {
    if (isLocalMode) return localRegister({ email, password, displayName })
    if (!auth) return notConfigured()
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password)
      if (displayName?.trim()) {
        await updateProfile(credential.user, { displayName: displayName.trim().slice(0, 40) })
      }
      // Best effort: a failed verification mail must not fail the sign-up.
      try {
        await sendEmailVerification(credential.user)
      } catch {
        /* the user can request another from their profile */
      }
      return { ok: true }
    } catch (error) {
      return { ok: false, key: authErrorKey(error) }
    }
  }, [])

  const signIn = useCallback(async ({ email, password }) => {
    if (isLocalMode) return localSignIn({ email, password })
    if (!auth) return notConfigured()
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
      return { ok: true }
    } catch (error) {
      return { ok: false, key: authErrorKey(error) }
    }
  }, [])

  /**
   * Google sign-in, popup first with a redirect fallback.
   *
   * A popup is the nicer flow, but it is blocked outright in embedded browsers,
   * some mobile browsers and by popup blockers. Rather than dead-ending there,
   * fall back to a full-page redirect, which always works. `signInWithRedirect`
   * navigates away, so nothing after it runs on this page load — the result is
   * picked up by the `getRedirectResult` effect when the user comes back.
   */
  const signInWithGoogle = useCallback(async () => {
    // Google sign-in needs a real OAuth client, which local mode cannot have.
    if (isLocalMode) return { ok: false, key: 'localNoGoogle' }
    if (!auth) return notConfigured()
    const provider = new GoogleAuthProvider()
    // Always show the chooser: people often hold more than one account.
    provider.setCustomParameters({ prompt: 'select_account' })

    try {
      await signInWithPopup(auth, provider)
      return { ok: true }
    } catch (error) {
      const cannotPopup =
        error?.code === 'auth/popup-blocked' ||
        error?.code === 'auth/operation-not-supported-in-this-environment'
      if (!cannotPopup) return { ok: false, key: authErrorKey(error) }

      try {
        await signInWithRedirect(auth, provider)
        return { ok: true, redirecting: true }
      } catch (redirectError) {
        return { ok: false, key: authErrorKey(redirectError) }
      }
    }
  }, [])

  const resetPassword = useCallback(async (email) => {
    if (isLocalMode) return localResetPassword()
    if (!auth) return notConfigured()
    if (!isValidEmail(email)) return { ok: false, key: 'invalidEmail' }
    try {
      await sendPasswordResetEmail(auth, email.trim())
      return { ok: true }
    } catch (error) {
      // Never reveal whether an address is registered.
      if (error?.code === 'auth/user-not-found') return { ok: true }
      return { ok: false, key: authErrorKey(error) }
    }
  }, [])

  const resendVerification = useCallback(async () => {
    if (isLocalMode) return { ok: false, key: 'localNoEmail' }
    if (!auth?.currentUser) return { ok: false, key: 'generic' }
    try {
      await sendEmailVerification(auth.currentUser)
      return { ok: true }
    } catch (error) {
      return { ok: false, key: authErrorKey(error) }
    }
  }, [])

  const signOut = useCallback(async () => {
    if (isLocalMode) {
      localSignOut()
      return
    }
    if (auth) await fbSignOut(auth)
    setProfile(null)
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!user) return
    const { getUserProfile } = await import('../services/community.js')
    setProfile(await getUserProfile(user.uid))
  }, [user])

  const value = useMemo(
    () => ({
      user,
      profile,
      initialising,
      isAuthenticated: Boolean(user),
      emailVerified: Boolean(user?.emailVerified),
      /** Google accounts arrive verified; nothing to confirm. */
      usesGoogle: Boolean(user?.providerData?.some((p) => p.providerId === 'google.com')),
      isLocalMode,
      configuredBackend: isLocalMode ? 'local' : 'firebase',
      register,
      signIn,
      signInWithGoogle,
      resetPassword,
      resendVerification,
      signOut,
      refreshProfile,
      configured: true,
    }),
    [
      user, profile, initialising,
      register, signIn, signInWithGoogle, resetPassword, resendVerification, signOut, refreshProfile,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
