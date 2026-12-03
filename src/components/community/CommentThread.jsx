import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Flag, Loader2, Send, Trash2 } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import {
  COMMENT_MAX,
  addComment,
  deleteOwnComment,
  fetchComments,
  validateComment,
} from '../../services/community.js'
import { Button } from '../ui/Button.jsx'
import { Avatar } from './Avatar.jsx'
import { relativeTime, fullTime } from './relativeTime.js'

/** Flat comment list — no nested replies, by design. */
export function CommentThread({ postId, onCountChange, onSignIn, onReport }) {
  const { t } = useLang()
  const { isAuthenticated, user, profile } = useAuth()
  const [comments, setComments] = useState([])
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const locale = t.locale ?? 'en-IN'

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    fetchComments(postId)
      .then((rows) => !cancelled && setComments(rows))
      .catch(() => !cancelled && setComments([]))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [postId])

  const submit = async () => {
    setError(null)
    const { valid, error: why } = validateComment(draft)
    if (!valid) {
      setError(t.feed.comments.errors[why] ?? t.feed.comments.errors.required)
      return
    }
    setBusy(true)
    try {
      const id = await addComment(postId, user, profile, draft)
      setComments((prev) => [
        ...prev,
        {
          id,
          postId,
          userId: user.uid,
          handle: profile?.handle ?? 'member',
          content: draft.trim(),
          createdAt: Date.now(),
        },
      ])
      setDraft('')
      onCountChange?.(1)
    } catch {
      setError(t.feed.comments.errors.saveFailed)
    } finally {
      setBusy(false)
    }
  }

  const remove = async (commentId) => {
    const snapshot = comments
    setComments((prev) => prev.filter((c) => c.id !== commentId))
    onCountChange?.(-1)
    try {
      await deleteOwnComment(postId, commentId, user.uid)
    } catch {
      // Put it back if the write was refused.
      setComments(snapshot)
      onCountChange?.(1)
    }
  }

  const remaining = COMMENT_MAX - draft.length

  return (
    <div className="border-t hairline layer-1">
      {loading ? (
        <p className="flex items-center gap-2 px-5 py-5 text-[12.5px] faint">
          <Loader2 size={13} className="animate-spin" /> {t.feed.comments.loading}…
        </p>
      ) : comments.length === 0 ? (
        <p className="px-5 py-5 text-[12.5px] faint">{t.feed.comments.empty}</p>
      ) : (
        <ul className="divide-y divide-white/[0.05]">
          <AnimatePresence initial={false}>
            {comments.map((comment) => (
              <motion.li
                key={comment.id}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="group/c flex gap-3 px-5 py-3.5"
              >
                <Avatar handle={comment.handle} size={30} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[12.5px] font-semibold ink">@{comment.handle}</span>
                    <span className="text-[11px] faint" title={fullTime(comment.createdAt, locale)}>
                      {relativeTime(comment.createdAt, locale)}
                    </span>
                  </p>
                  <p className="mt-1 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed ink">
                    {comment.content}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1 opacity-0 transition group-hover/c:opacity-100 focus-within:opacity-100">
                  {isAuthenticated && comment.userId !== user?.uid && (
                    <button
                      type="button"
                      onClick={() => onReport?.({ kind: 'comment', targetId: comment.id, postId })}
                      aria-label={t.feed.comments.report}
                      title={t.feed.comments.report}
                      className="rounded-lg p-1.5 faint transition hover:layer-3 hover:text-caution-400"
                    >
                      <Flag size={12} strokeWidth={2.2} />
                    </button>
                  )}
                  {comment.userId === user?.uid && (
                    <button
                      type="button"
                      onClick={() => remove(comment.id)}
                      aria-label={t.feed.comments.delete}
                      title={t.feed.comments.delete}
                      className="rounded-lg p-1.5 faint transition hover:bg-danger-500/10 hover:text-danger-400"
                    >
                      <Trash2 size={12} strokeWidth={2.2} />
                    </button>
                  )}
                </div>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}

      {isAuthenticated ? (
        <div className="flex items-start gap-3 border-t hairline px-5 py-4">
          <Avatar handle={profile?.handle} size={30} />
          <div className="min-w-0 flex-1">
            <textarea
              value={draft}
              onChange={(e) => {
                setDraft(e.target.value.slice(0, COMMENT_MAX))
                setError(null)
              }}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !busy) submit()
              }}
              rows={2}
              placeholder={t.feed.comments.placeholder}
              className="w-full resize-none bg-transparent text-[13.5px] leading-relaxed ink placeholder:faint focus:outline-none"
            />
            {error && (
              <p role="alert" className="text-[12px] text-danger-400">
                {error}
              </p>
            )}
            <div className="mt-1.5 flex items-center justify-end gap-3">
              <span
                className={`font-mono text-[11px] tabular-nums ${remaining <= 40 ? 'text-caution-400' : 'faint'}`}
              >
                {remaining}
              </span>
              <Button variant="ghost" size="sm" onClick={submit} disabled={busy || !draft.trim()}>
                {busy ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} strokeWidth={2.3} />}
                {busy ? t.feed.comments.posting : t.feed.comments.submit}
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={onSignIn}
          className="w-full border-t hairline px-5 py-4 text-left text-[12.5px] text-mint-400/85 transition hover:text-mint-300"
        >
          {t.feed.comments.signedOut}
        </button>
      )}
    </div>
  )
}
