import { Ban, CheckCheck } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'

/**
 * Error prevention in HCI terms: the "never do this" column is placed first and
 * styled with the strongest contrast, because that is the decision that matters.
 */
export function ActionPanel({ actions }) {
  const { t } = useLang()

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="rounded-2xl border border-danger-400/20 bg-danger-500/[0.055] p-5">
        <h4 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em] text-danger-400">
          <Ban size={14} strokeWidth={2.5} />
          {t.analyze.avoidTitle}
        </h4>
        <ul className="mt-4 space-y-3">
          {actions.avoid.map((key) => (
            <li key={key} className="flex gap-2.5 text-[13.5px] leading-relaxed ink">
              <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-danger-400" aria-hidden="true" />
              {t.actions[key]}
            </li>
          ))}
        </ul>
      </div>

      <div className="rounded-2xl border border-mint-400/20 bg-mint-500/[0.05] p-5">
        <h4 className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em] text-mint-300">
          <CheckCheck size={14} strokeWidth={2.5} />
          {t.analyze.doTitle}
        </h4>
        <ul className="mt-4 space-y-3">
          {actions.doNow.map((key) => (
            <li key={key} className="flex gap-2.5 text-[13.5px] leading-relaxed ink">
              <span className="mt-[9px] h-1 w-1 shrink-0 rounded-full bg-mint-400" aria-hidden="true" />
              {t.actions[key]}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
