import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertTriangle,
  Ban,
  BrainCircuit,
  ChevronDown,
  CircleHelp,
  Cpu,
  Crosshair,
  FileSearch,
  Gauge,
  Info,
  RefreshCw,
  ShieldCheck,
  Siren,
  Target,
  TrendingDown,
} from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { segmentMessage } from '../../engine/aiHighlight.js'
import { compareVerdicts } from '../../engine/aiAnalysis.js'
import { RiskDial } from './RiskDial.jsx'
import { LinkList } from './LinkList.jsx'
import { BAND_TOKENS } from './bandTokens.js'

/* ------------------------------------------------------------- primitives */

function Card({ children, className = '' }) {
  return <div className={`surface p-5 sm:p-6 ${className}`}>{children}</div>
}

function CardTitle({ icon: Icon, title, sub, tone = 'text-mint-400' }) {
  return (
    <div>
      <h3 className="flex items-center gap-2 font-display text-[15px] font-bold ink-strong">
        <Icon size={15} className={tone} strokeWidth={2.3} />
        {title}
      </h3>
      {sub && <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed faint">{sub}</p>}
    </div>
  )
}

/** Severity colours for an evidence span, matching the warning-sign list. */
const SEVERITY_MARK = {
  high: 'bg-danger-500/[0.16] text-danger-400 decoration-danger-500/55',
  medium: 'bg-caution-500/[0.16] text-caution-400 decoration-caution-500/55',
  low: 'layer-3 ink decoration-[var(--edge-strong)]',
}

const SEVERITY_DOT = {
  high: 'bg-danger-400',
  medium: 'bg-caution-400',
  low: 'bg-[var(--text-faint)]',
}

/* ---------------------------------------------------------------- message */

/**
 * The original message with the AI's own quotes marked in place.
 *
 * Links are rendered as plain text, never as anchors. A user studying a live
 * phishing message must never be one tap away from the page it warns about.
 */
function AiMessage({ message, spans, activeIndex, onSelect }) {
  // Defensive: a verdict missing `spans` must degrade to plain text, not blank
  // the page. Two separate white screens in this project started exactly here.
  const segments = segmentMessage(message ?? '', Array.isArray(spans) ? spans : [])
  return (
    <p className="mt-4 whitespace-pre-wrap break-words text-[14.5px] leading-[1.95] ink">
      {segments.map((seg, i) =>
        seg.marked ? (
          <button
            key={i}
            type="button"
            onClick={() => onSelect(seg.index)}
            className={`rounded px-1 py-0.5 text-left underline decoration-wavy decoration-1 underline-offset-[4px] transition-all hover:brightness-125 ${
              SEVERITY_MARK[seg.severity] ?? SEVERITY_MARK.low
            } ${activeIndex === seg.index ? 'ring-1 ring-[var(--edge-strong)]' : ''}`}
          >
            {seg.text}
          </button>
        ) : (
          <span key={i}>{seg.text}</span>
        ),
      )}
    </p>
  )
}

/* ------------------------------------------------------------------ panel */

export function AiResultPanel({ verdict, ruleResult, message, onRerun, busy }) {
  const { t } = useLang()
  const copy = t.analyze.ai
  const tokens = BAND_TOKENS[verdict.band]
  const BandIcon = tokens.icon
  const [openSign, setOpenSign] = useState(0)

  const agreement = compareVerdicts(ruleResult, verdict)
  const hasUnlocated = verdict.indicators.some((i) => i.quote && !i.located)

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="space-y-4"
    >
      {/* Which analyser produced this, and what that means for privacy. The
          user should never have to guess whether their message left the device. */}
      {verdict.local && (
        <div className="rounded-xl border border-mint-400/20 bg-mint-500/[0.05] px-4 py-3.5">
          <p className="flex items-center gap-2 text-[13px] font-bold text-mint-300">
            <Cpu size={14} strokeWidth={2.4} />
            {copy.localTitle}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed dim">{copy.localBody}</p>
        </div>
      )}

      {/* A stub answers every message identically. Say so loudly, at the top,
          before the user reads a word of the verdict as if it were about them. */}
      {verdict.stub && (
        <div className="rounded-xl border border-caution-400/35 bg-caution-500/[0.1] px-4 py-3.5" role="alert">
          <p className="flex items-center gap-2 text-[13px] font-bold text-caution-400">
            <AlertTriangle size={14} strokeWidth={2.4} />
            {copy.stubTitle}
          </p>
          <p className="mt-1.5 text-[12.5px] leading-relaxed ink">{copy.stubBody}</p>
        </div>
      )}

      {/* ------------------------------------------------------- the verdict */}
      <Card className={verdict.band === 'critical' ? 'ring-1 ring-critical-400/25' : ''}>
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="shrink-0">
            <RiskDial score={verdict.score} band={verdict.band} bare />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-left">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-mint-400/25 bg-mint-500/[0.08] px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-mint-300">
              {verdict.local ? <Cpu size={11} strokeWidth={2.4} /> : <BrainCircuit size={11} strokeWidth={2.4} />}
              {verdict.local ? copy.localPrimary : copy.primary}
            </span>

            <h2 className={`mt-3 flex items-center justify-center gap-2 font-display text-xl font-bold sm:justify-start ${tokens.text}`}>
              <BandIcon size={19} strokeWidth={2.3} />
              {t.bands[verdict.band].label}
            </h2>

            <p className="mt-2 text-[12.5px] leading-relaxed faint">{t.bands[verdict.band].desc}</p>
            <p className="mt-4 text-[14px] leading-relaxed ink">{verdict.summary}</p>

            {/* What it asks — the question the whole analysis turns on. */}
            <div className="mt-5 rounded-xl border hairline layer-1 p-4 text-left">
              <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] dim">
                <Target size={12} className="text-mint-400" strokeWidth={2.4} />
                {copy.request}
              </h3>
              <p className="mt-2 text-[14px] font-medium leading-relaxed ink-strong">{verdict.request}</p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <span
                className="inline-flex items-center gap-1.5 rounded-full border hairline layer-1 px-2.5 py-1 text-[11px] faint"
                title={copy.confidenceNote}
              >
                <Gauge size={11} strokeWidth={2.3} />
                {copy.confidenceLabel}: <span className="font-semibold ink">{copy.confidence[verdict.confidence]}</span>
              </span>
              {verdict.cached && (
                <span className="rounded-full border hairline layer-1 px-2.5 py-1 text-[11px] faint">
                  {copy.cached}
                </span>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* ---------------------------------------------------- the evidence */}
      <Card>
        <CardTitle icon={FileSearch} title={copy.highlightTitle} sub={copy.highlightSub} />
        <AiMessage message={message} spans={verdict.spans} activeIndex={openSign} onSelect={setOpenSign} />
        {hasUnlocated && (
          <p className="mt-4 flex items-start gap-2 rounded-lg border hairline layer-1 px-3 py-2.5 text-[11.5px] leading-relaxed faint">
            <Info size={12} className="mt-0.5 shrink-0" strokeWidth={2.2} />
            {copy.unlocated}
          </p>
        )}
      </Card>

      {/* --------------------------------------------------- the techniques */}
      {verdict.techniques.length > 0 && (
        <Card>
          <CardTitle icon={Crosshair} title={copy.techniquesTitle} sub={copy.techniquesSub} tone="text-danger-400" />
          <ul className="mt-4 space-y-2.5">
            {verdict.techniques.map((technique) => (
              <li key={technique.id} className="rounded-xl border hairline layer-1 p-3.5">
                <h4 className="text-[13px] font-bold ink-strong">
                  {copy.techniqueNames[technique.id] ?? copy.techniqueNames.other}
                </h4>
                <p className="mt-1.5 text-[12.5px] leading-relaxed dim">{technique.detail}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* -------------------------------------------------- the warning signs */}
      <Card>
        <CardTitle icon={Siren} title={copy.signsTitle} sub={copy.signsSub} tone="text-caution-400" />
        {verdict.indicators.length === 0 ? (
          <p className="mt-4 flex items-center gap-2 rounded-xl border border-mint-400/20 bg-mint-500/[0.06] px-3.5 py-3 text-[13px] text-mint-300">
            <ShieldCheck size={14} strokeWidth={2.3} />
            {copy.noSigns}
          </p>
        ) : (
          <ul className="mt-4 space-y-2">
            {verdict.indicators.map((indicator, index) => {
              const open = openSign === index
              return (
                <li key={index} className="overflow-hidden rounded-xl border hairline layer-1">
                  <button
                    type="button"
                    onClick={() => setOpenSign(open ? -1 : index)}
                    aria-expanded={open}
                    className="flex w-full items-center gap-3 px-3.5 py-3 text-left"
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY_DOT[indicator.severity]}`} />
                    <span className="min-w-0 flex-1 text-[13px] font-semibold ink">{indicator.title}</span>
                    <ChevronDown
                      size={14}
                      strokeWidth={2.3}
                      className={`shrink-0 faint transition-transform ${open ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="border-t hairline px-3.5 py-3.5">
                      {indicator.quote && (
                        <p className="rounded-lg border hairline layer-sunk px-3 py-2 font-mono text-[11.5px] leading-relaxed ink">
                          “{indicator.quote}”
                        </p>
                      )}
                      <p className="mt-2.5 text-[12.5px] leading-relaxed dim">{indicator.detail}</p>
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Card>

      {/* -------------------------------------------------- the consequences */}
      {verdict.consequences.length > 0 && (
        <Card>
          <CardTitle
            icon={TrendingDown}
            title={copy.consequencesTitle}
            sub={copy.consequencesSub}
            tone="text-danger-400"
          />
          <ul className="mt-4 space-y-2">
            {verdict.consequences.map((line, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-danger-400/15 bg-danger-500/[0.05] px-3.5 py-3 text-[13px] leading-relaxed ink"
              >
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-danger-400" />
                {line}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* ------------------------------------------------------- the actions */}
      {(verdict.avoid.length > 0 || verdict.doNow.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {verdict.avoid.length > 0 && (
            <Card>
              <CardTitle icon={Ban} title={copy.avoidTitle} tone="text-danger-400" />
              <ul className="mt-4 space-y-2.5">
                {verdict.avoid.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed ink">
                    <Ban size={13} className="mt-0.5 shrink-0 text-danger-400" strokeWidth={2.3} />
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {verdict.doNow.length > 0 && (
            <Card>
              <CardTitle icon={ShieldCheck} title={copy.doNowTitle} />
              <ul className="mt-4 space-y-2.5">
                {verdict.doNow.map((line, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed ink">
                    <ShieldCheck size={13} className="mt-0.5 shrink-0 text-mint-400" strokeWidth={2.3} />
                    {line}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {/* ------------------------------------------------ independent checks */}
      {ruleResult && (
        <Card>
          <CardTitle icon={ShieldCheck} title={copy.crossTitle} sub={copy.crossSub} />
          {agreement && (
            <p
              className={`mt-4 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-[12.5px] leading-relaxed ${
                agreement.agree
                  ? 'border-mint-400/20 bg-mint-500/[0.06] text-mint-300'
                  : agreement.close
                    ? 'hairline layer-1 dim'
                    : 'border-caution-400/25 bg-caution-500/[0.07] text-caution-400'
              }`}
            >
              <Info size={13} className="mt-0.5 shrink-0" strokeWidth={2.3} />
              <span>
                {agreement.agree ? copy.agree : agreement.close ? copy.close : copy.diverge}
                {' — '}
                <span className="font-semibold">{t.bands[ruleResult.band].label}</span> ({ruleResult.score}/100)
              </span>
            </p>
          )}
          {ruleResult.links?.length > 0 && (
            <div className="mt-4">
              <LinkList links={ruleResult.links} />
            </div>
          )}
        </Card>
      )}

      {/* Why it is NOT dangerous. A Low verdict with no reasoning is just an
          assertion; these are the structural arguments behind it. */}
      {verdict.reassurances?.length > 0 && (
        <Card>
          <CardTitle icon={ShieldCheck} title={copy.whyLowTitle} sub={copy.whyLowSub} />
          <ul className="mt-4 space-y-2.5">
            {verdict.reassurances.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed ink">
                <ShieldCheck size={13} className="mt-0.5 shrink-0 text-mint-400" strokeWidth={2.3} />
                {line}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {/* --------------------------------------------------- the limitations */}
      <Card>
        <CardTitle icon={CircleHelp} title={copy.limitsTitle} sub={copy.limitsSub} tone="faint" />
        <p className="mt-3.5 text-[13px] leading-relaxed dim">{verdict.limitations}</p>
      </Card>

      {/* -------------------------------------------------------- the footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-1">
        <p className="text-[11.5px] faint">
          {copy.byLine} <span className="font-mono ink">{verdict.model || 'Claude'}</span>
        </p>
        <button
          type="button"
          onClick={onRerun}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-full border hairline layer-1 px-3 py-1.5 text-[11.5px] font-medium ink transition-colors hover:layer-3 disabled:opacity-40"
        >
          <RefreshCw size={11} strokeWidth={2.3} className={busy ? 'animate-spin' : ''} />
          {copy.rerun}
        </button>
      </div>
    </motion.div>
  )
}
