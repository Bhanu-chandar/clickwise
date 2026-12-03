import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useLang } from './i18n/LanguageContext.jsx'
import { useRoute } from './hooks/useRoute.js'
import { Background } from './components/Background.jsx'
import { Navbar } from './components/Navbar.jsx'
import { Footer } from './components/Footer.jsx'
import { Home } from './pages/Home.jsx'
import { Analyze } from './pages/Analyze.jsx'
import { Links } from './pages/Links.jsx'
import { Learn } from './pages/Learn.jsx'
import { Quiz } from './pages/Quiz.jsx'
import { About } from './pages/About.jsx'
import { Auth } from './pages/Auth.jsx'

/**
 * The community feed pulls in the Firestore client. Splitting it keeps the
 * landing and analyzer routes light for the many visitors who never sign in.
 */
const CommunityFeed = lazy(() =>
  import('./pages/CommunityFeed.jsx').then((m) => ({ default: m.CommunityFeed })),
)

function RouteFallback() {
  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <span className="h-6 w-6 animate-spin rounded-full border-2 hairline border-t-mint-400" />
    </div>
  )
}

export default function App() {
  const { t, lang } = useLang()
  const { route, params, navigate } = useRoute()

  const [prefill, setPrefill] = useState(null)

  /** Sends the visitor to sign-in and brings them back where they were. */
  const requireSignIn = useCallback(() => navigate('login', { next: route }), [navigate, route])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [route])

  const analyzeMessage = useCallback(
    (message) => {
      setPrefill(message)
      navigate('analyze')
    },
    [navigate],
  )

  return (
    <div className="relative min-h-screen">
      <Background />

      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-[#EDEFF5] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-ink-950"
      >
        {t.common.skipToContent}
      </a>

      <Navbar route={route} navigate={navigate} onSignIn={requireSignIn} />

      <main id="main" lang={lang}>
        <Suspense fallback={<RouteFallback />}>
          <AnimatePresence mode="wait">
            <motion.div
              key={route}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
            >
              {route === 'home' && <Home navigate={navigate} />}
              {route === 'analyze' && (
                <Analyze prefill={prefill} onConsumePrefill={() => setPrefill(null)} />
              )}
              {route === 'links' && <Links />}
              {route === 'community' && (
                <CommunityFeed
                  view={params.get('view')}
                  postParam={params.get('post')}
                  navigate={navigate}
                  onSignIn={requireSignIn}
                />
              )}
              {route === 'learn' && (
                <Learn openTopic={params.get('topic')} onAnalyze={analyzeMessage} navigate={navigate} />
              )}
              {route === 'quiz' && <Quiz navigate={navigate} />}
              {route === 'about' && <About />}
              {(route === 'login' || route === 'register') && (
                <Auth mode={route} navigate={navigate} next={params.get('next')} />
              )}
            </motion.div>
          </AnimatePresence>
        </Suspense>
      </main>

      <Footer navigate={navigate} />

    </div>
  )
}
