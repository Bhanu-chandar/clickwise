import { ArrowRight, BookOpen, ScanLine, ShieldCheck } from 'lucide-react'
import { motion, useReducedMotion } from 'framer-motion'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { RULES } from '../../engine/rules.js'
import { SCAM_TOPICS } from '../../data/scamLibrary.js'
import { LANGUAGES } from '../../i18n/ui.js'
import { Button } from '../ui/Button.jsx'
import { ScannerVisual } from '../ScannerVisual.jsx'

export function Hero({ navigate }) {
  const { t } = useLang()
  const reduce = useReducedMotion()

  const stats = [
    { value: `${RULES.length + 5}`, label: t.hero.stat1 },
    { value: `${SCAM_TOPICS.length}`, label: t.hero.stat2 },
    { value: `${LANGUAGES.length}`, label: t.hero.stat3 },
  ]

  const fade = (delay) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.7, delay, ease: [0.22, 0.61, 0.36, 1] },
        }

  return (
    <section className="relative pt-32 pb-20 sm:pt-40 sm:pb-28">
      <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)] lg:gap-16">
        <div>
          <motion.div {...fade(0)}>
            <span className="inline-flex items-center gap-2 rounded-full border border-mint-400/20 bg-mint-500/[0.07] px-3 py-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-mint-300">
              <ShieldCheck size={13} strokeWidth={2.4} />
              {t.hero.eyebrow}
            </span>
          </motion.div>

          <motion.h1
            {...fade(0.08)}
            className="mt-7 font-display text-[2.4rem] font-extrabold leading-[1.06] tracking-[-0.035em] sm:text-[3.4rem] lg:text-[3.75rem]"
          >
            <span className="block ink-strong">{t.hero.titleA}</span>
            <span className="block text-gradient">{t.hero.titleB}</span>
          </motion.h1>

          <motion.p {...fade(0.16)} className="mt-6 max-w-xl text-[15px] leading-relaxed dim sm:text-[16.5px]">
            {t.hero.sub}
          </motion.p>

          <motion.div {...fade(0.24)} className="mt-9 flex flex-wrap items-center gap-3">
            <Button size="lg" variant="primary" onClick={() => navigate('analyze')}>
              <ScanLine size={17} strokeWidth={2.3} />
              {t.hero.ctaPrimary}
              <ArrowRight size={16} strokeWidth={2.3} className="transition-transform duration-200 group-hover:translate-x-0.5" />
            </Button>
            <Button size="lg" variant="ghost" onClick={() => navigate('learn')}>
              <BookOpen size={16} strokeWidth={2.2} />
              {t.hero.ctaSecondary}
            </Button>
          </motion.div>

          <motion.dl {...fade(0.32)} className="mt-12 grid grid-cols-3 gap-4 border-t hairline pt-8 sm:flex sm:flex-wrap sm:gap-x-10 sm:gap-y-6">
            {stats.map((s) => (
              <div key={s.label}>
                <dd className="font-display text-[1.6rem] font-bold tabular-nums ink-strong">{s.value}</dd>
                <dt className="mt-1 text-[10.5px] uppercase leading-tight tracking-[0.1em] faint sm:text-[11.5px] sm:tracking-[0.12em]">
                  {s.label}
                </dt>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div {...fade(0.2)} className={reduce ? '' : 'animate-float-slow'}>
          <ScannerVisual />
        </motion.div>
      </div>
    </section>
  )
}
