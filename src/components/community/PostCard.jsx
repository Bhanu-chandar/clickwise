import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import {
  Bookmark,
  Check,
  Flag,
  Sprout,
  Heart,
  Link2,
  MessageCircle,
  MoreHorizontal,
  ShieldAlert,
  Trash2,
} from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { categoryById } from '../../data/postCategories.js'
import { POST_STATUS, deleteOwnPost, toggleLike, toggleSave } from '../../services/community.js'
import { Avatar } from './Avatar.jsx'
import { CommentThread } from './CommentThread.jsx'
import { relativeTime, fullTime } from './relativeTime.js'

/**
 * One post. Kept deliberately compact — a hairline row rather than a big card,
 * so a column of them reads like a feed instead of a stack of boxes.
 */
export function PostCard({ post, onChanged, onRemoved, onSignIn, onReport, openComments = false }) {
  const { t, pick } = useLang()
  const { isAuthenticated, user } = useAuth()
  const [liked, setLiked] = useState(post.likedByMe)
  const [likes, setLikes] = useState(post.likesCount)
  const [saved, setSaved] = useState(post.savedByMe)
  const [comments, setComments] = useState(post.commentsCount)
  const [showComments, setShowComments] = useState(openComments)
  const [menuOpen, setMenuOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [copied, setCopied] = useState(false)
  const [actionError, setActionError] = useState(null)
  const menuRef = useRef(null)
  const locale = t.locale ?? 'en-IN'

  const category = categoryById(post.category)
  const mine = isAuthenticated && post.userId === user?.uid

  useEffect(() => {
    setLiked(post.likedByMe)
    setSaved(post.savedByMe)
    setLikes(post.likesCount)
    setComments(post.commentsCount)
  }, [post.likedByMe, post.savedByMe, post.likesCount, post.commentsCount])

  useEffect(() => {
    if (!menuOpen) return
    const onDown = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false)
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [menuOpen])

  useEffect(() => {
    if (!copied) return
    const id = setTimeout(() => setCopied(false), 1800)
    return () => clearTimeout(id)
  }, [copied])

  /** Optimistic like, rolled back if the write is refused. */
  const like = async () => {
    if (!isAuthenticated) return onSignIn?.()
    const was = liked
    setLiked(!was)
    setLikes((n) => n + (was ? -1 : 1))
    try {
      await toggleLike(post.id, user.uid, was)
      onChanged?.(post.id, { likedByMe: !was, likesCount: likes + (was ? -1 : 1) })
    } catch {
      setLiked(was)
      setLikes((n) => n + (was ? 1 : -1))
    }
  }

  const save = async () => {
    if (!isAuthenticated) return onSignIn?.()
    const was = saved
    setSaved(!was)
    setMenuOpen(false)
    try {
      await toggleSave(post.id, user.uid, was)
      onChanged?.(post.id, { savedByMe: !was })
    } catch {
      setSaved(was)
    }
  }

  const copyLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}#/community?post=${post.id}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
    } catch {
      /* clipboard can be blocked; the button simply does not confirm */
    }
    setMenuOpen(false)
  }

  const remove = async () => {
    setConfirming(false)
    setMenuOpen(false)
    setActionError(null)
    try {
      await deleteOwnPost(post.id)
      onRemoved?.(post.id)
    } catch {
      // Never fail silently: the user pressed Delete and deserves to know.
      setActionError(t.feed.post.deleteFailed)
    }
  }

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 0.61, 0.36, 1] }}
      id={`post-${post.id}`}
      className="surface group overflow-hidden transition-colors duration-200 hover:border-[var(--edge-strong)]"
    >
      <div className="flex gap-3.5 p-5">
        <Avatar handle={post.handle} size={42} />

        <div className="min-w-0 flex-1">
          {/* ---------------------------------------------------- header */}
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="truncate text-[13.5px] font-semibold ink-strong">@{post.handle}</span>
                {mine && (
                  <span className="rounded-full border border-mint-400/25 bg-mint-500/[0.09] px-1.5 py-px text-[9.5px] font-bold uppercase tracking-[0.08em] text-mint-300">
                    {t.feed.post.you}
                  </span>
                )}
                {post.sample && (
                  <span
                    title={t.feed.local.sampleNote}
                    className="inline-flex items-center gap-1 rounded-full border hairline layer-3 px-1.5 py-px text-[9.5px] font-bold uppercase tracking-[0.08em] dim"
                  >
                    <Sprout size={9} strokeWidth={2.6} />
                    {t.feed.local.samplePost}
                  </span>
                )}
                <span className="faint" aria-hidden="true">
                  ·
                </span>
                <span className="text-[11.5px] faint" title={fullTime(post.createdAt, locale)}>
                  {relativeTime(post.createdAt, locale)}
                </span>
              </p>
              <span
                className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.07em]"
                style={{
                  color: category.color,
                  borderColor: `${category.color}3d`,
                  backgroundColor: `${category.color}12`,
                }}
              >
                {pick(category.label)}
              </span>
            </div>

            {/* ------------------------------------------------- menu */}
            <div className="relative shrink-0" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-label={t.feed.post.more}
                aria-expanded={menuOpen}
                className="rounded-lg p-1.5 faint transition hover:layer-3 hover:text-white"
              >
                <MoreHorizontal size={16} />
              </button>

              <AnimatePresence>
                {menuOpen && (
                  <motion.div
                    role="menu"
                    initial={{ opacity: 0, y: -6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -6, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="surface-raised absolute right-0 top-9 z-30 w-52 overflow-hidden p-1.5"
                  >
                    <MenuItem icon={Link2} onClick={copyLink} label={t.feed.post.share} />
                    <MenuItem
                      icon={Bookmark}
                      onClick={save}
                      label={saved ? t.feed.post.unsave : t.feed.post.save}
                      active={saved}
                    />
                    {!mine && (
                      <MenuItem
                        icon={Flag}
                        onClick={() => {
                          setMenuOpen(false)
                          if (!isAuthenticated) return onSignIn?.()
                          onReport?.({ kind: 'post', targetId: post.id, postId: post.id })
                        }}
                        label={t.feed.post.report}
                        tone="caution"
                      />
                    )}
                    {mine && (
                      <MenuItem
                        icon={Trash2}
                        onClick={() => {
                          setMenuOpen(false)
                          setConfirming(true)
                        }}
                        label={t.feed.post.delete}
                        tone="danger"
                      />
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* --------------------------------------------------- content */}
          <p className="mt-3 whitespace-pre-wrap break-words text-[14.5px] leading-[1.7] ink">
            {post.content}
          </p>

          {actionError && (
            <p role="alert" className="mt-3 rounded-xl border border-danger-400/25 bg-danger-500/[0.08] px-3 py-2 text-[12px] text-danger-400">
              {actionError}
            </p>
          )}

          {post.status === POST_STATUS.flagged && (
            <p className="mt-3 flex items-start gap-2 rounded-xl border border-caution-400/20 bg-caution-500/[0.06] px-3 py-2 text-[11.5px] leading-relaxed text-caution-400">
              <ShieldAlert size={12} className="mt-0.5 shrink-0" strokeWidth={2.3} />
              <span>
                <strong className="font-semibold">{t.feed.post.flagged}.</strong> {t.feed.post.flaggedBody}
              </span>
            </p>
          )}

          {/* --------------------------------------------------- actions */}
          <div className="mt-3.5 flex items-center gap-1">
            <Action
              icon={Heart}
              label={t.feed.post.like}
              count={likes}
              active={liked}
              activeClass="text-danger-400"
              fill={liked}
              onClick={like}
            />
            <Action
              icon={MessageCircle}
              label={t.feed.post.comment}
              count={comments}
              active={showComments}
              activeClass="text-mint-300"
              onClick={() => setShowComments((v) => !v)}
            />
            <Action
              icon={copied ? Check : Link2}
              label={copied ? t.feed.post.copied : t.feed.post.share}
              active={copied}
              activeClass="text-mint-300"
              onClick={copyLink}
            />
            {saved && (
              <span className="ml-auto flex items-center gap-1.5 text-[11px] text-mint-300/80">
                <Bookmark size={11} fill="currentColor" strokeWidth={0} />
                {t.feed.post.saved}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ delete confirm */}
      <AnimatePresence>
        {confirming && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-danger-400/20 bg-danger-500/[0.05]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
              <p className="text-[12.5px] ink">{t.feed.post.deleteConfirm}</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirming(false)}
                  className="rounded-full border hairline px-3 py-1.5 text-[12px] font-semibold dim transition hover:layer-3"
                >
                  {t.feed.post.deleteNo}
                </button>
                <button
                  type="button"
                  onClick={remove}
                  className="rounded-full border border-danger-400/30 bg-danger-500/15 px-3 py-1.5 text-[12px] font-semibold text-danger-400 transition hover:bg-danger-500/25"
                >
                  {t.feed.post.deleteYes}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ---------------------------------------------------- comments */}
      <AnimatePresence initial={false}>
        {showComments && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.26, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <CommentThread
              postId={post.id}
              onCountChange={(delta) => {
                setComments((n) => Math.max(0, n + delta))
                onChanged?.(post.id, { commentsCount: Math.max(0, comments + delta) })
              }}
              onSignIn={onSignIn}
              onReport={onReport}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </motion.article>
  )
}

function Action({ icon: Icon, label, count, active, activeClass, fill, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={active}
      className={`group/a inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
        active ? activeClass : 'faint hover:dim'
      }`}
    >
      <Icon
        size={15}
        strokeWidth={2.1}
        fill={fill ? 'currentColor' : 'none'}
        className="transition-transform duration-200 group-hover/a:scale-110"
      />
      {typeof count === 'number' && count > 0 && <span className="tabular-nums">{count}</span>}
    </button>
  )
}

function MenuItem({ icon: Icon, label, onClick, tone, active }) {
  const tones = {
    danger: 'text-danger-400/90 hover:bg-danger-500/10 hover:text-danger-400',
    caution: 'text-caution-400/90 hover:bg-caution-500/10 hover:text-caution-400',
  }
  return (
    <button
      type="button"
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-[13px] transition ${
        tones[tone] ?? 'dim hover:layer-3 hover:text-white'
      }`}
    >
      <Icon size={14} strokeWidth={2.1} fill={active ? 'currentColor' : 'none'} />
      {label}
    </button>
  )
}
