import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MessageSquare,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import { PASSWORD_MIN, isValidEmail, passwordProblem } from '../auth/credentials.js'
import { Button } from '../components/ui/Button.jsx'
import { Wordmark } from '../components/ui/Logo.jsx'
import { LocalModeNote } from '../components/community/LocalModeBanner.jsx'

/**
 * The sign-in and registration pages. One component, two modes, so the shared
 * chrome and the Google button cannot drift apart between them.
 */
export function Auth({ mode = 'login', navigate, next }) {
  const { t } = useLang()
  const { register, signIn, signInWithGoogle, resetPassword, isAuthenticated, initialising, isLocalMode } =
    useAuth()

  const isRegister = mode === 'register'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(null) // 'form' | 'google' | 'reset'
  const [errorKey, setErrorKey] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [resetting, setResetting] = useState(false)
  const [resetDone, setResetDone] = useState(false)
  const emailRef = useRef(null)

  // Already signed in? There is nothing to do on this page.
  useEffect(() => {
    if (!initialising && isAuthenticated) navigate(next || 'community')
  }, [initialising, isAuthenticated, navigate, next])

  useEffect(() => {
    const id = setTimeout(() => emailRef.current?.focus(), 250)
    return () => clearTimeout(id)
  }, [mode, resetting])

  // Switching between sign in and register should not carry errors across.
  useEffect(() => {
    setErrorKey(null)
    setFieldErrors({})
    setConfirm('')
  }, [mode])

  const validate = () => {
    const errors = {}
    if (!email.trim()) errors.email = 'required'
    else if (!isValidEmail(email)) errors.email = 'invalidEmail'

    const pwProblem = passwordProblem(password)
    if (pwProblem) errors.password = isRegister ? pwProblem : 'required'

    if (isRegister && confirm !== password) errors.confirm = 'passwordMismatch'
    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const submit = async (event) => {
    event?.preventDefault()
    setErrorKey(null)
    if (!validate()) return
    setBusy('form')
    const result = isRegister
      ? await register({ email, password, displayName })
      : await signIn({ email, password })
    setBusy(null)
    if (!result.ok) setErrorKey(result.key)
    // On success the auth listener fires and the effect above navigates away.
  }

  const google = async () => {
    setErrorKey(null)
    setBusy('google')
    const result = await signInWithGoogle()
    // A redirect fallback navigates away; leaving the button busy avoids a
    // flash of the idle state on the way out.
    if (!result.redirecting) setBusy(null)
    if (!result.ok) setErrorKey(result.key)
  }

  const sendReset = async (event) => {
    event?.preventDefault()
    setErrorKey(null)
    setBusy('reset')
    const result = await resetPassword(email)
    setBusy(null)
    if (result.ok) setResetDone(true)
    else setErrorKey(result.key)
  }

  const fieldError = (key) => (fieldErrors[key] ? t.auth.errors[fieldErrors[key]] ?? t.auth.errors.required : null)

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-16">
        {/* -------------------------------------------------- value panel */}
        <div className="hidden lg:block">
          <Wordmark />
          <h1 className="mt-8 font-display text-[2.4rem] font-extrabold leading-[1.1] tracking-[-0.03em]">
            <span className="block ink-strong">{t.feed.brandTitle}</span>
            <span className="block text-gradient">{t.feed.brandSub}</span>
          </h1>
          <ul className="mt-10 space-y-5">
            {[
              { icon: MessageSquare, text: t.feed.composer.placeholder },
              { icon: Users, text: t.feed.empty.feedBody },
              { icon: ShieldCheck, text: t.auth.privacy },
            ].map((item) => (
              <li key={item.text} className="flex gap-3.5">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border hairline layer-2">
                  <item.icon size={15} className="text-mint-300" strokeWidth={1.9} />
                </span>
                <p className="max-w-sm text-[13.5px] leading-relaxed dim">{item.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-10 max-w-md text-[11.5px] leading-relaxed faint">{t.feed.disclaimer}</p>
        </div>

        {/* -------------------------------------------------------- form */}
        <div className="surface-raised relative overflow-hidden p-7 sm:p-8">
          <div
            className="pointer-events-none absolute inset-0 opacity-70"
            style={{ background: 'radial-gradient(70% 55% at 100% 0%, rgba(45,203,151,0.11), transparent 65%)' }}
            aria-hidden="true"
          />
          <div className="relative">
            {resetting ? (
              <ResetPane
                email={email}
                setEmail={setEmail}
                emailRef={emailRef}
                busy={busy === 'reset'}
                done={resetDone}
                errorKey={errorKey}
                onSubmit={sendReset}
                onBack={() => {
                  setResetting(false)
                  setResetDone(false)
                  setErrorKey(null)
                }}
              />
            ) : (
              <>
                <div className="lg:hidden">
                  <Wordmark />
                </div>
                <h1 className="mt-6 font-display text-[1.5rem] font-bold ink-strong lg:mt-0">
                  {isRegister ? t.auth.registerTitle : t.auth.loginTitle}
                </h1>
                <p className="mt-2.5 text-[13.5px] leading-relaxed dim">
                  {isRegister ? t.auth.registerSub : t.auth.loginSub}
                </p>

                {/* Google needs a real OAuth client, so it is offered only
                    when a Firebase project is connected. */}
                {isLocalMode ? (
                  <div className="mt-7" />
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={google}
                      disabled={Boolean(busy)}
                      className="mt-7 flex w-full items-center justify-center gap-3 rounded-full border border-[var(--edge-strong)] layer-3 px-5 py-3 text-[14px] font-semibold ink-strong transition hover:border-[var(--edge-strong)] hover:layer-3 disabled:opacity-50"
                    >
                      {busy === 'google' ? <Loader2 size={17} className="animate-spin" /> : <GoogleGlyph />}
                      {busy === 'google' ? t.auth.googleBusy : t.auth.google}
                    </button>

                    <div className="my-6 flex items-center gap-4" aria-hidden="true">
                      <span className="h-px flex-1 layer-3" />
                      <span className="text-[11px] uppercase tracking-[0.14em] faint">{t.auth.or}</span>
                      <span className="h-px flex-1 layer-3" />
                    </div>
                  </>
                )}

                {/* --------------------------------------------- form */}
                <form onSubmit={submit} noValidate className="space-y-4">
                  <Field label={t.auth.emailLabel} htmlFor="auth-email" error={fieldError('email')}>
                    <div className={inputShell(fieldErrors.email)}>
                      <Mail size={15} className="shrink-0 faint" strokeWidth={2.1} />
                      <input
                        id="auth-email"
                        ref={emailRef}
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value)
                          setFieldErrors((prev) => ({ ...prev, email: undefined }))
                          setErrorKey(null)
                        }}
                        placeholder={t.auth.emailPlaceholder}
                        className="w-full bg-transparent text-[14px] ink placeholder:faint focus:outline-none"
                      />
                    </div>
                  </Field>

                  <Field label={t.auth.passwordLabel} htmlFor="auth-password" error={fieldError('password')}>
                    <div className={inputShell(fieldErrors.password)}>
                      <Lock size={15} className="shrink-0 faint" strokeWidth={2.1} />
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete={isRegister ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          setFieldErrors((prev) => ({ ...prev, password: undefined }))
                          setErrorKey(null)
                        }}
                        placeholder={isRegister ? t.auth.passwordPlaceholder : ''}
                        className="w-full bg-transparent text-[14px] ink placeholder:faint focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? t.auth.hidePassword : t.auth.showPassword}
                        className="shrink-0 faint transition hover:ink"
                      >
                        {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                      </button>
                    </div>
                    {isRegister && !fieldErrors.password && (
                      <PasswordMeter password={password} />
                    )}
                  </Field>

                  {isRegister && (
                    <>
                      <Field label={t.auth.confirmLabel} htmlFor="auth-confirm" error={fieldError('confirm')}>
                        <div className={inputShell(fieldErrors.confirm)}>
                          <Lock size={15} className="shrink-0 faint" strokeWidth={2.1} />
                          <input
                            id="auth-confirm"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirm}
                            onChange={(e) => {
                              setConfirm(e.target.value)
                              setFieldErrors((prev) => ({ ...prev, confirm: undefined }))
                            }}
                            className="w-full bg-transparent text-[14px] ink focus:outline-none"
                          />
                          {confirm && confirm === password && (
                            <Check size={15} className="shrink-0 text-mint-400" strokeWidth={2.6} />
                          )}
                        </div>
                      </Field>

                      <Field label={t.auth.nameLabel} htmlFor="auth-name">
                        <div className={inputShell(false)}>
                          <input
                            id="auth-name"
                            type="text"
                            autoComplete="nickname"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            maxLength={40}
                            placeholder={t.auth.namePlaceholder}
                            className="w-full bg-transparent text-[14px] ink placeholder:faint focus:outline-none"
                          />
                        </div>
                      </Field>
                    </>
                  )}

                  {!isRegister && !isLocalMode && (
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setResetting(true)}
                        className="text-[12.5px] font-medium text-mint-400/85 transition hover:text-mint-300"
                      >
                        {t.auth.forgot}
                      </button>
                    </div>
                  )}

                  {errorKey && <ErrorLine message={t.auth.errors[errorKey] ?? t.auth.errors.generic} />}

                  <Button type="submit" variant="mint" size="lg" className="w-full" disabled={Boolean(busy)}>
                    {busy === 'form' ? <Loader2 size={16} className="animate-spin" /> : null}
                    {busy === 'form'
                      ? t.auth.working
                      : isRegister
                        ? t.auth.submitRegister
                        : t.auth.submitLogin}
                    {!busy && <ArrowRight size={15} strokeWidth={2.3} />}
                  </Button>
                </form>

                <p className="mt-6 text-center text-[13px] dim">
                  {isRegister ? t.auth.haveAccount : t.auth.noAccount}{' '}
                  <button
                    type="button"
                    onClick={() => navigate(isRegister ? 'login' : 'register', next ? { next } : undefined)}
                    className="font-semibold text-mint-300 transition hover:text-mint-400"
                  >
                    {isRegister ? t.auth.goLogin : t.auth.goRegister}
                  </button>
                </p>

                <p className="mt-6 flex items-start gap-2 border-t hairline pt-5 text-[11.5px] leading-relaxed faint">
                  <ShieldCheck size={12} className="mt-0.5 shrink-0 text-mint-400" strokeWidth={2.3} />
                  {isRegister ? t.auth.terms : t.auth.privacy}
                </p>

                {isLocalMode && <LocalModeNote />}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- pieces */

const inputShell = (invalid) =>
  `flex items-center gap-2.5 rounded-xl border bg-[var(--bg)]/60 px-3.5 py-3 transition-colors ${
    invalid ? 'border-danger-400/50' : 'hairline focus-within:border-mint-400/45'
  }`

function Field({ label, htmlFor, error, children }) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-[12px] font-semibold dim">
        {label}
      </label>
      {children}
      {error && (
        <p role="alert" className="mt-1.5 text-[12px] text-danger-400">
          {error}
        </p>
      )}
    </div>
  )
}

/** Honest strength hint: length and variety only, no false precision. */
function PasswordMeter({ password }) {
  if (!password) return null
  const checks = [
    password.length >= PASSWORD_MIN,
    /[a-zA-Z]/.test(password) && /\d/.test(password),
    password.length >= 12 || /[^a-zA-Z0-9]/.test(password),
  ]
  const score = checks.filter(Boolean).length
  const colours = ['bg-danger-400', 'bg-caution-400', 'bg-mint-400']
  return (
    <div className="mt-2 flex gap-1.5" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
            i < score ? colours[score - 1] : 'layer-3'
          }`}
        />
      ))}
    </div>
  )
}

function ErrorLine({ message }) {
  return (
    <motion.p
      initial={{ opacity: 0, y: -4 }}
      animate={{ opacity: 1, y: 0 }}
      role="alert"
      className="rounded-xl border border-danger-400/25 bg-danger-500/[0.08] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-danger-400"
    >
      {message}
    </motion.p>
  )
}

function ResetPane({ email, setEmail, emailRef, busy, done, errorKey, onSubmit, onBack }) {
  const { t } = useLang()
  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium dim transition hover:text-white"
      >
        <ArrowLeft size={13} strokeWidth={2.3} />
        {t.auth.resetBack}
      </button>

      <h1 className="mt-6 font-display text-[1.4rem] font-bold ink-strong">{t.auth.resetTitle}</h1>
      <p className="mt-2.5 text-[13.5px] leading-relaxed dim">{t.auth.resetSub}</p>

      <AnimatePresence mode="wait">
        {done ? (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-7 flex gap-3 rounded-2xl border border-mint-400/20 bg-mint-500/[0.06] p-4"
          >
            <Check size={16} className="mt-0.5 shrink-0 text-mint-300" strokeWidth={2.5} />
            <p className="text-[13px] leading-relaxed ink">{t.auth.resetDone}</p>
          </motion.div>
        ) : (
          <motion.form key="form" onSubmit={onSubmit} noValidate className="mt-7 space-y-4">
            <Field label={t.auth.emailLabel} htmlFor="reset-email">
              <div className={inputShell(false)}>
                <Mail size={15} className="shrink-0 faint" strokeWidth={2.1} />
                <input
                  id="reset-email"
                  ref={emailRef}
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.auth.emailPlaceholder}
                  className="w-full bg-transparent text-[14px] ink placeholder:faint focus:outline-none"
                />
              </div>
            </Field>
            {errorKey && <ErrorLine message={t.auth.errors[errorKey] ?? t.auth.errors.generic} />}
            <Button type="submit" variant="mint" size="lg" className="w-full" disabled={busy}>
              {busy ? <Loader2 size={16} className="animate-spin" /> : <Mail size={15} strokeWidth={2.3} />}
              {busy ? t.auth.working : t.auth.resetSend}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Google's mark, inlined so no external asset is required. */
function GoogleGlyph() {
  return (
    <svg width="17" height="17" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.3 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.0 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.0 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.3 0-9.7-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.1-4.1 5.6l6.2 5.2C39.6 36.3 44 31 44 24c0-1.3-.1-2.6-.4-3.9z" />
    </svg>
  )
}
