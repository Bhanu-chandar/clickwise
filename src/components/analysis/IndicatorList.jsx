import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown, Quote } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'

const CATEGORY_DOT = {
  credentials: 'bg-danger-400',
  money: 'bg-danger-400',
  access: 'bg-danger-400',
  link: 'bg-caution-400',
  pressure: 'bg-caution-400',
  bait: 'bg-caution-400',
  identity: 'bg-caution-400',
  style: 'bg-[var(--text-faint)]',
}

/** Every finding, expandable, with the exact text from the message as evidence. */
export function IndicatorList({ indicators, openId, setOpenId }) {
  const { t } = useLang()

  return (
    <ul className="divide-y divide-white/[0.06]">
      {indicators.map((ind) => {
        const rule = t.rules[ind.id]
        const open = openId === ind.id
        return (
          <li key={ind.id} id={`finding-${ind.id}`} className="scroll-mt-28">
            <button
              type="button"
              onClick={() => setOpenId(open ? null : ind.id)}
              aria-expanded={open}
              className="flex w-full items-start gap-3.5 py-4 text-left transition-colors hover:layer-1"
            >
              <span
                className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${CATEGORY_DOT[ind.category] ?? 'bg-[var(--text-faint)]'}`}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] font-semibold ink-strong">{rule?.title ?? ind.id}</span>
                  {ind.critical && (
                    <span className="rounded-full border border-danger-400/30 bg-danger-500/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.1em] text-danger-400">
                      {t.bands.high.short}
                    </span>
                  )}
                </span>
                <span className="mt-1 block text-[12px] faint">{t.categories[ind.category]}</span>
              </span>
              <ChevronDown
                size={16}
                className={`mt-0.5 shrink-0 faint transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
              />
            </button>

            <AnimatePresence initial={false}>
              {open && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.24, ease: 'easeOut' }}
                  className="overflow-hidden"
                >
                  <div className="pb-5 pl-[1.6rem] pr-2">
                    <p className="text-[13.5px] leading-relaxed dim">{rule?.why}</p>
                    {ind.evidence?.length > 0 && (
                      <div className="mt-3.5 rounded-xl border hairline bg-[var(--bg)]/50 p-3">
                        <p className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.13em] faint">
                          <Quote size={10} strokeWidth={2.4} />
                          {t.analyze.evidence}
                        </p>
                        <ul className="mt-2 space-y-1.5">
                          {ind.evidence.map((e, i) => (
                            <li key={i} className="break-words font-mono text-[12px] ink">
                              “{e}”
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        )
      })}
    </ul>
  )
}
