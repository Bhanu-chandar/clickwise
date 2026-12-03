import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  BadgeCheck,
  Check,
  Loader2,
  Mail,
  Menu,
  PenLine,
  Search,
  ServerCrash,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import { useLang } from '../i18n/LanguageContext.jsx'
import { useAuth } from '../auth/AuthContext.jsx'
import {
  PAGE_SIZE,
  isLocalMode,
  fetchFeed,
  fetchMyInteractions,
  fetchPost,
  fetchSavedPosts,
  searchPosts,
  summariseFeed,
  updateHandle,
  validateHandle,
} from '../services/community.js'
import { POST_CATEGORIES, categoryById } from '../data/postCategories.js'
import { Button } from '../components/ui/Button.jsx'
import { LocalModeBanner } from '../components/community/LocalModeBanner.jsx'
import { Composer } from '../components/community/Composer.jsx'
import { PostCard } from '../components/community/PostCard.jsx'
import { LeftRail, RightRail, VIEWS } from '../components/community/Rails.jsx'
import { ReportDialog } from '../components/community/ReportDialog.jsx'
import { Avatar } from '../components/community/Avatar.jsx'
import { fullTime } from '../components/community/relativeTime.js'

const TABS = ['foryou', 'latest', 'popular', 'mine']

export function CommunityFeed({ view: viewParam, postParam, navigate, onSignIn }) {
  const { t, pick } = useLang()
  const { isAuthenticated, user, profile, signOut, initialising } = useAuth()

  const view = VIEWS.includes(viewParam) ? viewParam : 'feed'
  const [tab, setTab] = useState('foryou')
  const [category, setCategory] = useState(null)
  const [term, setTerm] = useState('')

  const [posts, setPosts] = useState([])
  const [cursor, setCursor] = useState(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(true)
  const [paging, setPaging] = useState(false)
  const [error, setError] = useState(null)
  const [reporting, setReporting] = useState(null)
  const [railOpen, setRailOpen] = useState(false)
  const [composeOpen, setComposeOpen] = useState(false)

  const sentinel = useRef(null)
  const highlighted = useRef(postParam)

  const effectiveTab = view === 'mine' ? 'mine' : tab

  /* ----------------------------------------------------------- loading */

  /** Decorates a page of posts with this user's like / save state. */
  const decorate = useCallback(
    async (rows) => {
      if (!user) return rows
      const { liked, saved } = await fetchMyInteractions(user.uid, rows.map((p) => p.id))
      return rows.map((p) => ({ ...p, likedByMe: liked.has(p.id), savedByMe: saved.has(p.id) }))
    },
    [user],
  )

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      if (view === 'saved') {
        if (!user) {
          setPosts([])
          setDone(true)
          return
        }
        const rows = await fetchSavedPosts(user.uid)
        setPosts(await decorate(rows))
        setCursor(null)
        setDone(true)
        return
      }
      const page = await fetchFeed({
        tab: effectiveTab,
        category,
        uid: user?.uid ?? null,
        pageSize: PAGE_SIZE,
      })
      setPosts(await decorate(page.posts))
      setCursor(page.cursor)
      setDone(page.done)
    } catch (err) {
      setError(err?.message ?? 'load-failed')
    } finally {
      setLoading(false)
    }
  }, [view, effectiveTab, category, user, decorate])

  useEffect(() => {
    load()
  }, [load])

  const loadMore = useCallback(async () => {
    if (paging || done || !cursor || view === 'saved') return
    setPaging(true)
    try {
      const page = await fetchFeed({
        tab: effectiveTab,
        category,
        uid: user?.uid ?? null,
        cursor,
        pageSize: PAGE_SIZE,
      })
      const decorated = await decorate(page.posts)
      setPosts((prev) => {
        const seen = new Set(prev.map((p) => p.id))
        return [...prev, ...decorated.filter((p) => !seen.has(p.id))]
      })
      setCursor(page.cursor)
      setDone(page.done)
    } catch {
      setDone(true)
    } finally {
      setPaging(false)
    }
  }, [paging, done, cursor, view, effectiveTab, category, user, decorate])

  /** Infinite scroll. */
  useEffect(() => {
    const node = sentinel.current
    if (!node || done) return
    const observer = new IntersectionObserver(
      (entries) => entries[0].isIntersecting && loadMore(),
      { rootMargin: '400px' },
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [loadMore, done])

  /** A permalink (#/community?post=id) pulls that post in if it is off-page. */
  useEffect(() => {
    if (!postParam) return
    if (posts.some((p) => p.id === postParam)) {
      document.getElementById(`post-${postParam}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    let cancelled = false
    fetchPost(postParam).then(async (post) => {
      if (cancelled || !post) return
      const [decorated] = await decorate([post])
      setPosts((prev) => (prev.some((p) => p.id === post.id) ? prev : [decorated, ...prev]))
    })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [postParam, loading])

  /* ------------------------------------------------------------ mutate */

  const patchPost = (id, patch) =>
    setPosts((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)))

  const dropPost = (id) => setPosts((prev) => prev.filter((p) => p.id !== id))

  const onPublished = async () => {
    setComposeOpen(false)
    setTerm('')
    setCategory(null)
    if (view !== 'feed') navigate('community', { view: 'feed' })
    else await load()
  }

  /* ----------------------------------------------------------- derived */

  const visible = useMemo(() => searchPosts(posts, term), [posts, term])
  const stats = useMemo(() => summariseFeed(posts), [posts])

  const goView = (next) => {
    setRailOpen(false)
    navigate('community', next === 'feed' ? {} : { view: next })
  }

  /* ------------------------------------------------------------ render */

  return (
    <div className="mx-auto w-full max-w-[84rem] px-4 pb-24 pt-24 sm:px-6 sm:pt-28">
      <div className="grid gap-6 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[210px_minmax(0,1fr)_300px]">
        {/* ------------------------------------------------- left rail */}
        <div className="hidden lg:block">
          <LeftRail
            view={view}
            onView={goView}
            onHome={() => navigate('home')}
            onCompose={() => {
              if (!isAuthenticated) return onSignIn()
              goView('feed')
              setComposeOpen(true)
            }}
          />
        </div>

        {/* ---------------------------------------------------- centre */}
        <main className="min-w-0">
          <Header />

          {isLocalMode && (
            <div className="mt-6">
              <LocalModeBanner />
            </div>
          )}

          {/* mobile section switch */}
          <div className="mt-6 flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setRailOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border hairline layer-2 px-3 text-[12.5px] font-semibold dim"
            >
              <Menu size={14} strokeWidth={2.3} />
              {t.feed.nav[view]}
            </button>
          </div>

          {view === 'profile' ? (
            <ProfilePanel
              navigate={navigate}
              onSignIn={onSignIn}
              postCount={posts.filter((p) => p.userId === user?.uid).length}
            />
          ) : (
            <>
              {view === 'feed' && (
                <div className="mt-6">
                  <Composer onPublished={onPublished} onSignIn={onSignIn} autoFocus={composeOpen} />
                </div>
              )}

              {/* ------------------------------------------- discovery */}
              {(view === 'feed' || view === 'explore') && (
                <div className="mt-5 space-y-4">
                  {view === 'feed' && (
                    <div className="flex gap-1 overflow-x-auto border-b hairline pb-px">
                      {TABS.map((key) => (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setTab(key)}
                          aria-pressed={tab === key}
                          className={`relative shrink-0 px-4 py-2.5 text-[13px] font-semibold transition ${
                            tab === key ? 'text-white' : 'faint hover:dim'
                          }`}
                        >
                          {t.feed.tabs[key]}
                          {tab === key && (
                            <motion.span
                              layoutId="feed-tab"
                              className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-mint-400"
                              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  )}

                  {view === 'explore' && (
                    <>
                      <SearchBox term={term} onTerm={setTerm} />
                      <div className="flex flex-wrap gap-1.5">
                        <CategoryChip active={!category} onClick={() => setCategory(null)} label={t.feed.categories.all} />
                        {POST_CATEGORIES.map((c) => (
                          <CategoryChip
                            key={c.id}
                            active={category === c.id}
                            onClick={() => setCategory(category === c.id ? null : c.id)}
                            label={pick(c.label)}
                            colour={c.color}
                          />
                        ))}
                      </div>
                    </>
                  )}

                  {view === 'feed' && <SearchBox term={term} onTerm={setTerm} />}
                </div>
              )}

              {/* ----------------------------------------------- feed */}
              <div className="mt-5 space-y-3">
                {loading ? (
                  <Centered>
                    <Loader2 size={18} className="animate-spin text-mint-400" />
                    <span className="text-[12.5px] faint">{t.feed.loading}…</span>
                  </Centered>
                ) : error ? (
                  <div className="surface flex flex-col items-center p-10 text-center">
                    <ServerCrash size={22} className="text-danger-400" strokeWidth={1.9} />
                    <p className="mt-4 max-w-md break-words font-mono text-[11.5px] faint">{error}</p>
                    <Button variant="ghost" size="sm" className="mt-5" onClick={load}>
                      {t.analyze.retry}
                    </Button>
                  </div>
                ) : view === 'saved' && !isAuthenticated ? (
                  <SignedOut onSignIn={onSignIn} />
                ) : view === 'mine' && !isAuthenticated ? (
                  <SignedOut onSignIn={onSignIn} />
                ) : visible.length === 0 ? (
                  <EmptyFeed view={view} term={term} onClear={() => setTerm('')} onSignIn={onSignIn} />
                ) : (
                  <>
                    {term && (
                      <p className="px-1 text-[12px] faint">
                        {visible.length} {visible.length === 1 ? t.feed.search.resultOne : t.feed.search.results}
                      </p>
                    )}
                    <AnimatePresence initial={false}>
                      {visible.map((post) => (
                        <PostCard
                          key={post.id}
                          post={post}
                          openComments={post.id === highlighted.current}
                          onChanged={patchPost}
                          onRemoved={dropPost}
                          onSignIn={onSignIn}
                          onReport={(target) => setReporting(target)}
                        />
                      ))}
                    </AnimatePresence>

                    <div ref={sentinel} />
                    {paging && (
                      <Centered>
                        <Loader2 size={16} className="animate-spin text-mint-400" />
                      </Centered>
                    )}
                    {done && visible.length > 3 && !term && (
                      <p className="py-6 text-center text-[12px] faint">{t.feed.endOfFeed}</p>
                    )}
                    {!done && !paging && (
                      <Button variant="ghost" size="md" className="w-full" onClick={loadMore}>
                        {t.feed.loadMore}
                      </Button>
                    )}
                  </>
                )}
              </div>
            </>
          )}

          <p className="mt-10 px-1 text-[11px] leading-relaxed faint xl:hidden">{t.feed.disclaimer}</p>
        </main>

        {/* ------------------------------------------------ right rail */}
        <div className="hidden xl:block">
          <RightRail
            stats={stats}
            onOpenPost={(id) => {
              navigate('community', { post: id })
              document.getElementById(`post-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
            }}
            onCategory={(next) => {
              setCategory(next)
              if (next && view !== 'explore') goView('explore')
            }}
            activeCategory={category}
          />
        </div>
      </div>

      {/* ------------------------------------------ mobile rail sheet */}
      <AnimatePresence>
        {railOpen && (
          <div className="fixed inset-0 z-[80] flex items-end lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setRailOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 320, damping: 34 }}
              className="surface-raised relative max-h-[80vh] w-full overflow-y-auto rounded-t-3xl p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-display text-[15px] font-bold ink-strong">{t.feed.brandTitle}</h2>
                <button
                  type="button"
                  onClick={() => setRailOpen(false)}
                  aria-label={t.common.close}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full border hairline layer-2 dim"
                >
                  <X size={15} />
                </button>
              </div>
              <LeftRail
                compact
                view={view}
                onView={goView}
                onHome={() => navigate('home')}
                onCompose={() => {
                  setRailOpen(false)
                  if (!isAuthenticated) return onSignIn()
                  goView('feed')
                  setComposeOpen(true)
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {reporting && <ReportDialog target={reporting} onClose={() => setReporting(null)} />}
      </AnimatePresence>
    </div>
  )
}

/* ------------------------------------------------------------- pieces */

function Header() {
  const { t } = useLang()
  return (
    <header>
      <p className="eyebrow">
        <Sparkles size={13} className="text-mint-400" strokeWidth={2.4} />
        {t.feed.eyebrow}
      </p>
      <h1 className="mt-3 font-display text-[1.6rem] font-bold leading-tight sm:text-[2rem]">
        {t.feed.brandTitle}
      </h1>
      <p className="mt-2 text-[13.5px] dim">{t.feed.brandSub}</p>
    </header>
  )
}

function SearchBox({ term, onTerm }) {
  const { t } = useLang()
  return (
    <div className="flex items-center gap-2.5 rounded-xl border hairline bg-[var(--bg)]/60 px-3.5 py-2.5 focus-within:border-mint-400/40">
      <Search size={14} className="shrink-0 faint" strokeWidth={2.2} />
      <input
        type="search"
        value={term}
        onChange={(e) => onTerm(e.target.value)}
        placeholder={t.feed.search.placeholder}
        aria-label={t.feed.search.placeholder}
        className="w-full bg-transparent text-[13.5px] ink placeholder:faint focus:outline-none"
      />
      {term && (
        <button type="button" onClick={() => onTerm('')} aria-label={t.feed.search.clear} className="faint hover:text-white">
          <X size={13} />
        </button>
      )}
    </div>
  )
}

function CategoryChip({ active, onClick, label, colour }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-medium transition ${
        active
          ? 'border-[var(--edge-strong)] layer-3 text-white'
          : 'hairline layer-1 dim hover:hairline'
      }`}
    >
      {colour && <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: colour }} aria-hidden="true" />}
      {label}
    </button>
  )
}

function Centered({ children }) {
  return <div className="flex items-center justify-center gap-2.5 py-14">{children}</div>
}

function SignedOut({ onSignIn }) {
  const { t } = useLang()
  return (
    <div className="surface flex flex-col items-center p-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border hairline layer-2">
        <UserRound size={22} className="faint" strokeWidth={1.9} />
      </span>
      <h2 className="mt-6 font-display text-[16px] font-bold ink-strong">{t.feed.empty.signedOutTitle}</h2>
      <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed dim">{t.feed.empty.signedOutBody}</p>
      <Button variant="mint" size="md" className="mt-7" onClick={onSignIn}>
        {t.auth.signIn}
      </Button>
    </div>
  )
}

function EmptyFeed({ view, term, onClear }) {
  const { t } = useLang()
  if (term) {
    return (
      <div className="surface flex flex-col items-center p-12 text-center">
        <Search size={20} className="faint" strokeWidth={1.9} />
        <h2 className="mt-5 font-display text-[15px] font-bold ink-strong">{t.feed.search.noResults}</h2>
        <p className="mt-2 max-w-sm text-[13px] leading-relaxed dim">{t.feed.search.noResultsHint}</p>
        <Button variant="ghost" size="sm" className="mt-6" onClick={onClear}>
          {t.feed.search.clear}
        </Button>
      </div>
    )
  }
  const copy =
    view === 'mine'
      ? [t.feed.empty.mineTitle, t.feed.empty.mineBody]
      : view === 'saved'
        ? [t.feed.empty.savedTitle, t.feed.empty.savedBody]
        : [t.feed.empty.feedTitle, t.feed.empty.feedBody]
  return (
    <div className="surface flex flex-col items-center p-12 text-center">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl border hairline layer-2">
        <PenLine size={22} className="faint" strokeWidth={1.9} />
      </span>
      <h2 className="mt-6 font-display text-[16px] font-bold ink-strong">{copy[0]}</h2>
      <p className="mt-2.5 max-w-sm text-[13.5px] leading-relaxed dim">{copy[1]}</p>
    </div>
  )
}

/** Profile: the verified number shown only to its owner, plus the public handle. */
function ProfilePanel({ navigate, onSignIn, postCount }) {
  const { t } = useLang()
  const { isAuthenticated, user, profile, refreshProfile, signOut, emailVerified, usesGoogle, resendVerification } =
    useAuth()
  const [handle, setHandle] = useState('')
  const [verifySent, setVerifySent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState(null)
  const locale = t.locale ?? 'en-IN'

  useEffect(() => {
    setHandle(profile?.handle ?? '')
  }, [profile?.handle])

  if (!isAuthenticated) return <div className="mt-6"><SignedOut onSignIn={onSignIn} /></div>

  const save = async () => {
    setError(null)
    const { valid, error: why } = validateHandle(handle)
    if (!valid) {
      setError(t.auth.errors[why] ?? t.auth.errors.generic)
      return
    }
    setBusy(true)
    try {
      const next = await updateHandle(user.uid, handle)
      setHandle(next)
      await refreshProfile()
      setSaved(true)
      setTimeout(() => setSaved(false), 1800)
    } catch {
      setError(t.auth.errors.generic)
    } finally {
      setBusy(false)
    }
  }

  const resend = async () => {
    const result = await resendVerification()
    if (result.ok) setVerifySent(true)
  }

  const since = profile?.createdAt?.toDate ? profile.createdAt.toDate() : null

  return (
    <div className="mt-6 space-y-4">
      <section className="surface p-6">
        <div className="flex items-center gap-4">
          <Avatar handle={profile?.handle} size={58} />
          <div className="min-w-0">
            <p className="truncate font-display text-[17px] font-bold ink-strong">@{profile?.handle}</p>
            {since && (
              <p className="mt-1 text-[12px] faint">
                {t.feed.profile.joined} {since.toLocaleDateString(locale)}
              </p>
            )}
          </div>
          <Button variant="ghost" size="sm" className="ml-auto" onClick={signOut}>
            {t.auth.signOut}
          </Button>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-xl border hairline layer-2">
          <div className="bg-[var(--bg-soft)]/80 p-4">
            <dd className="font-display text-[1.3rem] font-bold tabular-nums ink-strong">{postCount}</dd>
            <dt className="mt-0.5 text-[11px] uppercase tracking-[0.1em] faint">{t.feed.profile.posts}</dt>
          </div>
          <button
            type="button"
            onClick={() => navigate('community', { view: 'saved' })}
            className="bg-[var(--bg-soft)]/80 p-4 text-left transition hover:bg-[var(--surface-raised-a)]"
          >
            <dd className="font-display text-[1.3rem] font-bold ink-strong">→</dd>
            <dt className="mt-0.5 text-[11px] uppercase tracking-[0.1em] faint">{t.feed.profile.likesGiven}</dt>
          </button>
        </dl>
      </section>

      <section className="surface p-6">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] faint">{t.auth.handle}</h2>
        <div className="mt-3 flex gap-2">
          <div className="flex min-w-0 flex-1 items-center rounded-xl border hairline bg-[var(--bg)]/60 px-3.5 focus-within:border-mint-400/40">
            <span className="shrink-0 font-mono text-[14px] faint">@</span>
            <input
              value={handle}
              onChange={(e) => {
                setHandle(e.target.value.toLowerCase())
                setError(null)
              }}
              maxLength={20}
              className="w-full bg-transparent py-2.5 font-mono text-[14px] ink focus:outline-none"
            />
          </div>
          <Button variant="ghost" size="md" onClick={save} disabled={busy}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : null}
            {saved ? t.auth.saved : t.auth.save}
          </Button>
        </div>
        <p className="mt-2 text-[11.5px] faint">{t.auth.handleHint}</p>
        <p className="mt-1 text-[11.5px] faint">{t.auth.handleNote}</p>
        {error && <p className="mt-2 text-[12px] text-danger-400">{error}</p>}
      </section>

      <section className="surface p-6">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] faint">{t.auth.email}</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <p className="truncate font-mono text-[14px] ink">{user?.email ?? '—'}</p>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] ${
              emailVerified
                ? 'border-mint-400/25 bg-mint-500/[0.09] text-mint-300'
                : 'border-caution-400/25 bg-caution-500/[0.09] text-caution-400'
            }`}
          >
            <BadgeCheck size={10} strokeWidth={2.5} />
            {emailVerified ? t.auth.verifiedBadge : t.auth.unverifiedBadge}
          </span>
        </div>
        {!emailVerified && !usesGoogle && (
          <Button variant="ghost" size="sm" className="mt-3" onClick={resend} disabled={verifySent}>
            {verifySent ? <Check size={13} strokeWidth={2.6} /> : <Mail size={13} strokeWidth={2.2} />}
            {verifySent ? t.auth.verifySent : t.auth.verifyResend}
          </Button>
        )}
        <p className="mt-3 text-[11.5px] leading-relaxed faint">{t.auth.privacy}</p>
        {since && (
          <p className="mt-3 text-[11.5px] faint">
            {t.auth.memberSince}: {fullTime(since.getTime(), locale)}
          </p>
        )}
      </section>
    </div>
  )
}
