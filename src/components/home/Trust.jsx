import { Clock, Fingerprint, Link2, Siren } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { Eyebrow, Heading, Section } from '../ui/Section.jsx'
import { Reveal } from '../ui/Reveal.jsx'

export function Trust() {
  const { t } = useLang()
  const questions = [
    { icon: Fingerprint, q: t.trust.q1, d: t.trust.q1d },
    { icon: Clock, q: t.trust.q2, d: t.trust.q2d },
    { icon: Link2, q: t.trust.q3, d: t.trust.q3d },
  ]

  return (
    <Section id="why">
      <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
        <Reveal>
          <Eyebrow>{t.trust.eyebrow}</Eyebrow>
          <Heading className="max-w-lg">{t.trust.title}</Heading>
          <p className="mt-5 max-w-lg text-[14.5px] leading-relaxed dim">{t.trust.body}</p>

          <div className="mt-9 flex gap-4 rounded-2xl border border-mint-400/20 bg-mint-500/[0.05] p-5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-mint-500/12">
              <Siren size={18} className="text-mint-300" strokeWidth={2.1} />
            </span>
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.12em] text-mint-300">{t.trust.footLabel}</p>
              <p className="mt-2 text-[13px] leading-relaxed ink">{t.trust.footBody}</p>
            </div>
          </div>
        </Reveal>

        <ul className="space-y-3">
          {questions.map((item, i) => (
            <Reveal as="li" key={item.q} delay={i * 0.08}>
              <div className="surface card-hover p-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border hairline layer-2">
                  <item.icon size={16} className="text-mint-300" strokeWidth={1.9} />
                </span>
                <h3 className="mt-4 font-display text-[15.5px] font-bold ink-strong">{item.q}</h3>
                <p className="mt-2 text-[13.5px] leading-relaxed dim">{item.d}</p>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  )
}
