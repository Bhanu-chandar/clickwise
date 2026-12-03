import { useEffect, useState } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Check, Loader2 } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'

/**
 * Staged progress. The stages are real phases of the analysis, shown slowly
 * enough to be read — feedback, not theatre.
 */
export function AnalyzingState() {
  const { t } = useLang()
  const reduce = useReducedMotion()
  const stages = t.analyze.stages
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (stage >= stages.length - 1) return
    const id = setTimeout(() => setStage((s) => s + 1), 260)
    return () => clearTimeout(id)
  }, [stage, stages.length])

  return (
    <div className="surface flex min-h-[26rem] flex-col items-center justify-center p-8" aria-busy="true" aria-live="polite">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-mint-400/40" />
        <span className="absolute h-14 w-14 rounded-full border border-mint-400/25" />
        <Loader2 size={22} className={`text-mint-400 ${reduce ? '' : 'animate-spin'}`} strokeWidth={2.2} />
      </div>

      <p className="mt-8 font-display text-[15px] font-semibold ink-strong">{t.analyze.analyzing}…</p>

      <ul className="mt-6 w-full max-w-xs space-y-2.5">
        {stages.map((label, i) => {
          const done = i < stage
          const current = i === stage
          return (
            <motion.li
              key={label}
              initial={reduce ? false : { opacity: 0, x: -6 }}
              animate={{ opacity: i <= stage ? 1 : 0.3, x: 0 }}
              transition={{ duration: 0.22 }}
              className="flex items-center gap-2.5 text-[12.5px]"
            >
              <span
                className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                  done
                    ? 'border-mint-400/40 bg-mint-500/20 text-mint-300'
                    : current
                      ? 'border-mint-400/40 bg-mint-500/10'
                      : 'hairline'
                }`}
              >
                {done && <Check size={9} strokeWidth={3} />}
                {current && <span className="h-1.5 w-1.5 rounded-full bg-mint-400" />}
              </span>
              <span className={i <= stage ? 'ink' : 'faint'}>{label}</span>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}
