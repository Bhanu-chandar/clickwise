import {
  Ban,
  Gauge,
  Highlighter,
  Languages,
  MessageSquareText,
  Brain,
  SpellCheck2,
} from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { Eyebrow, Heading, Section } from '../ui/Section.jsx'
import { Reveal } from '../ui/Reveal.jsx'

/**
 * Deliberately not seven identical boxes: the first card is a wide feature panel,
 * the rest form a tighter supporting grid.
 */
export function Features() {
  const { t } = useLang()
  const f = t.features

  const lead = { icon: MessageSquareText, title: f.f1t, body: f.f1d }
  const rest = [
    { icon: Highlighter, title: f.f2t, body: f.f2d },
    { icon: SpellCheck2, title: f.f3t, body: f.f3d },
    { icon: Gauge, title: f.f4t, body: f.f4d },
    { icon: Ban, title: f.f5t, body: f.f5d },
    { icon: Brain, title: f.f6t, body: f.f6d },
    { icon: Languages, title: f.f7t, body: f.f7d },
  ]

  return (
    <Section id="features">
      <Reveal>
        <Eyebrow>{f.eyebrow}</Eyebrow>
        <Heading className="max-w-3xl">{f.title}</Heading>
      </Reveal>

      <div className="mt-14 grid gap-4 lg:grid-cols-3">
        <Reveal className="lg:col-span-1">
          <article className="surface-raised card-hover relative h-full overflow-hidden p-7">
            <div
              className="pointer-events-none absolute inset-0 opacity-60"
              style={{ background: 'radial-gradient(80% 60% at 0% 0%, rgba(45,203,151,0.12), transparent 65%)' }}
              aria-hidden="true"
            />
            <div className="relative">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-mint-400/20 bg-mint-500/[0.09]">
                <lead.icon size={20} className="text-mint-300" strokeWidth={1.9} />
              </span>
              <h3 className="mt-6 font-display text-[18px] font-bold leading-snug ink-strong">{lead.title}</h3>
              <p className="mt-3 text-[14px] leading-relaxed dim">{lead.body}</p>
            </div>
          </article>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
          {rest.map((item, i) => (
            <Reveal key={item.title} delay={0.05 + i * 0.05}>
              <article className="surface card-hover h-full p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl border hairline layer-2">
                  <item.icon size={17} className="ink" strokeWidth={1.9} />
                </span>
                <h3 className="mt-5 font-display text-[14.5px] font-bold leading-snug ink-strong">{item.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed dim">{item.body}</p>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </Section>
  )
}
