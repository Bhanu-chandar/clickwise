import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { BadgeCheck, LogOut, Mail, User, Users } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { Button } from '../ui/Button.jsx'

/** Masks the address even inside the owner's own menu. */
function maskEmail(email) {
  if (!email) return ''
  const [name, domain] = String(email).split('@')
  if (!domain) return email
  const head = name.slice(0, 2)
  return `${head}${'•'.repeat(Math.max(2, name.length - 2))}@${domain}`
}

export function AccountMenu({ onSignIn, navigate }) {
  const { t } = useLang()
  const { isAuthenticated, user, profile, signOut, emailVerified } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!isAuthenticated) {
    return (
      <Button size="sm" variant="ghost" onClick={onSignIn}>
        <User size={14} strokeWidth={2.3} />
        {t.auth.signIn}
      </Button>
    )
  }

  const since = profile?.createdAt?.toDate ? profile.createdAt.toDate() : null

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t.auth.account}
        className="inline-flex h-9 items-center gap-2 rounded-full border border-mint-400/25 bg-mint-500/[0.08] px-3 text-[13px] font-semibold text-mint-300 transition hover:bg-mint-500/[0.14]"
      >
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-mint-400/20 font-display text-[10px] font-bold text-mint-200">
          {(profile?.handle || '?').trim().charAt(0).toUpperCase()}
        </span>
        <span className="hidden sm:inline">{t.auth.account}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            className="surface-raised absolute right-0 top-11 z-50 w-64 overflow-hidden p-1.5"
          >
            <div className="border-b hairline px-3 py-3">
              <p className="truncate text-[13px] font-semibold ink-strong">
                @{profile?.handle ?? '…'}
              </p>
              <p className="mt-1.5 flex items-center gap-1.5 truncate font-mono text-[11.5px] faint">
                <Mail size={10} className="shrink-0" strokeWidth={2.4} />
                <span className="truncate">{maskEmail(profile?.email ?? user?.email)}</span>
              </p>
              {emailVerified && (
                <p className="mt-1 flex items-center gap-1.5 text-[11px] text-mint-300/80">
                  <BadgeCheck size={10} strokeWidth={2.5} />
                  {t.auth.verifiedBadge}
                </p>
              )}
              {since && (
                <p className="mt-1 text-[11px] faint">
                  {t.auth.memberSince} {since.toLocaleDateString()}
                </p>
              )}
            </div>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                navigate('community', { view: 'profile' })
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] dim transition hover:layer-3 hover:text-white"
            >
              <Users size={14} strokeWidth={2.1} />
              {t.feed.nav.profile}
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                signOut()
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] text-danger-400/90 transition hover:bg-danger-500/10 hover:text-danger-400"
            >
              <LogOut size={14} strokeWidth={2.1} />
              {t.auth.signOut}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
