import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { PRIMARY_NAV, ROUTES } from '../hooks/useRoute.js'
import { Wordmark } from './ui/Logo.jsx'
import { LanguageSwitcher } from './LanguageSwitcher.jsx'
import { ThemeSwitcher } from './ThemeSwitcher.jsx'
import { AccountMenu } from './auth/AccountMenu.jsx'

export function Navbar({ route, navigate, onSignIn }) {
  const { t } = useLang()
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > 12)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => setOpen(false), [route])

  const go = (r) => (e) => {
    e.preventDefault()
    navigate(r)
  }

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled ? 'border-b hairline bg-[var(--bg)]/80 backdrop-blur-xl' : 'border-b border-transparent'
      }`}
    >
      <nav className="mx-auto flex h-[68px] w-full max-w-6xl items-center gap-4 px-5 sm:px-8" aria-label="Main">
        <a href="#/home" onClick={go('home')} className="shrink-0 rounded-xl">
          <Wordmark />
        </a>

        <ul className="ml-4 hidden items-center gap-1 lg:flex">
          {PRIMARY_NAV.map((r) => (
            <li key={r}>
              <a
                href={`#/${r}`}
                onClick={go(r)}
                aria-current={route === r ? 'page' : undefined}
                className={`relative inline-flex h-9 items-center rounded-full px-3.5 text-[13.5px] font-medium transition ${
                  route === r ? 'text-white' : 'dim hover:dim'
                }`}
              >
                {route === r && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-full border hairline layer-3"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  />
                )}
                <span className="relative">{t.nav[r]}</span>
              </a>
            </li>
          ))}
        </ul>

        <div className="ml-auto flex items-center gap-2.5">
          <div className="hidden sm:block">
            <ThemeSwitcher compact />
          </div>
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <AccountMenu onSignIn={onSignIn} navigate={navigate} />
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={t.common.menu}
            aria-expanded={open}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border hairline layer-2 ink lg:hidden"
          >
            {open ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="overflow-hidden border-t hairline bg-[var(--bg)]/95 backdrop-blur-xl lg:hidden"
          >
            <ul className="mx-auto max-w-6xl space-y-1 px-5 py-4 sm:px-8">
              {ROUTES.map((r) => (
                <li key={r}>
                  <a
                    href={`#/${r}`}
                    onClick={go(r)}
                    aria-current={route === r ? 'page' : undefined}
                    className={`block rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${
                      route === r ? 'layer-3 text-white' : 'dim hover:layer-2'
                    }`}
                  >
                    {t.nav[r]}
                  </a>
                </li>
              ))}
              <li className="flex items-center gap-2.5 pt-2 sm:hidden">
                <LanguageSwitcher />
                <ThemeSwitcher />
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
