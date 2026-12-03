import {
  Bookmark,
  Compass,
  Flame,
  Heart,
  Home,
  MessageSquare,
  PenLine,
  ShieldCheck,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { categoryById } from '../../data/postCategories.js'
import { Button } from '../ui/Button.jsx'
import { Wordmark } from '../ui/Logo.jsx'
import { relativeTime } from './relativeTime.js'

export const VIEWS = ['feed', 'explore', 'mine', 'saved', 'profile']

const VIEW_ICONS = { feed: Users, explore: Compass, mine: PenLine, saved: Bookmark, profile: User }

/** Left rail: brand, section nav, compose. */
export function LeftRail({ view, onView, onHome, onCompose, compact = false }) {
  const { t } = useLang()

  return (
    <nav className={compact ? '' : 'lg:sticky lg:top-24'} aria-label={t.feed.brandTitle}>
      {!compact && (
        <a
          href="#/home"
          onClick={(e) => {
            e.preventDefault()
            onHome()
          }}
          className="mb-6 inline-block rounded-xl"
        >
          <Wordmark />
        </a>
      )}

      <ul className="space-y-1">
        <li>
          <button type="button" onClick={onHome} className={railItem(false)}>
            <Home size={17} strokeWidth={2} />
            {t.feed.nav.home}
          </button>
        </li>
        {VIEWS.map((key) => {
          const Icon = VIEW_ICONS[key]
          return (
            <li key={key}>
              <button type="button" onClick={() => onView(key)} className={railItem(view === key)}>
                <Icon size={17} strokeWidth={2} />
                {t.feed.nav[key]}
              </button>
            </li>
          )
        })}
      </ul>

      <Button variant="mint" size="md" className="mt-5 w-full" onClick={onCompose}>
        <PenLine size={15} strokeWidth={2.3} />
        {t.feed.compose}
      </Button>
    </nav>
  )
}

const railItem = (active) =>
  `flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[14px] font-medium transition ${
    active
      ? 'layer-3 text-white'
      : 'dim hover:layer-2 hover:ink'
  }`

/** Right rail: insights computed from the posts actually loaded. */
export function RightRail({ stats, onOpenPost, onCategory, activeCategory }) {
  const { t, pick } = useLang()
  const locale = t.locale ?? 'en-IN'
  const hasTrending = stats.trending.length > 0

  return (
    <aside className="space-y-4 lg:sticky lg:top-24" aria-label={t.feed.rail.trending}>
      <section className="surface p-5">
        <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] faint">
          <Flame size={12} className="text-mint-400" strokeWidth={2.4} />
          {t.feed.rail.trending}
        </h2>
        {hasTrending ? (
          <ul className="mt-4 space-y-3">
            {stats.trending.map((post) => (
              <li key={post.id}>
                <button
                  type="button"
                  onClick={() => onOpenPost(post.id)}
                  className="w-full rounded-lg text-left transition hover:opacity-80"
                >
                  <span className="block text-[10.5px] font-semibold uppercase tracking-[0.08em]" style={{ color: categoryById(post.category).color }}>
                    {pick(categoryById(post.category).label)}
                  </span>
                  <span className="mt-1 line-clamp-2 block text-[12.5px] leading-snug ink">
                    {post.content}
                  </span>
                  <span className="mt-1.5 flex items-center gap-3 text-[11px] faint">
                    <span className="flex items-center gap-1">
                      <Heart size={10} strokeWidth={2.4} />
                      {post.likesCount}
                    </span>
                    <span className="flex items-center gap-1">
                      <MessageSquare size={10} strokeWidth={2.4} />
                      {post.commentsCount}
                    </span>
                    <span>{relativeTime(post.createdAt, locale)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyRail title={t.feed.rail.empty} body={t.feed.rail.emptyHint} />
        )}
      </section>

      {stats.categories.length > 0 && (
        <section className="surface p-5">
          <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] faint">
            <Sparkles size={12} className="text-mint-400" strokeWidth={2.4} />
            {t.feed.rail.popularCategories}
          </h2>
          <ul className="mt-4 space-y-1">
            {stats.categories.slice(0, 6).map(({ key, count }) => {
              const category = categoryById(key)
              return (
                <li key={key}>
                  <button
                    type="button"
                    onClick={() => onCategory(activeCategory === key ? null : key)}
                    aria-pressed={activeCategory === key}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] transition ${
                      activeCategory === key ? 'layer-3 text-white' : 'dim hover:layer-2'
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: category.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate">{pick(category.label)}</span>
                    <span className="ml-auto font-mono text-[11px] tabular-nums faint">{count}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}

      {(stats.mostLiked.length > 0 || stats.mostDiscussed.length > 0) && (
        <section className="surface p-5">
          <h2 className="text-[11px] font-bold uppercase tracking-[0.14em] faint">{t.feed.rail.recentActivity}</h2>
          <div className="mt-4 space-y-4">
            {stats.mostLiked.length > 0 && (
              <RailList
                label={t.feed.rail.mostLiked}
                items={stats.mostLiked}
                metric={(p) => p.likesCount}
                icon={Heart}
                onOpenPost={onOpenPost}
              />
            )}
            {stats.mostDiscussed.length > 0 && (
              <RailList
                label={t.feed.rail.mostDiscussed}
                items={stats.mostDiscussed}
                metric={(p) => p.commentsCount}
                icon={MessageSquare}
                onOpenPost={onOpenPost}
              />
            )}
          </div>
        </section>
      )}

      <section className="surface p-5">
        <h2 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] faint">
          <ShieldCheck size={12} className="text-mint-400" strokeWidth={2.4} />
          {t.feed.rail.safetyTips}
        </h2>
        <ul className="mt-4 space-y-2.5">
          {t.feed.tips.map((tip) => (
            <li key={tip} className="flex gap-2.5 text-[12px] leading-relaxed dim">
              <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-mint-400" aria-hidden="true" />
              {tip}
            </li>
          ))}
        </ul>
      </section>

      <p className="px-1 text-[11px] leading-relaxed faint">{t.feed.disclaimer}</p>
    </aside>
  )
}

function RailList({ label, items, metric, icon: Icon, onOpenPost }) {
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] faint">{label}</p>
      <ul className="mt-2 space-y-2">
        {items.map((post) => (
          <li key={post.id}>
            <button
              type="button"
              onClick={() => onOpenPost(post.id)}
              className="flex w-full items-start gap-2.5 rounded-lg text-left transition hover:opacity-80"
            >
              <span className="mt-0.5 flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums text-mint-300/80">
                <Icon size={10} strokeWidth={2.4} />
                {metric(post)}
              </span>
              <span className="line-clamp-1 flex-1 text-[12px] ink">{post.content}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

function EmptyRail({ title, body }) {
  return (
    <div className="mt-4 rounded-xl border border-dashed hairline px-3.5 py-4">
      <p className="text-[12.5px] font-medium ink">{title}</p>
      <p className="mt-1.5 text-[11.5px] leading-relaxed faint">{body}</p>
    </div>
  )
}
