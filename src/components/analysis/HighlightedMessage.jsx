import { useLang } from '../../i18n/LanguageContext.jsx'

const CATEGORY_MARK = {
  credentials: 'bg-danger-500/[0.16] text-danger-400 decoration-danger-500/55',
  money: 'bg-danger-500/[0.16] text-danger-400 decoration-danger-500/55',
  access: 'bg-danger-500/[0.16] text-danger-400 decoration-danger-500/55',
  pressure: 'bg-caution-500/[0.16] text-caution-400 decoration-caution-500/55',
  bait: 'bg-caution-500/[0.16] text-caution-400 decoration-caution-500/55',
  identity: 'bg-caution-500/[0.16] text-caution-400 decoration-caution-500/55',
  style: 'layer-3 ink decoration-[var(--edge-strong)]',
  link: 'bg-caution-500/[0.16] text-caution-400 decoration-caution-500/55',
}

const SAFE_MARK = 'bg-mint-500/[0.13] text-mint-300 decoration-mint-400/45'

/** A phrase the context analysis ruled out — shown, but visibly set aside. */
const SUPPRESSED_MARK =
  'layer-2 faint line-through decoration-[var(--edge-strong)]'

/**
 * Renders the original message with every matched span marked in place.
 * Links are intentionally rendered as text, never as anchors — an analysed
 * message must never be one tap away from the page it is warning about.
 */
export function HighlightedMessage({ segments, onSelect, activeId }) {
  const { t } = useLang()

  return (
    <p className="whitespace-pre-wrap break-words text-[14.5px] leading-[1.95] ink">
      {segments.map((seg, i) => {
        if (seg.type === 'text') return <span key={i}>{seg.value}</span>
        const safe = seg.ruleId === 'knownLink'
        const ruledOut = seg.frame === 'prohibition'
        const style = ruledOut
          ? SUPPRESSED_MARK
          : safe
            ? SAFE_MARK
            : CATEGORY_MARK[seg.category] ?? CATEGORY_MARK.style
        const rule = t.rules[seg.ruleId]
        return (
          <button
            key={i}
            type="button"
            onClick={() => onSelect?.(seg.ruleId)}
            title={rule?.title}
            className={`rounded px-1 py-0.5 text-left underline decoration-wavy decoration-1 underline-offset-[4px] transition-all hover:brightness-125 ${style} ${
              activeId === seg.ruleId ? 'ring-1 ring-[var(--edge-strong)]' : ''
            }`}
          >
            {seg.value}
          </button>
        )
      })}
    </p>
  )
}

export function HighlightLegend() {
  const { t } = useLang()
  const items = [
    { label: t.categories.credentials, cls: 'bg-danger-500/50' },
    { label: t.categories.pressure, cls: 'bg-caution-500/50' },
    { label: t.linkReasons.recognised, cls: 'bg-mint-500/50' },
  ]
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <span className="text-[11px] font-semibold uppercase tracking-[0.14em] faint">{t.analyze.legend}</span>
      {items.map((it) => (
        <span key={it.label} className="flex items-center gap-2 text-[12px] dim">
          <span className={`h-2 w-4 rounded-sm ${it.cls}`} />
          {it.label}
        </span>
      ))}
    </div>
  )
}
