import { useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  AlertTriangle,
  Ban,
  Eraser,
  Info,
  Link2,
  Link2Off,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
} from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { checkUrl } from '../engine/urlCheck.js'
import { Button } from '../components/ui/Button.jsx'
import { Eyebrow, Heading, Lede } from '../components/ui/Section.jsx'

const MAX = 500

/** Sanitised versions of addresses used in real scams. */
const SAMPLES = [
  { id: 'kyc', url: 'http://sbi.secure-verify-kyc.xyz/update' },
  { id: 'short', url: 'bit.ly/3xK9zQp' },
  { id: 'ip', url: 'http://192.168.4.11/payment' },
  { id: 'apk', url: 'https://bank-update-india.top/app-update.apk' },
  { id: 'real', url: 'https://onlinesbi.sbi/personal' },
]

const BAND = {
  dangerous: {
    icon: Siren,
    text: 'text-critical-400',
    ring: 'ring-critical-400/30',
    chip: 'border-critical-400/35 bg-critical-500/[0.12] text-critical-400',
  },
  caution: {
    icon: ShieldAlert,
    text: 'text-caution-400',
    ring: 'ring-caution-400/25',
    chip: 'border-caution-400/25 bg-caution-500/[0.09] text-caution-400',
  },
  nothingFound: {
    icon: ShieldCheck,
    text: 'text-mint-400',
    ring: 'ring-mint-400/20',
    chip: 'border-mint-400/25 bg-mint-500/[0.09] text-mint-300',
  },
}

const SEVERITY_DOT = { high: 'bg-critical-400', medium: 'bg-caution-400', low: 'bg-[var(--text-faint)]', good: 'bg-mint-400' }

/* ---------------------------------------------------------------- anatomy */

/**
 * The URL broken into its parts, with the registrable domain emphasised.
 *
 * This is the point of the whole page. A verdict the user cannot check teaches
 * nothing; being shown which fragment decides the destination is a skill they
 * keep. Rendered as text — never as a link, so a dangerous address studied
 * here can never be one tap from being opened.
 */
function Anatomy({ url }) {
  const { t } = useLang()
  const p = t.links.parts

  const segments = [
    url.hadScheme && { key: 'scheme', text: `${url.scheme}://`, label: p.scheme },
    url.userinfo && { key: 'userinfo', text: `${url.userinfo}@`, label: p.userinfo, danger: true },
    url.subdomain && { key: 'subdomain', text: `${url.subdomain}.`, label: p.subdomain },
    { key: 'registrable', text: url.registrable, label: p.registrable, primary: true },
    url.port && { key: 'port', text: `:${url.port}`, label: p.port },
    url.path && { key: 'path', text: url.path, label: p.path },
    url.query && { key: 'query', text: url.query, label: p.query },
    url.hash && { key: 'hash', text: url.hash, label: p.hash },
  ].filter(Boolean)

  return (
    <div>
      {/* The address itself, wrapped so a long host cannot scroll off a phone. */}
      <p className="break-all rounded-xl border hairline layer-sunk px-4 py-3.5 font-mono text-[14px] leading-[2.1]">
        {segments.map((seg) => (
          <span
            key={seg.key}
            className={
              seg.primary
                ? 'rounded bg-mint-500/[0.16] px-1 py-0.5 font-bold text-mint-300 ring-1 ring-mint-400/35'
                : seg.danger
                  ? 'rounded bg-critical-500/[0.16] px-1 py-0.5 text-critical-400'
                  : 'dim'
            }
          >
            {seg.text}
          </span>
        ))}
      </p>

      <ul className="mt-4 grid gap-2 sm:grid-cols-2">
        {segments.map((seg) => (
          <li key={seg.key} className="flex items-baseline gap-2.5 text-[12.5px]">
            <span
              className={`shrink-0 font-semibold ${seg.primary ? 'text-mint-300' : seg.danger ? 'text-critical-400' : 'faint'}`}
            >
              {seg.label}
            </span>
            <span className="min-w-0 break-all font-mono text-[11.5px] dim">{seg.text}</span>
          </li>
        ))}
      </ul>

      <p className="mt-4 flex items-start gap-2 rounded-lg border border-mint-400/20 bg-mint-500/[0.06] px-3 py-2.5 text-[12.5px] leading-relaxed text-mint-300">
        <Info size={13} className="mt-0.5 shrink-0" strokeWidth={2.3} />
        {t.links.registrableNote}
      </p>
    </div>
  )
}

/* ------------------------------------------------------------------- page */

export function Links() {
  const { t } = useLang()
  const copy = t.links
  const [value, setValue] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState(null)
  const inputRef = useRef(null)
  const resultsRef = useRef(null)

  const run = (candidate = value) => {
    const input = candidate.slice(0, MAX)
    const outcome = checkUrl(input)
    if (!outcome.ok) {
      setError(copy.errors[outcome.reason] ?? copy.errors.unparseable)
      setResult(null)
      return
    }
    setError(null)
    setResult(outcome)
    if (window.innerWidth < 1024) {
      requestAnimationFrame(() => resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
    }
  }

  const reset = () => {
    setValue('')
    setResult(null)
    setError(null)
    inputRef.current?.focus()
  }

  // Sample verdicts come from the checker itself, so a badge can never drift
  // from what the page actually reports for that address.
  const sampleBands = useMemo(
    () => Object.fromEntries(SAMPLES.map((s) => [s.id, checkUrl(s.url).band])),
    [],
  )

  const tokens = result ? BAND[result.band] : null
  const BandIcon = tokens?.icon

  return (
    <div className="mx-auto w-full max-w-6xl px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
      <header className="max-w-3xl">
        <Eyebrow icon={Link2}>{copy.eyebrow}</Eyebrow>
        <Heading as="h1">{copy.title}</Heading>
        <Lede>{copy.sub}</Lede>
      </header>

      <div className="mt-12 grid gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)] lg:items-start">
        {/* ------------------------------------------------------ input side */}
        <div className="space-y-4 lg:sticky lg:top-24">
          <div className="surface-raised overflow-hidden">
            <div className="flex items-center justify-between gap-3 border-b hairline px-5 py-3.5">
              <label htmlFor="cw-url" className="text-[12px] font-semibold uppercase tracking-[0.13em] dim">
                {copy.label}
              </label>
              <span className="font-mono text-[11px] tabular-nums faint">
                {value.length} / {MAX}
              </span>
            </div>

            <input
              id="cw-url"
              ref={inputRef}
              type="text"
              inputMode="url"
              autoComplete="off"
              autoCorrect="off"
              spellCheck="false"
              value={value}
              onChange={(e) => {
                setValue(e.target.value.slice(0, MAX))
                setError(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && value.trim()) run()
              }}
              placeholder={copy.placeholder}
              aria-describedby={error ? 'cw-url-error' : 'cw-url-hint'}
              aria-invalid={Boolean(error)}
              className="block w-full border-0 bg-transparent px-5 py-5 font-mono text-[13.5px] ink placeholder:faint focus:outline-none focus-visible:outline-none"
            />

            {error && (
              <p id="cw-url-error" role="alert" className="flex items-start gap-1.5 px-5 pb-2 text-[11.5px] leading-relaxed text-caution-400">
                <AlertTriangle size={11} strokeWidth={2.3} className="mt-0.5 shrink-0" />
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2.5 border-t hairline px-5 py-4">
              <Button onClick={() => run()} disabled={!value.trim()} variant="mint" size="md" className="flex-1 sm:flex-none">
                <Search size={16} strokeWidth={2.3} />
                {copy.check}
              </Button>
              <Button onClick={() => setValue('')} disabled={!value} variant="ghost" size="md">
                <Eraser size={15} strokeWidth={2.2} />
                {copy.clear}
              </Button>
              {(result || error) && (
                <Button onClick={reset} variant="quiet" size="md">
                  <RotateCcw size={15} strokeWidth={2.2} />
                  {copy.reset}
                </Button>
              )}
            </div>
          </div>

          <p id="cw-url-hint" className="px-1 text-[11.5px] leading-relaxed faint">
            {t.hero.note}
          </p>

          <div className="surface p-5">
            <h2 className="flex items-center gap-2 text-[13px] font-bold ink-strong">
              <Sparkles size={14} className="text-mint-400" strokeWidth={2.3} />
              {copy.samplesTitle}
            </h2>
            <p className="mt-1.5 text-[11.5px] leading-relaxed faint">{copy.samplesSub}</p>
            <ul className="mt-4 space-y-2">
              {SAMPLES.map((sample) => {
                const band = sampleBands[sample.id]
                return (
                  <li key={sample.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setValue(sample.url)
                        setError(null)
                        run(sample.url)
                      }}
                      className="card-hover flex w-full items-center gap-3 rounded-xl border hairline layer-1 px-3.5 py-3 text-left"
                    >
                      <span className="min-w-0 flex-1 truncate font-mono text-[11.5px] ink">
                        {sample.url}
                      </span>
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${BAND[band].chip}`}
                      >
                        {copy.bands[band].label}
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
            {!result ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
                className="surface flex min-h-[26rem] flex-col items-center justify-center p-8 text-center"
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-2xl border hairline layer-2">
                  <Link2Off size={22} className="faint" strokeWidth={1.9} />
                </span>
                <h2 className="mt-6 font-display text-base font-bold ink-strong">{copy.emptyTitle}</h2>
                <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed dim">{copy.emptyBody}</p>
              </motion.div>
            ) : (
              <motion.div
                key={result.url.raw}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="space-y-4"
              >
                {/* verdict */}
                <div className={`surface p-5 sm:p-6 ring-1 ${tokens.ring}`}>
                  <h2 className={`flex items-center gap-2.5 font-display text-xl font-bold ${tokens.text}`}>
                    <BandIcon size={20} strokeWidth={2.3} />
                    {copy.bands[result.band].label}
                  </h2>
                  <p className="mt-2.5 text-[14px] leading-relaxed dim">{copy.bands[result.band].desc}</p>
                </div>

                {/* anatomy — the teaching surface */}
                <div className="surface p-5 sm:p-6">
                  <h3 className="flex items-center gap-2 font-display text-[15px] font-bold ink-strong">
                    <Link2 size={15} className="text-mint-400" strokeWidth={2.3} />
                    {copy.anatomyTitle}
                  </h3>
                  <p className="mt-1.5 max-w-xl text-[12.5px] leading-relaxed faint">{copy.anatomySub}</p>
                  <div className="mt-4">
                    <Anatomy url={result.url} />
                  </div>
                </div>

                {/* findings */}
                <div className="surface p-5 sm:p-6">
                  <h3 className="flex items-center gap-2 font-display text-[15px] font-bold ink-strong">
                    <ShieldAlert size={15} className="text-caution-400" strokeWidth={2.3} />
                    {copy.findingsTitle}
                  </h3>
                  {result.findings.length === 0 ? (
                    <p className="mt-4 text-[13px] dim">{copy.noFindings}</p>
                  ) : (
                    <ul className="mt-4 space-y-2.5">
                      {result.findings.map((f) => {
                        const reason = copy.reasons[f.id]
                        if (!reason) return null
                        return (
                          <li key={f.id} className="rounded-xl border hairline layer-1 p-3.5">
                            <h4 className="flex items-start gap-2.5 text-[13.5px] font-bold ink-strong">
                              <span className={`mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY_DOT[f.severity]}`} />
                              {reason.title}
                            </h4>
                            <p className="mt-1.5 pl-[18px] text-[12.5px] leading-relaxed dim">{reason.detail}</p>
                            {f.part && (
                              <p className="mt-2 ml-[18px] inline-block max-w-full break-all rounded border hairline layer-sunk px-2 py-1 font-mono text-[11px] ink">
                                <span className="faint">{copy.inThisLink}: </span>
                                {f.part}
                              </p>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </div>

                {/* actions */}
                <div className="surface p-5 sm:p-6">
                  <h3 className="flex items-center gap-2 font-display text-[15px] font-bold ink-strong">
                    {result.band === 'dangerous' ? (
                      <Ban size={15} className="text-critical-400" strokeWidth={2.3} />
                    ) : (
                      <ShieldCheck size={15} className="text-mint-400" strokeWidth={2.3} />
                    )}
                    {copy.whatToDo}
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {copy.actions[result.band].map((line, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-[13px] leading-relaxed ink">
                        <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-mint-400" />
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* limits — the honesty the rest of the product keeps */}
                <div className="surface p-5 sm:p-6">
                  <h3 className="flex items-center gap-2 font-display text-[15px] font-bold ink-strong">
                    <Info size={15} className="faint" strokeWidth={2.3} />
                    {copy.limitsTitle}
                  </h3>
                  <p className="mt-3 text-[13px] leading-relaxed dim">{copy.limitsBody}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
