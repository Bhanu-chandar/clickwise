import { useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Flag, Loader2, X } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { reportContent } from '../../services/community.js'
import { Button } from '../ui/Button.jsx'

const REASONS = ['spam', 'misleading', 'abusive', 'personal', 'other']

/** Flags content for a moderator. Nothing is deleted as a result of a report. */
export function ReportDialog({ target, onClose }) {
  const { t } = useLang()
  const { user } = useAuth()
  const [reason, setReason] = useState('misleading')
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    setBusy(true)
    try {
      await reportContent({ ...target, uid: user.uid, reason })
      setDone(true)
      setTimeout(onClose, 1500)
    } catch {
      setDone(true)
      setTimeout(onClose, 1500)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[88] flex items-end justify-center sm:items-center sm:p-6">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm"
      />
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label={t.feed.reportDialog.title}
        initial={{ opacity: 0, y: 32, scale: 0.99 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.26, ease: [0.22, 0.61, 0.36, 1] }}
        className="surface-raised relative w-full max-w-md overflow-hidden rounded-t-3xl p-6 sm:rounded-3xl"
      >
        {done ? (
          <div className="flex flex-col items-center py-6 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl border border-mint-400/25 bg-mint-500/[0.1]">
              <Check size={22} className="text-mint-300" strokeWidth={2.4} />
            </span>
            <p className="mt-5 text-[14px] font-semibold ink-strong">{t.feed.reportDialog.done}</p>
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.common.close}
              className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full border hairline layer-2 dim transition hover:layer-3"
            >
              <X size={14} />
            </button>

            <h2 className="flex items-center gap-2.5 pr-10 font-display text-[16px] font-bold ink-strong">
              <Flag size={16} className="text-caution-400" strokeWidth={2.2} />
              {t.feed.reportDialog.title}
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed dim">{t.feed.reportDialog.sub}</p>

            <fieldset className="mt-5">
              <legend className="text-[11px] font-bold uppercase tracking-[0.13em] faint">
                {t.feed.reportDialog.reasonLabel}
              </legend>
              <div className="mt-3 space-y-1.5">
                {REASONS.map((key) => (
                  <label
                    key={key}
                    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-[13px] transition ${
                      reason === key
                        ? 'border-[var(--edge-strong)] layer-3 text-white'
                        : 'hairline layer-1 dim hover:hairline'
                    }`}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={key}
                      checked={reason === key}
                      onChange={() => setReason(key)}
                      className="h-3.5 w-3.5 accent-mint-500"
                    />
                    {t.feed.reportDialog.reasons[key]}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="mt-6 flex gap-2.5">
              <Button variant="ghost" size="md" onClick={onClose} className="flex-1">
                {t.common.close}
              </Button>
              <Button variant="mint" size="md" onClick={submit} disabled={busy} className="flex-1">
                {busy ? <Loader2 size={14} className="animate-spin" /> : <Flag size={14} strokeWidth={2.3} />}
                {busy ? t.feed.reportDialog.submitting : t.feed.reportDialog.submit}
              </Button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  )
}
