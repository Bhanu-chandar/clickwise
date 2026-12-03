import { ClipboardPaste, ListChecks, ShieldCheck } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { Eyebrow, Heading, Lede, Section } from '../ui/Section.jsx'
import { Reveal } from '../ui/Reveal.jsx'

export function HowItWorks() {
  const { t } = useLang()
  const steps = [
    { icon: ClipboardPaste, title: t.how.s1t, body: t.how.s1d },
    { icon: ListChecks, title: t.how.s2t, body: t.how.s2d },
    { icon: ShieldCheck, title: t.how.s3t, body: t.how.s3d },
  ]

  return (
    <Section id="how">
      <Reveal>
        <Eyebrow>{t.how.eyebrow}</Eyebrow>
        <Heading>{t.how.title}</Heading>
        <Lede>{t.how.sub}</Lede>
      </Reveal>

      <ol className="relative mt-14 grid gap-px overflow-hidden rounded-3xl border hairline layer-2 sm:grid-cols-3">
        {steps.map((step, i) => (
          <Reveal as="li" key={step.title} delay={i * 0.08} className="relative bg-[var(--bg-soft)]/80 p-7 sm:p-8">
            <span className="font-mono text-[11px] font-medium tracking-[0.2em] text-mint-400/70">
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="mt-6 flex h-11 w-11 items-center justify-center rounded-xl border hairline layer-2">
              <step.icon size={18} className="text-mint-300" strokeWidth={1.9} />
            </span>
            <h3 className="mt-5 font-display text-[16px] font-bold ink-strong">{step.title}</h3>
            <p className="mt-2.5 text-[13.5px] leading-relaxed dim">{step.body}</p>
          </Reveal>
        ))}
      </ol>
    </Section>
  )
}
