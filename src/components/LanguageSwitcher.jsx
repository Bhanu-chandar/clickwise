import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Languages } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'

export function LanguageSwitcher({ compact = false }) {
  const { lang, setLang, languages, t } = useLang()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const active = languages.find((l) => l.code === lang)

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t.common.language}
        className="inline-flex h-9 items-center gap-2 rounded-full border hairline layer-2 px-3 text-[13px] font-medium dim transition hover:border-[var(--edge-strong)] hover:layer-3"
      >
        <Languages size={14} className="text-mint-400" strokeWidth={2.2} />
        <span className={compact ? 'sr-only' : ''}>{active?.native}</span>
        {compact && <span aria-hidden="true">{active?.short}</span>}
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="surface-raised absolute right-0 top-11 z-50 w-48 overflow-hidden p-1.5"
          >
            {languages.map((l) => (
              <li key={l.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={l.code === lang}
                  onClick={() => {
                    setLang(l.code)
                    setOpen(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                    l.code === lang ? 'layer-3 text-white' : 'dim hover:layer-3'
                  }`}
                >
                  <span>
                    <span className="font-medium">{l.native}</span>
                    {l.native !== l.label && <span className="ml-2 text-xs faint">{l.label}</span>}
                  </span>
                  {l.code === lang && <Check size={14} className="text-mint-400" strokeWidth={2.6} />}
                </button>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
