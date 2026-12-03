import { Link2, ShieldCheck, TriangleAlert } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'

/** Link findings. Rendered as inert text — never as a clickable anchor. */
export function LinkList({ links }) {
  const { t } = useLang()

  if (!links.length) {
    return <p className="text-[13px] dim">{t.analyze.noLinks}</p>
  }

  return (
    <ul className="space-y-3">
      {links.map((link, i) => {
        const safe = link.safe
        return (
          <li
            key={i}
            className={`rounded-2xl border p-4 ${
              safe ? 'border-mint-400/20 bg-mint-500/[0.05]' : 'border-caution-400/20 bg-caution-500/[0.05]'
            }`}
          >
            <div className="flex items-start gap-3">
              <span
                className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                  safe ? 'bg-mint-500/12 text-mint-400' : 'bg-caution-500/12 text-caution-400'
                }`}
              >
                {safe ? <ShieldCheck size={14} strokeWidth={2.2} /> : <TriangleAlert size={14} strokeWidth={2.2} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="break-all font-mono text-[12.5px] ink">{link.raw}</p>
                <p className="mt-1 flex items-center gap-1.5 text-[11.5px] faint">
                  <Link2 size={11} strokeWidth={2.2} />
                  <span className="break-all">{link.host}</span>
                </p>
                <ul className="mt-2.5 space-y-1.5">
                  {link.reasons.map((reason) => (
                    <li
                      key={reason}
                      className={`text-[12.5px] leading-snug ${safe ? 'text-mint-300/90' : 'text-caution-400/95'}`}
                    >
                      {reason === 'recognised' ? t.analyze.safeLink : t.linkReasons[reason]}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
