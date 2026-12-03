import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, BookOpen, ScanLine, ShieldCheck, TriangleAlert, X } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { SCAM_TOPICS } from '../data/scamLibrary.js'
import { iconFor } from '../data/topicIcons.js'
import { Eyebrow, Heading, Lede } from '../components/ui/Section.jsx'
import { Reveal } from '../components/ui/Reveal.jsx'
import { Button } from '../components/ui/Button.jsx'

const TONE = {
  danger: 'text-danger-400 border-danger-400/20 bg-danger-500/[0.07]',
  caution: 'text-caution-400 border-caution-400/20 bg-caution-500/[0.07]',
}

export function Learn({ openTopic, onAnalyze, navigate }) {
  const { t, pick } = useLang()
  const [active, setActive] = useState(null)

  // Deep link support: #/learn?topic=upi opens that guide directly.
  useEffect(() => {
    if (!openTopic) return
    const topic = SCAM_TOPICS.find((s) => s.id === openTopic)
    if (topic) setActive(topic)
  }, [openTopic])

  useEffect(() => {
    if (!active) return
    const onKey = (e) => e.key === 'Escape' && setActive(null)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [active])

  const close = () => {
    setActive(null)
    navigate('learn')
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <header className="max-w-3xl">
        <Eyebrow icon={BookOpen}>{t.learn.eyebrow}</Eyebrow>
        <Heading as="h1">{t.learn.title}</Heading>
        <Lede>{t.learn.sub}</Lede>
      </header>

      <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {SCAM_TOPICS.map((topic, i) => {
          const Icon = iconFor(topic.icon)
          return (
            <Reveal as="li" key={topic.id} delay={(i % 3) * 0.06}>
              <button
                type="button"
                onClick={() => setActive(topic)}
                aria-haspopup="dialog"
                className="surface card-hover group flex h-full w-full flex-col p-6 text-left"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-xl border ${TONE[topic.tone]}`}>
                  <Icon size={18} strokeWidth={1.9} />
                </span>
                <h2 className="mt-5 font-display text-[15.5px] font-bold leading-snug ink-strong">
                  {pick(topic.title)}
                </h2>
                <p className="mt-2.5 flex-1 text-[13px] leading-relaxed dim">{pick(topic.summary)}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-mint-400/80 transition-colors group-hover:text-mint-300">
                  {t.common.readMore}
                  <ArrowUpRight size={13} strokeWidth={2.4} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </button>
            </Reveal>
          )
        })}
      </ul>

      <AnimatePresence>
        {active && <TopicDetail topic={active} onClose={close} onAnalyze={onAnalyze} />}
      </AnimatePresence>
    </div>
  )
}

function TopicDetail({ topic, onClose, onAnalyze }) {
  const { t, pick } = useLang()
  const Icon = iconFor(topic.icon)

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={pick(topic.title)}
        initial={{ opacity: 0, y: 40, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 24, scale: 0.99 }}
        transition={{ duration: 0.3, ease: [0.22, 0.61, 0.36, 1] }}
        className="surface-raised relative flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl sm:rounded-3xl"
      >
        <div className="flex items-start gap-4 border-b hairline p-6 pr-14">
          <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border ${TONE[topic.tone]}`}>
            <Icon size={20} strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[1.2rem] font-bold leading-snug ink-strong sm:text-[1.4rem]">
              {pick(topic.title)}
            </h2>
            <p className="mt-1.5 text-[13px] leading-relaxed dim">{pick(topic.summary)}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="absolute right-5 top-5 inline-flex h-9 w-9 items-center justify-center rounded-full border hairline layer-2 dim transition hover:layer-3 hover:text-white"
          >
            <X size={16} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          <section>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] faint">{t.learn.howItWorks}</h3>
            <p className="mt-3 text-[14px] leading-[1.8] ink">{pick(topic.how)}</p>
          </section>

          <section className="mt-8">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] faint">{t.learn.exampleTitle}</h3>
            <div className="mt-3 rounded-2xl border hairline bg-[var(--bg)]/60 p-4">
              <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed ink">“{topic.example}”</p>
            </div>
            <Button
              variant="mint"
              size="sm"
              className="mt-4"
              onClick={() => {
                onClose()
                onAnalyze(topic.example)
              }}
            >
              <ScanLine size={14} strokeWidth={2.3} />
              {t.learn.analyseExample}
            </Button>
          </section>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <section className="rounded-2xl border border-caution-400/20 bg-caution-500/[0.05] p-5">
              <h3 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-caution-400">
                <TriangleAlert size={13} strokeWidth={2.4} />
                {t.learn.signs}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {pick(topic.signs).map((sign) => (
                  <li key={sign} className="flex gap-2.5 text-[13px] leading-relaxed ink">
                    <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-caution-400" aria-hidden="true" />
                    {sign}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-2xl border border-mint-400/20 bg-mint-500/[0.05] p-5">
              <h3 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-mint-300">
                <ShieldCheck size={13} strokeWidth={2.4} />
                {t.learn.prevent}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {pick(topic.prevent).map((step) => (
                  <li key={step} className="flex gap-2.5 text-[13px] leading-relaxed ink">
                    <span className="mt-[8px] h-1 w-1 shrink-0 rounded-full bg-mint-400" aria-hidden="true" />
                    {step}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
