import {
  CircleAlert,
  Fingerprint,
  Info,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { RULES } from '../engine/rules.js'
import { SCAM_TOPICS } from '../data/scamLibrary.js'
import { QUIZ } from '../data/quiz.js'
import { LANGUAGES } from '../i18n/ui.js'
import { Eyebrow, Heading, Lede } from '../components/ui/Section.jsx'
import { Reveal } from '../components/ui/Reveal.jsx'

export function About() {
  const { t } = useLang()

  const facts = [
    { value: `${RULES.length + 5}`, label: t.hero.stat1 },
    { value: `${SCAM_TOPICS.length}`, label: t.hero.stat2 },
    { value: `${QUIZ.length}`, label: t.quiz.questionsLabel },
    { value: `${LANGUAGES.length}`, label: t.hero.stat3 },
  ]

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <header className="max-w-3xl">
        <Eyebrow icon={Sparkles}>{t.about.eyebrow}</Eyebrow>
        <Heading as="h1">{t.about.title}</Heading>
        <Lede className="max-w-3xl text-base">{t.about.lead}</Lede>
      </header>

      <Reveal>
        <dl className="mt-12 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border hairline layer-2 sm:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="bg-[var(--bg-soft)]/80 p-5">
              <dd className="font-display text-[1.7rem] font-bold tabular-nums ink-strong">{f.value}</dd>
              <dt className="mt-1 text-[11px] uppercase tracking-[0.12em] faint">{f.label}</dt>
            </div>
          ))}
        </dl>
      </Reveal>

      <div className="mt-14 grid gap-4 lg:grid-cols-2">
        <Reveal>
          <article className="surface h-full p-7">
            <h2 className="font-display text-[17px] font-bold ink-strong">{t.about.whyTitle}</h2>
            <p className="mt-4 text-[14px] leading-[1.85] dim">{t.about.whyBody}</p>
          </article>
        </Reveal>
        <Reveal delay={0.08}>
          <article className="surface h-full p-7">
            <h2 className="font-display text-[17px] font-bold ink-strong">{t.about.howTitle}</h2>
            <p className="mt-4 text-[14px] leading-[1.85] dim">{t.about.howBody}</p>
          </article>
        </Reveal>
      </div>

      {/* ------------------------------------------------------ HCI section */}
      <section className="mt-16">
        <Reveal>
          <Eyebrow icon={Fingerprint}>{t.about.hciTitle}</Eyebrow>
        </Reveal>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2">
          {t.about.hci.map((item, i) => (
            <Reveal as="li" key={item.t} delay={(i % 2) * 0.06}>
              <div className="surface card-hover h-full p-5">
                <h3 className="font-display text-[14px] font-bold ink-strong">{item.t}</h3>
                <p className="mt-2 text-[13px] leading-relaxed dim">{item.d}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </section>

      {/* ------------------------------------------------- protection habits */}
      <section className="mt-16">
        <Reveal>
          <div className="surface-raised relative overflow-hidden p-7 sm:p-9">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{ background: 'radial-gradient(70% 70% at 100% 0%, rgba(45,203,151,0.12), transparent 65%)' }}
              aria-hidden="true"
            />
            <div className="relative">
              <h2 className="flex items-center gap-2.5 font-display text-[17px] font-bold ink-strong">
                <ShieldCheck size={18} className="text-mint-300" strokeWidth={2.1} />
                {t.about.protectTitle}
              </h2>
              <ol className="mt-6 space-y-4">
                {t.about.protect.map((habit, i) => (
                  <li key={habit} className="flex gap-4">
                    <span className="font-mono text-[11px] font-medium tracking-[0.14em] text-mint-400/70">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    <span className="text-[14px] leading-relaxed ink">{habit}</span>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ------------------------------------------- privacy and disclaimer */}
      <div className="mt-14 grid gap-4 lg:grid-cols-2">
        <Reveal>
          <article className="surface h-full p-6">
            <h2 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-mint-300">
              <Lock size={13} strokeWidth={2.4} />
              {t.about.privacyTitle}
            </h2>
            <p className="mt-3.5 text-[13.5px] leading-relaxed dim">{t.about.privacyBody}</p>
          </article>
        </Reveal>
        <Reveal delay={0.08}>
          <article className="h-full rounded-2xl border border-caution-400/20 bg-caution-500/[0.05] p-6">
            <h2 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.12em] text-caution-400">
              <CircleAlert size={13} strokeWidth={2.4} />
              {t.about.disclaimerTitle}
            </h2>
            <p className="mt-3.5 text-[13.5px] leading-relaxed ink">{t.about.disclaimerBody}</p>
          </article>
        </Reveal>
      </div>

      <Reveal>
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-2xl border hairline layer-1 p-5">
          <p className="flex items-center gap-2 text-[12.5px] dim">
            <Info size={13} className="text-mint-400" strokeWidth={2.2} />
            {t.about.stack}
          </p>
          <p className="flex items-center gap-2 text-[12.5px] font-semibold text-mint-300">
            <Phone size={13} strokeWidth={2.4} />
            {t.footer.helpline}
          </p>
        </div>
      </Reveal>
    </div>
  )
}
