import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertTriangle, Clock, KeyRound, Link2, ShieldAlert } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'

/** The message shown in the hero. Deliberately a real-looking phishing SMS. */
const DEMO = [
  { text: 'Dear Customer, your account will be ', mark: null },
  { text: 'blocked today', mark: 'threat' },
  { text: '. Complete KYC at ', mark: null },
  { text: 'sbi-kyc-verify.xyz', mark: 'link' },
  { text: ' and ', mark: null },
  { text: 'share the OTP', mark: 'otp' },
  { text: ' sent to your mobile.', mark: null },
]

const CHIPS = [
  { key: 'threat', icon: Clock, labelKey: 'urgency' },
  { key: 'link', icon: Link2, labelKey: 'suspiciousLink' },
  { key: 'otp', icon: KeyRound, labelKey: 'otpRequest' },
]

const MARK_STYLE = {
  threat: 'bg-caution-500/18 text-caution-400 decoration-caution-500/50',
  link: 'bg-caution-500/18 text-caution-400 decoration-caution-500/50',
  otp: 'bg-danger-500/18 text-danger-400 decoration-danger-500/50',
}

export function ScannerVisual() {
  const { t } = useLang()
  const reduce = useReducedMotion()
  // 0 idle → 1..3 indicators appearing → 4 verdict → restart
  const [step, setStep] = useState(reduce ? 4 : 0)

  useEffect(() => {
    if (reduce) return
    const timings = [900, 700, 700, 900, 3200]
    const id = setTimeout(() => setStep((s) => (s + 1) % 5), timings[step])
    return () => clearTimeout(id)
  }, [step, reduce])

  const revealed = (key) => {
    const idx = CHIPS.findIndex((c) => c.key === key)
    return step > idx
  }

  return (
    <div className="relative">
      {/* soft halo behind the card */}
      <div
        className="absolute -inset-10 -z-10 rounded-[3rem] opacity-70 blur-3xl"
        style={{ background: 'radial-gradient(60% 55% at 50% 40%, rgba(45,203,151,0.16), transparent 70%)' }}
        aria-hidden="true"
      />

      <div className="surface-raised relative overflow-hidden p-5 sm:p-6">
        {/* header row */}
        <div className="flex items-center justify-between gap-3 border-b hairline pb-4">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-2 w-2">
              {!reduce && step < 4 && (
                <span className="absolute inline-flex h-full w-full animate-pulse-ring rounded-full bg-mint-400" />
              )}
              <span className={`relative h-2 w-2 rounded-full ${step === 4 ? 'bg-danger-400' : 'bg-mint-400'}`} />
            </span>
            <span className="font-mono text-[11px] uppercase tracking-[0.16em] dim">
              {step === 4 ? t.scanner.indicator : step === 0 ? t.scanner.idle : t.scanner.scanning}
            </span>
          </div>
          <span className="rounded-full border hairline px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] faint">
            SMS
          </span>
        </div>

        {/* the message with a sweeping scan beam */}
        <div className="relative mt-5 overflow-hidden rounded-2xl border hairline bg-[var(--bg)]/60 p-4">
          {!reduce && step > 0 && step < 4 && (
            <motion.div
              className="pointer-events-none absolute inset-x-0 h-24"
              style={{
                background:
                  'linear-gradient(180deg, transparent, rgba(95,227,182,0.11) 45%, rgba(143,243,208,0.5) 50%, rgba(95,227,182,0.11) 55%, transparent)',
              }}
              initial={{ y: '-110%' }}
              animate={{ y: '210%' }}
              transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
            />
          )}
          <p className="relative text-[13.5px] leading-[1.75] ink sm:text-sm">
            {DEMO.map((part, i) =>
              part.mark && revealed(part.mark) ? (
                <motion.mark
                  key={i}
                  initial={reduce ? false : { backgroundColor: 'rgba(255,255,255,0)' }}
                  animate={{ backgroundColor: 'rgba(0,0,0,0)' }}
                  className={`rounded px-1 py-0.5 underline decoration-wavy decoration-1 underline-offset-[3px] ${MARK_STYLE[part.mark]}`}
                >
                  {part.text}
                </motion.mark>
              ) : (
                <span key={i} className={part.mark ? 'ink' : undefined}>
                  {part.text}
                </span>
              ),
            )}
          </p>
        </div>

        {/* indicator chips */}
        <ul className="mt-4 space-y-2">
          <AnimatePresence initial={false}>
            {CHIPS.filter((c) => revealed(c.key)).map((chip) => (
              <motion.li
                key={chip.key}
                initial={reduce ? false : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                className="flex items-center gap-2.5 rounded-xl border hairline layer-1 px-3 py-2.5"
              >
                <chip.icon size={14} className="shrink-0 text-caution-400" strokeWidth={2.2} />
                <span className="truncate text-[12.5px] font-medium ink">
                  {t.rules[chip.labelKey].title}
                </span>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>

        {/* verdict */}
        <AnimatePresence>
          {step === 4 && (
            <motion.div
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="mt-4 flex items-center gap-3 rounded-2xl border border-danger-400/25 bg-danger-500/[0.09] p-3.5"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-danger-500/15">
                <ShieldAlert size={17} className="text-danger-400" strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p className="text-[13px] font-semibold text-danger-400">{t.bands.high.label}</p>
                <p className="truncate text-[11.5px] dim">3 {t.analyze.indicatorsFound}</p>
              </div>
              <span className="ml-auto font-display text-xl font-bold text-danger-400">94</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* floating note */}
      <div className="mt-3 flex items-center justify-center gap-2 text-[11.5px] faint">
        <AlertTriangle size={12} strokeWidth={2.2} />
        <span>{t.hero.note}</span>
      </div>
    </div>
  )
}
