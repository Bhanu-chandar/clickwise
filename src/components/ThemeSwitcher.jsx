import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Contrast, Monitor, Moon, Palette, Sun } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { CHOICES, useTheme } from '../theme/ThemeContext.jsx'

const ICON = { system: Monitor, midnight: Moon, daylight: Sun, contrast: Contrast }

/**
 * Theme picker.
 *
 * Each option shows a two-tone swatch of the palette it selects, so the choice
 * is made by looking rather than by reading a word — the same reason the risk
 * bands carry an icon as well as a colour.
 */
export function ThemeSwitcher({ compact = false }) {
  const { t } = useLang()
  const { choice, theme, choose } = useTheme()
  const copy = t.theme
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

  const Active = ICON[choice] ?? Monitor

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={copy.label}
        title={copy.label}
        className="inline-flex h-9 items-center gap-2 rounded-full border hairline layer-2 px-3 text-[13px] font-medium dim transition hover:border-[var(--edge-strong)] hover:layer-3"
      >
        <Active size={14} className="text-mint-400" strokeWidth={2.2} />
        <span className={compact ? 'sr-only' : ''}>{copy.names[choice]}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label={copy.label}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="surface-raised absolute right-0 top-11 z-50 w-[17rem] overflow-hidden p-1.5"
          >
            {CHOICES.map((id) => {
              const Icon = ICON[id]
              const selected = choice === id
              return (
                <li key={id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      choose(id)
                      setOpen(false)
                    }}
                    className={`flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:layer-3 ${
                      selected ? 'layer-2' : ''
                    }`}
                  >
                    <Swatch id={id} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-1.5 text-[13px] font-semibold ink-strong">
                        <Icon size={12} strokeWidth={2.3} className="shrink-0 dim" />
                        {copy.names[id]}
                      </span>
                      <span className="mt-0.5 block text-[11.5px] leading-relaxed faint">
                        {id === 'system' ? copy.systemNote.replace('{theme}', copy.names[theme]) : copy.notes[id]}
                      </span>
                    </span>
                    {selected && <Check size={14} className="mt-0.5 shrink-0 text-mint-400" strokeWidth={2.6} />}
                  </button>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

/**
 * A literal preview of the palette: page ground, a surface, and the accent.
 * Hard-coded on purpose — these must show the theme being offered, not the
 * theme currently applied.
 */
function Swatch({ id }) {
  const palettes = {
    system: ['#050507', '#F6F7FA', '#5FE3B6'],
    midnight: ['#050507', '#16161C', '#5FE3B6'],
    daylight: ['#F6F7FA', '#FFFFFF', '#0E8F67'],
    contrast: ['#000000', '#1F1F1F', '#6CFFC8'],
  }
  const [bg, surface, accent] = palettes[id]
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 flex h-7 w-7 shrink-0 overflow-hidden rounded-lg border"
      style={{ borderColor: 'var(--edge-strong)', background: bg }}
    >
      <span className="h-full w-1/2" style={{ background: surface }} />
      <span className="h-full w-1/2" style={{ background: accent }} />
    </span>
  )
}
