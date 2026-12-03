import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  Ban,
  Check,
  Copy,
  Cpu,
  FileSearch,
  Gauge,
  Info,
  Link2,
  ListChecks,
  CircleSlash,
  ShieldCheck,
  Siren,
} from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { deriveActions } from '../../engine/detectionEngine.js'
import { RULES } from '../../engine/rules.js'
import { RiskDial } from './RiskDial.jsx'
import { HighlightLegend, HighlightedMessage } from './HighlightedMessage.jsx'
import { IndicatorList } from './IndicatorList.jsx'
import { SuppressedList } from './SuppressedList.jsx'
import { LinkList } from './LinkList.jsx'
import { ActionPanel } from './ActionPanel.jsx'
import { Button } from '../ui/Button.jsx'

function Card({ children, className = '' }) {
  return <div className={`surface p-5 sm:p-6 ${className}`}>{children}</div>
}

function CardTitle({ icon: Icon, title, sub, aside }) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <h3 className="flex items-center gap-2 font-display text-[15px] font-bold ink-strong">
          <Icon size={15} className="text-mint-400" strokeWidth={2.3} />
          {title}
        </h3>
        {sub && <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed faint">{sub}</p>}
      </div>
      {aside}
    </div>
  )
}

export function ResultPanel({ result }) {
  const { t, lang } = useLang()
  const [openId, setOpenId] = useState(result.indicators[0]?.id ?? null)
  const [copied, setCopied] = useState(false)
  const actions = deriveActions(result)

  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(id)
  }, [copied])

  const focusFinding = (ruleId) => {
    setOpenId(ruleId)
    document.getElementById(`finding-${ruleId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }

  const copySummary = async () => {
    const lines = [
      `ClickWise — ${t.bands[result.band].label} (${result.score}/100)`,
      '',
      `${t.analyze.whyTitle}:`,
      ...result.indicators.map((i) => `• ${t.rules[i.id]?.title ?? i.id}`),
      '',
      `${t.analyze.avoidTitle}:`,
      ...actions.avoid.map((k) => `• ${t.actions[k]}`),
      '',
      `${t.analyze.doTitle}:`,
      ...actions.doNow.map((k) => `• ${t.actions[k]}`),
    ]
    try {
      await navigator.clipboard.writeText(lines.join('\n'))
      setCopied(true)
    } catch {
      /* clipboard can be unavailable; the button simply does not confirm */
    }
  }

  const showCritical = result.criticalIds.length > 0
  const showClean = result.indicators.length === 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.22, 0.61, 0.36, 1] }}
      className="space-y-4"
    >
      {/* ---------------------------------------------------------- verdict */}
      <Card className="relative overflow-hidden">
        <div className="flex flex-col items-center gap-8 sm:flex-row sm:items-center sm:gap-10">
          <RiskDial score={result.score} band={result.band} />

          <div className="min-w-0 flex-1">
            <p className="eyebrow">
              <span className="h-1 w-1 rounded-full bg-mint-400" />
              {t.analyze.resultEyebrow}
            </p>
            <h2 className="mt-3 font-display text-[1.45rem] font-bold leading-tight ink-strong sm:text-[1.7rem]">
              {showClean ? t.analyze.cleanTitle : t.bands[result.band].label}
            </h2>
            <p className="mt-2.5 max-w-lg text-[13.5px] leading-relaxed dim">
              {showClean ? t.analyze.cleanBody : t.bands[result.band].desc}
            </p>

            <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
              {[
                { label: t.analyze.indicatorsFound, value: result.stats.indicators },
                { label: t.analyze.linksTitle, value: result.stats.links },
                { label: t.analyze.chars, value: result.stats.characters },
                { label: t.analyze.scoreLabel, value: `${result.score}` },
              ].map((s) => (
                <div key={s.label}>
                  <dd className="font-display text-xl font-bold tabular-nums ink-strong">{s.value}</dd>
                  <dt className="mt-0.5 text-[11px] leading-tight faint">{s.label}</dt>
                </div>
              ))}
            </dl>

            <div className="mt-6 flex flex-wrap gap-2.5">
              <Button variant="ghost" size="sm" onClick={copySummary}>
                {copied ? <Check size={14} strokeWidth={2.6} className="text-mint-400" /> : <Copy size={14} strokeWidth={2.2} />}
                {copied ? t.common.copied : t.analyze.copyReport}
              </Button>
              <span className="inline-flex items-center gap-2 rounded-full border hairline layer-2 px-3 py-1.5 text-[11.5px] faint">
                <Cpu size={12} strokeWidth={2.2} />
                {`${t.analyze.engineNote} — ${RULES.length} ${t.analyze.engineDetail}`}
              </span>
            </div>
          </div>
        </div>
      </Card>

      {/* --------------------------------------------------- critical banner */}
      {showCritical && (
        <motion.div
          initial={{ opacity: 0, scale: 0.99 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, delay: 0.1 }}
          role="alert"
          className="relative overflow-hidden rounded-2xl border border-danger-400/35 bg-danger-500/[0.09] p-5 sm:p-6"
        >
          <div
            className="pointer-events-none absolute inset-0 opacity-50"
            style={{ background: 'radial-gradient(70% 100% at 0% 0%, rgba(242,85,90,0.22), transparent 70%)' }}
            aria-hidden="true"
          />
          <div className="relative flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-danger-500/18">
              <Siren size={19} className="text-danger-400" strokeWidth={2.2} />
            </span>
            <div>
              <h3 className="font-display text-[15px] font-bold leading-snug text-danger-400 sm:text-base">
                {t.analyze.criticalTitle}
              </h3>
              <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed ink">{t.analyze.criticalBody}</p>
            </div>
          </div>
        </motion.div>
      )}

      {/* ----------------------------------------------- annotated message */}
      <Card>
        <CardTitle icon={FileSearch} title={t.analyze.highlightTitle} sub={t.analyze.highlightSub} />
        <div className="mt-5 rounded-2xl border hairline bg-[var(--bg)]/50 p-4 sm:p-5">
          <HighlightedMessage segments={result.segments} onSelect={focusFinding} activeId={openId} />
        </div>
        <div className="mt-4">
          <HighlightLegend />
        </div>
      </Card>

      {/* ------------------------------------------------------- the reasons */}
      {result.indicators.length > 0 && (
        <Card>
          <CardTitle icon={ListChecks} title={t.analyze.whyTitle} sub={t.analyze.whySub} />
          <div className="mt-2">
            <IndicatorList indicators={result.indicators} openId={openId} setOpenId={setOpenId} />
          </div>
        </Card>
      )}

      {/* --------------------------------------------- suppressed findings */}
      {result.suppressed?.length > 0 && (
        <Card>
          <CardTitle
            icon={CircleSlash}
            title={t.analyze.framesTitle}
            sub={t.analyze.framesSub}
          />
          <div className="mt-5">
            <SuppressedList suppressed={result.suppressed} />
          </div>
        </Card>
      )}

      {/* ------------------------------------------------------------- links */}
      <Card>
        <CardTitle icon={Link2} title={t.analyze.linksTitle} sub={t.analyze.linksSub} />
        <div className="mt-5">
          <LinkList links={result.links} />
        </div>
      </Card>

      {/* ----------------------------------------------------------- actions */}
      <Card>
        <CardTitle icon={Ban} title={t.analyze.actionsTitle} />
        <div className="mt-5">
          <ActionPanel actions={actions} />
        </div>
      </Card>

      {/* ------------------------------------------------- AI second opinion */}

      {/* ------------------------------------------------- how the score works */}
      <details className="group surface overflow-hidden">
        <summary className="flex cursor-pointer list-none items-center gap-2.5 p-5 text-[13.5px] font-semibold dim transition hover:text-white">
          <Gauge size={15} className="text-mint-400" strokeWidth={2.3} />
          {t.analyze.scoreExplain}
          <Info size={13} className="ml-auto faint transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t hairline p-5 pt-4">
          <p className="max-w-3xl text-[13px] leading-relaxed dim">{t.analyze.scoreExplainBody}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {result.indicators.map((ind) => (
              <span
                key={ind.id}
                className="rounded-full border hairline layer-2 px-2.5 py-1 font-mono text-[11px] dim"
              >
                {t.rules[ind.id]?.title ?? ind.id} +{Math.round(ind.points)}
              </span>
            ))}
            {result.capped && (
              <span className="rounded-full border border-mint-400/25 bg-mint-500/[0.08] px-2.5 py-1 font-mono text-[11px] text-mint-300">
                capped → 55
              </span>
            )}
          </div>
        </div>
      </details>

      {/* -------------------------------------------------------- disclaimer */}
      <p className="flex items-start gap-2.5 px-1 text-[11.5px] leading-relaxed faint" lang={lang}>
        <ShieldCheck size={13} className="mt-0.5 shrink-0" strokeWidth={2.2} />
        {t.footer.disclaimer}
      </p>
    </motion.div>
  )
}
