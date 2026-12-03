import { ArrowUpRight } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { SCAM_TOPICS } from '../../data/scamLibrary.js'
import { iconFor } from '../../data/topicIcons.js'
import { Eyebrow, Heading, Lede, Section } from '../ui/Section.jsx'
import { Reveal } from '../ui/Reveal.jsx'
import { Button } from '../ui/Button.jsx'

const TONE = {
  danger: 'text-danger-400 border-danger-400/20 bg-danger-500/[0.07]',
  caution: 'text-caution-400 border-caution-400/20 bg-caution-500/[0.07]',
}

export function ScamStrip({ navigate }) {
  const { t, pick } = useLang()

  return (
    <Section id="scams">
      <div className="flex flex-wrap items-end justify-between gap-6">
        <Reveal className="max-w-2xl">
          <Eyebrow>{t.scams.eyebrow}</Eyebrow>
          <Heading>{t.scams.title}</Heading>
          <Lede>{t.scams.sub}</Lede>
        </Reveal>
        <Reveal delay={0.1}>
          <Button variant="ghost" size="md" onClick={() => navigate('learn')}>
            {t.scams.cta}
            <ArrowUpRight size={15} strokeWidth={2.3} />
          </Button>
        </Reveal>
      </div>

      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SCAM_TOPICS.map((topic, i) => {
          const Icon = iconFor(topic.icon)
          return (
            <Reveal key={topic.id} delay={(i % 3) * 0.06}>
              <button
                type="button"
                onClick={() => navigate('learn', { topic: topic.id })}
                className="surface card-hover group flex h-full w-full items-start gap-4 p-5 text-left"
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${TONE[topic.tone]}`}>
                  <Icon size={17} strokeWidth={1.9} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 font-display text-[14.5px] font-bold ink-strong">
                    {pick(topic.title)}
                    <ArrowUpRight
                      size={13}
                      className="shrink-0 faint transition-all duration-200 group-hover:text-mint-400"
                      strokeWidth={2.4}
                    />
                  </span>
                  <span className="mt-1.5 block text-[12.5px] leading-relaxed dim">{pick(topic.summary)}</span>
                </span>
              </button>
            </Reveal>
          )
        })}
      </div>
    </Section>
  )
}
