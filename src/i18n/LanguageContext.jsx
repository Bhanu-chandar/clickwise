import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { LANGUAGES, ui } from './ui.js'

const STORAGE_KEY = 'clickwise.lang'
const LanguageContext = createContext(null)

function initialLang() {
  if (typeof window === 'undefined') return 'en'
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (saved && ui[saved]) return saved
  } catch {
    /* storage can be blocked; fall through to the browser hint */
  }
  const nav = window.navigator?.language?.slice(0, 2)
  return ui[nav] ? nav : 'en'
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(initialLang)

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang)
    } catch {
      /* preference is a convenience, not a requirement */
    }
    document.documentElement.lang = lang
  }, [lang])

  const t = ui[lang] ?? ui.en

  /** Dot-path lookup with an English fallback, so a gap never renders a blank. */
  const tr = useCallback(
    (path) => {
      const walk = (obj) => path.split('.').reduce((acc, key) => (acc == null ? undefined : acc[key]), obj)
      return walk(ui[lang]) ?? walk(ui.en) ?? path
    },
    [lang],
  )

  /** Picks the active language out of a { en, hi, te } content object. */
  const pick = useCallback((entry) => (entry == null ? '' : entry[lang] ?? entry.en), [lang])

  const value = useMemo(
    () => ({ lang, setLang, t, tr, pick, languages: LANGUAGES }),
    [lang, t, tr, pick],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLang() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLang must be used inside LanguageProvider')
  return ctx
}
