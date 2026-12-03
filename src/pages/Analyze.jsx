import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Eraser,
  Inbox,
  Lightbulb,
  BrainCircuit,
  RotateCcw,
  ScanLine,
  Sparkles,
} from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { analyseMessage } from '../engine/detectionEngine.js'
import { aiStatus, analyseWithAI } from '../engine/aiAnalysis.js'
import { analyseLocally } from '../engine/nlp/localModel.js'
import { SAMPLES } from '../data/samples.js'
import { Button } from '../components/ui/Button.jsx'
import { Eyebrow, Heading, Lede } from '../components/ui/Section.jsx'
import { AnalyzingState } from '../components/analysis/AnalyzingState.jsx'
import { ResultPanel } from '../components/analysis/ResultPanel.jsx'
import { AiResultPanel } from '../components/analysis/AiResultPanel.jsx'
import {
  AiFailureNotice,
  AiNotConfiguredNotice,
  LocalOnlyBanner,
} from '../components/analysis/AiNotice.jsx'
import { BAND_TOKENS } from '../components/analysis/bandTokens.js'

const MAX = 5000
/** Long enough to read the staged feedback, short enough not to feel padded. */
const ANALYSIS_MS = 1150

const AI = aiStatus()

export function Analyze({ prefill, onConsumePrefill }) {
  const { t, pick, lang } = useLang()
  const [text, setText] = useState('')
  const [phase, setPhase] = useState('idle') // idle | running | done | error
  const [result, setResult] = useState(null)
  /** idle | running | ok | failed — tracked separately so a local result can stand alone. */
  const [ai, setAi] = useState({ status: 'idle', verdict: null, reason: null, detail: null })
  const [analysed, setAnalysed] = useState('')
  const timer = useRef(null)
  const abort = useRef(null)
  const resultsRef = useRef(null)
  const textareaRef = useRef(null)

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      abort.current?.abort()
    },
    [],
  )

  // A message handed over from the Learn section is analysed immediately.
  useEffect(() => {
    if (!prefill) return
    setText(prefill)
    onConsumePrefill?.()
    run(prefill)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefill])

  /**
   * Ask the AI about `input`. Separate from `run` so the retry button can
   * re-ask without re-running everything, and so a failure here can never
   * discard the local result that is already on screen.
   */
  const askAi = async (input) => {
    abort.current?.abort()
    const controller = new AbortController()
    abort.current = controller

    setAi({ status: 'running', verdict: null, reason: null, detail: null })
    const outcome = await analyseWithAI(input, { signal: controller.signal, language: lang })
    if (controller.signal.aborted) return

    if (outcome.ok) {
      setAi({ status: 'ok', verdict: outcome.verdict, reason: null, detail: null })
      return
    }
    // A remote failure is not the end of the analysis: the local model gives a
    // real verdict with no network at all. The notice above it still names the
    // remote failure, so the user knows which one answered.
    setAi({
      status: 'local',
      verdict: analyseLocally(input),
      reason: outcome.reason,
      detail: outcome.detail ?? null,
    })
  }

  const run = (value = text) => {
    const input = value.slice(0, MAX)
    clearTimeout(timer.current)
    abort.current?.abort()
    setPhase('running')
    setResult(null)
    setAnalysed(input)
    setAi({ status: AI.configured ? 'running' : 'idle', verdict: null, reason: null, detail: null })

    // The local checks are instant. The short delay exists so the staged
    // feedback can be read, not to simulate work that is not happening.
    timer.current = setTimeout(() => {
      let local = null
      try {
        local = analyseMessage(input)
        setResult(local)
        setPhase('done')
        if (window.innerWidth < 1024) {
          requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
        }
      } catch {
        setPhase('error')
        return
      }
      if (local.tooShort || local.empty) return
      // Nothing is sent for a message the local pass rejected as unanalysable.
      if (AI.configured) askAi(input)
      // With no remote service, the local model IS the analyser. It runs in the
      // browser, costs nothing and needs no key.
      else setAi({ status: 'local', verdict: analyseLocally(input), reason: null, detail: null })
    }, ANALYSIS_MS)
  }

  const reset = () => {
    clearTimeout(timer.current)
    abort.current?.abort()
    setText('')
    setResult(null)
    setAnalysed('')
    setAi({ status: 'idle', verdict: null, reason: null, detail: null })
    setPhase('idle')
    textareaRef.current?.focus()
  }

  const loadSample = (sample) => {
    setText(sample.body)
    run(sample.body)
  }

  // Sample risk badges come from the engine itself, so a badge can never drift
  // away from what the analyzer actually reports for that message.
  const sampleBands = useMemo(
    () => Object.fromEntries(SAMPLES.map((s) => [s.id, analyseMessage(s.body).band])),
    [],
  )

  const count = text.length
  const nearLimit = count > MAX * 0.9
  const canAnalyze = text.trim().length > 0 && phase !== 'running'

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <header className="max-w-3xl">
        <Eyebrow icon={ScanLine}>{t.analyze.eyebrow}</Eyebrow>
        <Heading as="h1">{t.analyze.title}</Heading>
        <Lede>{AI.configured ? t.analyze.subAi : t.analyze.sub}</Lede>
      </header>

      <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
        {/* ------------------------------------------------------ input side */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="surface-raised overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b hairline px-5 py-3.5">
              <label htmlFor="cw-message" className="text-[12px] font-semibold uppercase tracking-[0.13em] dim">
                {t.analyze.label}
              </label>
              <span
                className={`font-mono text-[11px] tabular-nums ${nearLimit ? 'text-caution-400' : 'faint'}`}
                aria-live="polite"
              >
                {count.toLocaleString()} / {MAX.toLocaleString()}
              </span>
            </div>

            <textarea
              id="cw-message"
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value.slice(0, MAX))}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && canAnalyze) run()
              }}
              placeholder={t.analyze.placeholder}
              rows={9}
              spellCheck="false"
              aria-describedby="cw-message-hint"
              className="block w-full resize-y border-0 bg-transparent px-5 py-5 text-[14px] leading-[1.75] ink placeholder:faint focus:outline-none focus-visible:outline-none"
            />

            {nearLimit && (
              <p className="flex items-center gap-1.5 px-5 pb-2 text-[11.5px] text-caution-400">
                <AlertTriangle size={11} strokeWidth={2.3} />
                {t.analyze.tooLong}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 border-t hairline px-5 py-4">
              <Button onClick={() => run()} disabled={!canAnalyze} variant="mint" size="md" className="flex-1 sm:flex-none">
                <ScanLine size={16} strokeWidth={2.3} />
                {phase === 'running' ? `${t.analyze.analyzing}…` : t.analyze.analyze}
              </Button>
              <Button onClick={() => setText('')} disabled={!text} variant="ghost" size="md">
                <Eraser size={15} strokeWidth={2.2} />
                {t.analyze.clear}
              </Button>
              {phase !== 'idle' && (
                <Button onClick={reset} variant="quiet" size="md">
                  <RotateCcw size={15} strokeWidth={2.2} />
                  {t.analyze.reset}
                </Button>
              )}
            </div>
          </div>

          <p id="cw-message-hint" className="px-1 text-[11.5px] leading-relaxed faint">
            {AI.configured ? t.hero.noteAi : t.hero.note}
          </p>

          {/* examples */}
          <div className="surface p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold ink-strong">
              <Sparkles size={14} className="text-mint-400" strokeWidth={2.3} />
              {t.analyze.examplesTitle}
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed faint">{t.analyze.examplesSub}</p>
            <ul className="mt-4 space-y-2">
              {SAMPLES.map((sample) => {
                const band = sampleBands[sample.id]
                const tokens = BAND_TOKENS[band]
                return (
                  <li key={sample.id}>
                    <button
                      type="button"
                      onClick={() => loadSample(sample)}
                      className="card-hover flex w-full items-center gap-3 rounded-xl border hairline layer-1 px-3.5 py-3 text-left"
                    >
                      <span className="min-w-0 flex-1 truncate text-[13px] font-medium ink">
                        {pick(sample.label)}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${tokens.chip}`}
                      >
                        {t.bands[band].short}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        {/* ----------------------------------------------------- result side */}
        <div ref={resultsRef} className="min-w-0 scroll-mt-24">
          <AnimatePresence mode="wait">
            {phase === 'idle' && <EmptyState key="idle" />}
            {phase === 'running' && (
              <motion.div key="running" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <AnalyzingState />
              </motion.div>
            )}
            {phase === 'error' && <ErrorState key="error" onRetry={() => run()} />}
            {phase === 'done' && result?.tooShort && <TooShortState key="short" />}
            {phase === 'done' && result && !result.tooShort && !result.empty && (
              <motion.div
                key={result.analysedAt}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="space-y-4"
              >
                {/* The AI is the analyst. While it is still reading, the local
                    result is held back rather than shown and then replaced —
                    a verdict that changes under the user is worse than a wait. */}
                {ai.status === 'running' && <AiThinking />}

                {(ai.status === 'ok' || ai.status === 'local') && ai.verdict && (
                  <>
                    {/* When the remote service was tried and failed, say so
                        above the verdict the local model produced. The user
                        must always know which analyser answered. */}
                    {ai.status === 'local' && ai.reason && (
                      <AiFailureNotice
                        reason={ai.reason}
                        detail={ai.detail}
                        onRetry={() => askAi(analysed)}
                        busy={false}
                      />
                    )}
                    <AiResultPanel
                      verdict={ai.verdict}
                      ruleResult={result}
                      message={analysed}
                      onRerun={() => (AI.configured ? askAi(analysed) : setAi({ ...ai, verdict: analyseLocally(analysed) }))}
                      busy={false}
                    />
                  </>
                )}

                {ai.status !== 'running' && ai.status !== 'ok' && ai.status !== 'local' && (
                  <>
                    <AiNotConfiguredNotice />
                    <LocalOnlyBanner />
                    <ResultPanel result={result} />
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

/**
 * Shown while the request is in flight. The stages describe what the analysis
 * is actually doing; they advance on a timer because the API returns one
 * answer rather than progress, and the component says nothing it cannot know.
 */
function AiThinking() {
  const { t } = useLang()
  const copy = t.analyze.ai
  const [stage, setStage] = useState(0)

  useEffect(() => {
    if (stage >= copy.stages.length - 1) return
    const id = setTimeout(() => setStage((s) => s + 1), 2200)
    return () => clearTimeout(id)
  }, [stage, copy.stages.length])

  return (
    <div className="surface flex min-h-[22rem] flex-col items-center justify-center p-8" aria-busy="true" aria-live="polite">
      <div className="relative flex h-20 w-20 items-center justify-center">
        <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-mint-400/35" />
        <span className="absolute h-14 w-14 rounded-full border border-mint-400/25" />
        <BrainCircuit size={22} className="text-mint-400" strokeWidth={2.1} />
      </div>
      <p className="mt-8 font-display text-[15px] font-semibold ink-strong">{copy.primary}…</p>
      <p className="mt-2 max-w-xs text-center text-[12.5px] leading-relaxed faint">{copy.stages[stage]}</p>
      <div className="mt-6 flex gap-1.5" aria-hidden="true">
        {copy.stages.map((label, i) => (
          <span
            key={label}
            className={`h-1 rounded-full transition-all duration-500 ${
              i <= stage ? 'w-7 bg-mint-400/70' : 'w-4 layer-3'
            }`}
          />
        ))}
      </div>
    </div>
  )
}

function Shell({ children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.3 }}
      className="surface flex min-h-[26rem] flex-col items-center justify-center p-8 text-center"
    >
      {children}
    </motion.div>
  )
}

function EmptyState() {
  const { t } = useLang()
  return (
    <Shell>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border hairline layer-2">
        <Inbox size={22} className="faint" strokeWidth={1.9} />
      </span>
      <h2 className="mt-6 font-display text-base font-bold ink-strong">{t.analyze.emptyTitle}</h2>
      <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed dim">{t.analyze.emptyBody}</p>
      <p className="mt-6 flex items-center gap-2 rounded-full border hairline layer-1 px-3.5 py-2 text-[11.5px] faint">
        <Lightbulb size={12} className="text-mint-400" strokeWidth={2.2} />
        {t.analyze.emptyHint}
      </p>
    </Shell>
  )
}

function TooShortState() {
  const { t } = useLang()
  return (
    <Shell>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-caution-400/25 bg-caution-500/[0.08]">
        <AlertTriangle size={22} className="text-caution-400" strokeWidth={2} />
      </span>
      <h2 className="mt-6 font-display text-base font-bold ink-strong">{t.analyze.tooShortTitle}</h2>
      <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed dim">{t.analyze.tooShortBody}</p>
    </Shell>
  )
}

function ErrorState({ onRetry }) {
  const { t } = useLang()
  return (
    <Shell>
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border border-danger-400/25 bg-danger-500/[0.08]">
        <AlertTriangle size={22} className="text-danger-400" strokeWidth={2} />
      </span>
      <h2 className="mt-6 font-display text-base font-bold ink-strong">{t.analyze.errorTitle}</h2>
      <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed dim">{t.analyze.errorBody}</p>
      <Button onClick={onRetry} variant="ghost" size="sm" className="mt-6">
        <RotateCcw size={14} strokeWidth={2.2} />
        {t.analyze.retry}
      </Button>
    </Shell>
  )
}
