import { CircleSlash, MessageSquareQuote, Split } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'

const FRAME_ICON = {
  prohibition: CircleSlash,
  report: MessageSquareQuote,
  hypothetical: Split,
}

/**
 * Findings the matcher saw but the context analysis ruled out.
 *
 * Showing these is the point, not an implementation detail: a user who reads
 * "we saw 'share the OTP', but the word 'Never' in front of it makes this
 * advice" has learned something the verdict alone could not teach.
 */
export function SuppressedList({ suppressed }) {
  const { t } = useLang()
  if (!suppressed?.length) return null

  return (
    <ul className="space-y-2.5">
      {suppressed.map((ind) => {
        const Icon = FRAME_ICON[ind.frame] ?? CircleSlash
        const rule = t.rules[ind.id]
        const why = (t.analyze.frames[`${ind.frame}Why`] ?? '').replace('{cue}', ind.suppressedBy ?? '')
        return (
          <li
            key={ind.id}
            className="rounded-xl border hairline layer-1 p-4"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border hairline layer-2">
                <Icon size={13} className="faint" strokeWidth={2.1} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="text-[13.5px] font-semibold ink line-through decoration-white/25">
                    {rule?.title ?? ind.id}
                  </span>
                  <span className="rounded-full border hairline layer-2 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] dim">
                    {t.analyze.frames[ind.frame]}
                  </span>
                </p>
                <p className="mt-2 text-[12.5px] leading-relaxed faint">{why}</p>
                {ind.evidence?.length > 0 && (
                  <p className="mt-2.5 break-words font-mono text-[11.5px] faint">
                    “{ind.evidence[0]}”
                  </p>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
