import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { BAND_TOKENS } from './bandTokens.js'

/** Animated score ring. The number counts up so the result feels measured, not asserted. */
/**
 * `bare` drops the band chip and description, for callers that state the
 * verdict themselves in richer words — repeating it under the dial reads as a
 * stutter once the layout stacks on a phone.
 */
export function RiskDial({ score, band, size = 164, bare = false }) {
  const { t } = useLang()
  const reduce = useReducedMotion()
  const [shown, setShown] = useState(reduce ? score : 0)
  const tokens = BAND_TOKENS[band]
  const Icon = tokens.icon

  const stroke = 9
  const r = (size - stroke) / 2 - 4
  const circumference = 2 * Math.PI * r

  useEffect(() => {
    if (reduce) return
    let frame
    const start = performance.now()
    const duration = 900
    const tick = (now) => {
      const p = Math.min(1, (now - start) / duration)
      setShown(Math.round(score * (1 - Math.pow(1 - p, 3))))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [score, reduce])

  return (
    <div className="relative flex flex-col items-center">
      <div
        className="absolute inset-0 -z-10 rounded-full blur-3xl"
        style={{ background: `radial-gradient(circle, ${tokens.glow}, transparent 68%)`, opacity: 0.55 }}
        aria-hidden="true"
      />
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-white/[0.07]" />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            strokeWidth={stroke}
            strokeLinecap="round"
            className={tokens.ring}
            strokeDasharray={circumference}
            initial={{ strokeDashoffset: circumference }}
            animate={{ strokeDashoffset: circumference * (1 - score / 100) }}
            transition={reduce ? { duration: 0 } : { duration: 1, ease: [0.22, 0.61, 0.36, 1] }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <Icon size={18} className={`${tokens.text} mb-1`} strokeWidth={2.2} />
          <span
            className={`font-display text-[2.6rem] font-bold leading-none tabular-nums ${tokens.text}`}
            aria-label={`${t.analyze.scoreLabel} ${score} ${t.analyze.outOf}`}
          >
            {shown}
          </span>
          <span className="mt-1.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] faint">{t.analyze.outOf}</span>
        </div>
      </div>

      {!bare && (
        <>
          <span className={`mt-5 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[12.5px] font-semibold ${tokens.chip}`}>
            {t.bands[band].label}
          </span>
          <p className="mt-3 max-w-[16rem] text-center text-[12.5px] leading-relaxed dim">{t.bands[band].desc}</p>
        </>
      )}
    </div>
  )
}
