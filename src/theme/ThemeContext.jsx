import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

/**
 * Theme state.
 *
 * Three palettes, one attribute. Everything visual resolves through CSS
 * variables redefined under `html[data-theme]`, so switching is a repaint —
 * no re-render of the tree, no flash, no second stylesheet.
 *
 * `system` is a fourth *choice* but not a fourth theme: it follows the
 * operating system and tracks changes to it live. Someone whose phone switches
 * to light at sunrise should not have to come back here.
 */
export const THEMES = ['midnight', 'daylight', 'contrast']
export const CHOICES = ['system', ...THEMES]

const KEY = 'clickwise.theme'

const prefersLight = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-color-scheme: light)').matches

const prefersContrast = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-contrast: more)').matches

/** What `system` currently resolves to. Contrast wins — it is an access need. */
export const systemTheme = () =>
  prefersContrast() ? 'contrast' : prefersLight() ? 'daylight' : 'midnight'

function stored() {
  try {
    const value = localStorage.getItem(KEY)
    return CHOICES.includes(value) ? value : 'system'
  } catch {
    // Private browsing, or storage blocked. Not a reason to fail.
    return 'system'
  }
}

const ThemeContext = createContext(null)

export function ThemeProvider({ children }) {
  const [choice, setChoice] = useState(stored)
  const [systemIs, setSystemIs] = useState(systemTheme)

  // Track the OS while `system` is selected, so a sunrise switch arrives on
  // its own rather than waiting for a reload.
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const queries = [
      window.matchMedia('(prefers-color-scheme: light)'),
      window.matchMedia('(prefers-contrast: more)'),
    ]
    const onChange = () => setSystemIs(systemTheme())
    queries.forEach((q) => q.addEventListener('change', onChange))
    return () => queries.forEach((q) => q.removeEventListener('change', onChange))
  }, [])

  const theme = choice === 'system' ? systemIs : choice

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    // Keep the browser chrome — form controls, scrollbars, the address bar on
    // mobile — in step with the page.
    const meta = document.querySelector('meta[name="theme-color"]')
    if (meta) meta.setAttribute('content', theme === 'daylight' ? '#F6F7FA' : '#050507')
  }, [theme])

  const choose = useCallback((next) => {
    setChoice(next)
    try {
      if (next === 'system') localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next)
    } catch {
      // The choice still applies for this session; only persistence is lost.
    }
  }, [])

  const value = useMemo(() => ({ choice, theme, choose }), [choice, theme, choose])
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider')
  return ctx
}
