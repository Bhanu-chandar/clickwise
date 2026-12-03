import { ExternalLink, KeyRound, Terminal, TriangleAlert } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'

/**
 * Shown wherever a feature genuinely cannot run because credentials are absent.
 * It names the exact variables and the exact console steps — the alternative
 * would be a demo mode that lies about what is connected.
 */
export function SetupNotice({ missing = [] }) {
  const { t } = useLang()

  const steps = [
    'Open console.firebase.google.com and create a project.',
    'Add a Web app, then copy its config values.',
    'Authentication → Sign-in method → enable Email/Password and Google.',
    'Authentication → Settings → Authorized domains → add localhost and your deployed domain.',
    'Firestore Database → create in production mode.',
    'Paste the config into clickwise/.env.local using the VITE_FIREBASE_* names below.',
    'Deploy the rules: firebase deploy --only firestore:rules',
  ]

  const title = t.setup.firebaseTitle

  return (
    <div className="surface-raised relative overflow-hidden p-6 sm:p-7">
      <div
        className="pointer-events-none absolute inset-0 opacity-60"
        style={{ background: 'radial-gradient(70% 80% at 0% 0%, rgba(245,165,36,0.12), transparent 65%)' }}
        aria-hidden="true"
      />
      <div className="relative">
        <div className="flex items-start gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-caution-400/25 bg-caution-500/[0.09]">
            <TriangleAlert size={18} className="text-caution-400" strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <h2 className="font-display text-[16px] font-bold ink-strong">{t.setup.title}</h2>
            <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed dim">{t.setup.body}</p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 lg:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] faint">
              <KeyRound size={12} strokeWidth={2.4} />
              {t.setup.missing} — {title}
            </h3>
            <ul className="mt-3 space-y-1.5">
              {missing.map((key) => (
                <li
                  key={key}
                  className="break-all rounded-lg border hairline bg-[var(--bg)]/60 px-3 py-2 font-mono text-[11.5px] text-caution-400"
                >
                  {key}
                </li>
              ))}
            </ul>
            <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed faint">
              <Terminal size={12} className="mt-0.5 shrink-0" strokeWidth={2.2} />
              <span>
                <strong className="font-semibold ink">{t.setup.afterTitle}:</strong> {t.setup.afterBody}
              </span>
            </p>
          </div>

          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-[0.14em] faint">{t.setup.steps}</h3>
            <ol className="mt-3 space-y-2">
              {steps.map((step, i) => (
                <li key={step} className="flex gap-3 text-[12.5px] leading-relaxed dim">
                  <span className="font-mono text-[10.5px] text-mint-400/70">{String(i + 1).padStart(2, '0')}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex items-center gap-1.5 text-[12px] text-mint-400/80">
              <ExternalLink size={11} strokeWidth={2.3} />
              {t.setup.readme}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
