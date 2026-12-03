import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, PenLine, Send, Type } from 'lucide-react'
import { useLang } from '../../i18n/LanguageContext.jsx'
import { useAuth } from '../../auth/AuthContext.jsx'
import { POST_CATEGORIES } from '../../data/postCategories.js'
import { POST_COOLDOWN_MS, POST_MAX, createPost, validatePost } from '../../services/community.js'
import { Button } from '../ui/Button.jsx'
import { Avatar } from './Avatar.jsx'

/**
 * The post composer. Text only, by product rule — there is no file input
 * anywhere in this component, and the note under it says so explicitly.
 */
export function Composer({ onPublished, onSignIn, autoFocus = false }) {
  const { t, pick } = useLang()
  const { isAuthenticated, user, profile } = useAuth()
  const [content, setContent] = useState('')
  const [category, setCategory] = useState('general')
  const [open, setOpen] = useState(autoFocus)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const lastPost = useRef({ at: 0, content: '' })
  const areaRef = useRef(null)

  useEffect(() => {
    if (open && autoFocus) areaRef.current?.focus()
  }, [open, autoFocus])

  const remaining = POST_MAX - content.length
  const over = remaining < 0
  const ratio = Math.min(1, content.length / POST_MAX)

  const publish = async () => {
    setError(null)
    const { valid, errors } = validatePost({ content, category })
    if (!valid) {
      setError(t.feed.composer.errors[errors.content ?? errors.category] ?? t.feed.composer.errors.required)
      return
    }
    // Spam guards the security rules cannot express: a cooldown and a
    // same-text repeat check.
    const now = Date.now()
    if (now - lastPost.current.at < POST_COOLDOWN_MS) {
      setError(t.feed.composer.cooldown)
      return
    }
    if (content.trim() === lastPost.current.content) {
      setError(t.feed.composer.duplicate)
      return
    }

    setBusy(true)
    try {
      const id = await createPost(user, profile, { content, category })
      lastPost.current = { at: now, content: content.trim() }
      setContent('')
      setCategory('general')
      setOpen(false)
      onPublished?.(id)
    } catch (err) {
      setError(err?.errors ? t.feed.composer.errors.required : t.feed.composer.errors.saveFailed)
    } finally {
      setBusy(false)
    }
  }

  if (!isAuthenticated) {
    return (
      <div className="surface flex flex-wrap items-center justify-between gap-4 p-5">
        <p className="flex items-center gap-2.5 text-[13.5px] dim">
          <PenLine size={15} className="text-mint-400" strokeWidth={2.1} />
          {t.feed.composer.signedOut}
        </p>
        <Button variant="mint" size="sm" onClick={onSignIn}>
          {t.auth.signInToPost}
        </Button>
      </div>
    )
  }

  return (
    <div className="surface overflow-hidden">
      <div className="flex gap-3.5 p-5">
        <Avatar handle={profile?.handle} size={42} />
        <div className="min-w-0 flex-1">
          <textarea
            ref={areaRef}
            value={content}
            onChange={(e) => {
              setContent(e.target.value.slice(0, POST_MAX + 40))
              setError(null)
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !busy) publish()
            }}
            rows={open ? 4 : 2}
            placeholder={t.feed.composer.placeholder}
            className="w-full resize-none bg-transparent text-[15px] leading-relaxed ink placeholder:faint focus:outline-none"
          />

          <AnimatePresence>
            {open && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22, ease: 'easeOut' }}
                className="overflow-hidden"
              >
                <div className="pt-3">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.13em] faint">
                    {t.feed.composer.category}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {POST_CATEGORIES.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setCategory(c.id)}
                        aria-pressed={category === c.id}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition ${
                          category === c.id
                            ? 'border-[var(--edge-strong)] layer-3 text-white'
                            : 'hairline layer-1 dim hover:hairline'
                        }`}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: c.color }}
                          aria-hidden="true"
                        />
                        {pick(c.label)}
                      </button>
                    ))}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {error && (
            <p role="alert" className="mt-3 text-[12.5px] text-danger-400">
              {error}
            </p>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t hairline px-5 py-3.5">
        <p className="flex items-center gap-1.5 text-[11px] faint">
          <Type size={11} strokeWidth={2.3} />
          {t.feed.composer.textOnly}
        </p>
        <div className="flex items-center gap-3">
          <CharRing ratio={ratio} remaining={remaining} over={over} />
          {open && (
            <Button
              variant="quiet"
              size="sm"
              onClick={() => {
                setContent('')
                setOpen(false)
                setError(null)
              }}
              disabled={busy}
            >
              {t.feed.composer.cancel}
            </Button>
          )}
          <Button variant="mint" size="sm" onClick={publish} disabled={busy || !content.trim() || over}>
            {busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} strokeWidth={2.3} />}
            {busy ? t.feed.composer.publishing : t.feed.composer.publish}
          </Button>
        </div>
      </div>
    </div>
  )
}

/** Circular character counter, the way a social composer shows it. */
function CharRing({ ratio, remaining, over }) {
  const r = 9
  const c = 2 * Math.PI * r
  const colour = over ? '#F2555A' : remaining <= 60 ? '#F5A524' : '#2DCB97'
  return (
    <span className="flex items-center gap-1.5" aria-live="polite">
      <svg width="24" height="24" viewBox="0 0 24 24" className="-rotate-90" aria-hidden="true">
        <circle cx="12" cy="12" r={r} fill="none" strokeWidth="2.5" className="stroke-white/[0.09]" />
        <circle
          cx="12"
          cy="12"
          r={r}
          fill="none"
          strokeWidth="2.5"
          strokeLinecap="round"
          stroke={colour}
          strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(1, ratio))}
        />
      </svg>
      {remaining <= 60 && (
        <span className={`font-mono text-[11px] tabular-nums ${over ? 'text-danger-400' : 'text-caution-400'}`}>
          {remaining}
        </span>
      )}
    </span>
  )
}
