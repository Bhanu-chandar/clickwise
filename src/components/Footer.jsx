import { ExternalLink, Info, Phone } from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { ROUTES } from '../hooks/useRoute.js'
import { Wordmark } from './ui/Logo.jsx'

export function Footer({ navigate }) {
  const { t } = useLang()

  return (
    <footer className="relative mt-8 border-t hairline bg-[var(--bg)]/60">
      <div className="mx-auto w-full max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <Wordmark />
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed dim">{t.footer.blurb}</p>
            <p className="mt-5 text-[11.5px] font-medium uppercase tracking-[0.14em] text-mint-400/80">
              {t.brand.tagline}
            </p>
          </div>

          <nav aria-label={t.footer.product}>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] faint">{t.footer.product}</h2>
            <ul className="mt-4 space-y-2.5">
              {ROUTES.map((r) => (
                <li key={r}>
                  <a
                    href={`#/${r}`}
                    onClick={(e) => {
                      e.preventDefault()
                      navigate(r)
                    }}
                    className="text-[13.5px] dim transition hover:text-white"
                  >
                    {t.nav[r]}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div>
            <h2 className="text-[11px] font-bold uppercase tracking-[0.16em] faint">{t.footer.safety}</h2>
            <ul className="mt-4 space-y-2.5">
              <li className="flex items-center gap-2 text-[13.5px] dim">
                <Phone size={13} className="text-mint-400" strokeWidth={2.2} />
                {t.footer.helpline}
              </li>
              <li>
                <a
                  href="https://cybercrime.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[13.5px] dim transition hover:text-white"
                >
                  <ExternalLink size={13} className="text-mint-400" strokeWidth={2.2} />
                  {t.footer.portal}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 rounded-2xl border hairline layer-1 p-5">
          <h2 className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.1em] text-caution-400">
            <Info size={13} strokeWidth={2.4} />
            {t.footer.disclaimerTitle}
          </h2>
          <p className="mt-2.5 max-w-4xl text-[12.5px] leading-relaxed dim">{t.footer.disclaimer}</p>
        </div>

        <p className="mt-8 text-[11.5px] faint">{t.footer.rights}</p>
      </div>
    </footer>
  )
}
