import { AlertTriangle, CloudOff, RefreshCw } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { isTransient } from '../../engine/aiAnalysis.js'
import { Button } from '../ui/Button.jsx'

/**
 * What the user sees when the AI did not produce a verdict.
 *
 * The single most important property of this component: it says so. The local
 * analysis still appears beneath it, clearly labelled as local. The app never
 * presents rule output as though an AI had reasoned about the message, and it
 * never invents a verdict to fill the space.
 */
export function AiFailureNotice({ reason, detail, onRetry, busy }) {
  const { t } = useLang()
  const copy = t.analyze.ai
  const message = copy.errors[reason] ?? copy.errors.generic

  return (
    <div className="surface border-caution-400/20 p-5" role="alert">
      <h3 className="flex items-center gap-2 font-display text-[14.5px] font-bold text-caution-400">
        <AlertTriangle size={15} strokeWidth={2.3} />
        {copy.failTitle}
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed ink">{message}</p>
      {detail && <p className="mt-1.5 text-[12px] leading-relaxed faint">{detail}</p>}
      <p className="mt-3 text-[12.5px] leading-relaxed dim">{copy.failBody}</p>

      {isTransient(reason) && (
        <Button onClick={onRetry} disabled={busy} variant="ghost" size="sm" className="mt-4">
          <RefreshCw size={13} strokeWidth={2.3} className={busy ? 'animate-spin' : ''} />
          {copy.retry}
        </Button>
      )}
    </div>
  )
}

/** Shown when the build has no AI endpoint at all — a configuration fact, not an error. */
export function AiNotConfiguredNotice() {
  const { t } = useLang()
  const copy = t.analyze.ai
  return (
    <div className="surface p-5">
      <h3 className="flex items-center gap-2 font-display text-[14.5px] font-bold ink-strong">
        <CloudOff size={15} className="faint" strokeWidth={2.2} />
        {copy.notConfiguredTitle}
      </h3>
      <p className="mt-2 text-[13px] leading-relaxed dim">{copy.notConfiguredBody}</p>
    </div>
  )
}

/** The banner above local results, so their provenance is never ambiguous. */
export function LocalOnlyBanner() {
  const { t } = useLang()
  const copy = t.analyze.ai
  return (
    <div className="rounded-xl border hairline layer-1 px-4 py-3">
      <p className="text-[12px] font-bold uppercase tracking-[0.1em] dim">{copy.fallbackTitle}</p>
      <p className="mt-1 text-[12.5px] leading-relaxed faint">{copy.fallbackBody}</p>
    </div>
  )
}
