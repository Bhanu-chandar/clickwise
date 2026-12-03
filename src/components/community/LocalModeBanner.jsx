import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { HardDrive, Info, Trash2, X } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { clearLocalData } from '../../services/localStore.js'

/**
 * Says plainly that the community is running on this device only.
 *
 * Local mode is a real backend, not a mock — but it is private to this browser,
 * and the product must never let someone believe their post reached anyone
 * else. Hence a banner that cannot be permanently dismissed into silence: the
 * compact pill stays behind once closed.
 */
export function LocalModeBanner() {
  const { t } = useLang()
  const [open, setOpen] = useState(true)
  const [confirming, setConfirming] = useState(false)

  const reset = () => {
    clearLocalData()
    window.location.reload()
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-full border border-caution-400/25 bg-caution-500/[0.08] px-3 py-1.5 text-[11.5px] font-semibold text-caution-400 transition hover:bg-caution-500/[0.14]"
      >
        <HardDrive size={12} strokeWidth={2.4} />
        {t.feed.local.badge}
      </button>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative overflow-hidden rounded-2xl border border-caution-400/22 bg-caution-500/[0.06] p-4 sm:p-5"
      role="status"
    >
      <div className="flex items-start gap-3.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-caution-400/25 bg-caution-500/[0.1]">
          <HardDrive size={16} className="text-caution-400" strokeWidth={2.1} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-[13.5px] font-bold text-caution-400">{t.feed.local.title}</span>
            <span className="rounded-full border border-caution-400/30 px-2 py-px text-[9.5px] font-bold uppercase tracking-[0.1em] text-caution-400">
              {t.feed.local.badge}
            </span>
          </p>
          <p className="mt-2 max-w-3xl text-[12.5px] leading-relaxed ink">{t.feed.local.body}</p>
          <p className="mt-2 flex items-center gap-1.5 text-[11.5px] faint">
            <Info size={11} strokeWidth={2.3} />
            {t.feed.local.connect}
          </p>

          <div className="mt-3.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="inline-flex items-center gap-1.5 rounded-full border hairline layer-2 px-3 py-1.5 text-[11.5px] font-semibold dim transition hover:layer-3"
            >
              <Trash2 size={11} strokeWidth={2.3} />
              {t.feed.local.reset}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded-full px-3 py-1.5 text-[11.5px] font-semibold dim transition hover:ink"
            >
              {t.feed.local.dismiss}
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label={t.common.close}
          className="shrink-0 rounded-lg p-1 faint transition hover:text-white"
        >
          <X size={14} />
        </button>
      </div>

      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger-400/25 bg-danger-500/[0.07] p-3.5">
              <p className="text-[12.5px] ink">{t.feed.local.resetConfirm}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-full border hairline px-3 py-1.5 text-[12px] font-semibold dim transition hover:layer-3"
                >
                  {t.feed.local.resetNo}
                </button>
                <button
                  type="button"
                  onClick={reset}
                  className="rounded-full border border-danger-400/30 bg-danger-500/15 px-3 py-1.5 text-[12px] font-semibold text-danger-400 transition hover:bg-danger-500/25"
                >
                  {t.feed.local.resetYes}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

/** Compact variant for the auth pages. */
export function LocalModeNote() {
  const { t } = useLang()
  return (
    <div className="mt-6 flex gap-3 rounded-xl border border-caution-400/20 bg-caution-500/[0.06] p-3.5">
      <HardDrive size={14} className="mt-0.5 shrink-0 text-caution-400" strokeWidth={2.1} />
      <div>
        <p className="text-[12px] font-bold text-caution-400">{t.feed.local.title}</p>
        <p className="mt-1 text-[11.5px] leading-relaxed ink">{t.feed.local.body}</p>
      </div>
    </div>
  )
}
