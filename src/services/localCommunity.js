/**
 * Posts, comments, likes and saves for local mode.
 *
 * Same operations and the same invariants as the Firestore layer — one like per
 * person, counters that move only with the row that justifies them, and no
 * email address on anything public — enforced here in code because there are no
 * security rules in a browser.
 */
import { KEYS, newId, read, save } from './localStore.js'
import { CATEGORY_IDS } from '../data/postCategories.js'
import { generateHandle } from '../data/handles.js'
import { SAMPLE_POSTS } from '../data/samplePosts.js'

const POST_MAX = 500
const COMMENT_MAX = 300

const loadPosts = () => read(KEYS.posts, [])
const loadComments = () => read(KEYS.comments, [])
const loadLikes = () => read(KEYS.likes, [])
const loadSaves = () => read(KEYS.saves, [])

const likeKey = (postId, uid) => `${postId}_${uid}`

/* ------------------------------------------------------------------ users */

/** The local profile lives alongside the account record. */
export function localEnsureProfile(user) {
  const users = read(KEYS.users, {})
  const record = users[user.uid]
  if (!record) return null
  if (!record.handle) {
    record.handle = generateHandle()
    users[user.uid] = record
    save(KEYS.users, users)
  }
  return {
    id: user.uid,
    handle: record.handle,
    email: record.email,
    createdAt: { toDate: () => new Date(record.createdAt) },
    postCount: loadPosts().filter((p) => p.userId === user.uid).length,
  }
}

export function localGetProfile(uid) {
  const users = read(KEYS.users, {})
  const record = users[uid]
  if (!record) return null
  return {
    id: uid,
    handle: record.handle,
    email: record.email,
    createdAt: { toDate: () => new Date(record.createdAt) },
    postCount: loadPosts().filter((p) => p.userId === uid).length,
  }
}

/** Renames the author everywhere, exactly as the Firestore batch does. */
export function localUpdateHandle(uid, handle) {
  const users = read(KEYS.users, {})
  if (!users[uid]) return handle
  users[uid].handle = handle
  save(KEYS.users, users)

  save(KEYS.posts, loadPosts().map((p) => (p.userId === uid ? { ...p, handle } : p)))
  save(KEYS.comments, loadComments().map((c) => (c.userId === uid ? { ...c, handle } : c)))
  return handle
}

/* ------------------------------------------------------------------ posts */

export function localCreatePost(user, profile, { content, category }) {
  const posts = loadPosts()
  const post = {
    id: newId('post'),
    userId: user.uid,
    handle: profile?.handle ?? 'member',
    content: String(content).trim().slice(0, POST_MAX),
    category: CATEGORY_IDS.includes(category) ? category : 'general',
    createdAt: Date.now(),
    likesCount: 0,
    commentsCount: 0,
    flagCount: 0,
    status: 'visible',
    sample: false,
  }
  posts.unshift(post)
  save(KEYS.posts, posts)
  return post.id
}

export function localDeletePost(postId) {
  save(KEYS.posts, loadPosts().filter((p) => p.id !== postId))
  save(KEYS.comments, loadComments().filter((c) => c.postId !== postId))
  save(KEYS.likes, loadLikes().filter((l) => l.postId !== postId))
  save(KEYS.saves, loadSaves().filter((s) => s.postId !== postId))
}

const ORDER = {
  latest: (a, b) => b.createdAt - a.createdAt,
  foryou: (a, b) => b.createdAt - a.createdAt,
  popular: (a, b) => b.likesCount - a.likesCount || b.createdAt - a.createdAt,
}

/** Offset paging — the local set is small, so a cursor buys nothing. */
export function localFetchFeed({ tab = 'foryou', category = null, uid = null, cursor = null, pageSize = 12 }) {
  let rows = loadPosts().filter((p) => p.status !== 'removed')
  if (tab === 'mine') rows = uid ? rows.filter((p) => p.userId === uid) : []
  if (category) rows = rows.filter((p) => p.category === category)
  rows.sort(ORDER[tab] ?? ORDER.latest)

  const start = typeof cursor === 'number' ? cursor : 0
  const page = rows.slice(start, start + pageSize)
  const nextCursor = start + page.length
  return {
    posts: page.map((p) => ({ ...p })),
    cursor: nextCursor < rows.length ? nextCursor : null,
    done: nextCursor >= rows.length,
  }
}

export function localFetchPost(postId) {
  const post = loadPosts().find((p) => p.id === postId)
  return post ? { ...post } : null
}

export function localFetchSaved(uid) {
  const saved = loadSaves().filter((s) => s.userId === uid)
  const byId = new Map(loadPosts().map((p) => [p.id, p]))
  return saved
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((s) => byId.get(s.postId))
    .filter(Boolean)
    .map((p) => ({ ...p, savedByMe: true }))
}

export function localInteractions(uid, postIds) {
  const ids = new Set(postIds)
  return {
    liked: new Set(loadLikes().filter((l) => l.userId === uid && ids.has(l.postId)).map((l) => l.postId)),
    saved: new Set(loadSaves().filter((s) => s.userId === uid && ids.has(s.postId)).map((s) => s.postId)),
  }
}

/* ------------------------------------------------------- likes and saves */

export function localToggleLike(postId, uid, currentlyLiked) {
  const likes = loadLikes()
  const key = likeKey(postId, uid)
  const exists = likes.some((l) => l.id === key)

  // The stored rows are the source of truth, not the caller's optimistic flag:
  // a duplicate like is impossible because the row id already exists.
  if (currentlyLiked || exists) {
    save(KEYS.likes, likes.filter((l) => l.id !== key))
    bumpPost(postId, { likesCount: -1 })
    return false
  }
  likes.push({ id: key, postId, userId: uid, createdAt: Date.now() })
  save(KEYS.likes, likes)
  bumpPost(postId, { likesCount: 1 })
  return true
}

export function localToggleSave(postId, uid, currentlySaved) {
  const saves = loadSaves()
  const key = likeKey(postId, uid)
  const exists = saves.some((s) => s.id === key)
  if (currentlySaved || exists) {
    save(KEYS.saves, saves.filter((s) => s.id !== key))
    return false
  }
  saves.push({ id: key, postId, userId: uid, createdAt: Date.now() })
  save(KEYS.saves, saves)
  return true
}

/** Counters are recomputed, never incremented blindly, so they cannot drift. */
function bumpPost(postId, deltas) {
  const posts = loadPosts()
  const index = posts.findIndex((p) => p.id === postId)
  if (index === -1) return
  const post = posts[index]
  if (deltas.likesCount) post.likesCount = loadLikes().filter((l) => l.postId === postId).length
  if (deltas.commentsCount) post.commentsCount = loadComments().filter((c) => c.postId === postId).length
  posts[index] = post
  save(KEYS.posts, posts)
}

/* --------------------------------------------------------------- comments */

export function localFetchComments(postId) {
  return loadComments()
    .filter((c) => c.postId === postId)
    .sort((a, b) => a.createdAt - b.createdAt)
    .map((c) => ({ ...c }))
}

export function localAddComment(postId, user, profile, text) {
  const comments = loadComments()
  const comment = {
    id: newId('cmt'),
    postId,
    userId: user.uid,
    handle: profile?.handle ?? 'member',
    content: String(text).trim().slice(0, COMMENT_MAX),
    createdAt: Date.now(),
  }
  comments.push(comment)
  save(KEYS.comments, comments)
  bumpPost(postId, { commentsCount: 1 })
  return comment.id
}

export function localDeleteComment(postId, commentId, uid) {
  const comments = loadComments()
  const target = comments.find((c) => c.id === commentId)
  // Ownership is enforced here because there are no security rules locally.
  if (!target || target.userId !== uid) return false
  save(KEYS.comments, comments.filter((c) => c.id !== commentId))
  bumpPost(postId, { commentsCount: -1 })
  return true
}

/* ------------------------------------------------------------ moderation */

export function localReport({ kind, targetId, postId, uid, reason }) {
  const reports = read(KEYS.reports, [])
  const key = `${targetId}_${uid}`
  if (!reports.some((r) => r.id === key)) {
    reports.push({ id: key, kind, targetId, postId, reportedBy: uid, reason, createdAt: Date.now() })
    save(KEYS.reports, reports)
  }
  if (kind === 'post') {
    const posts = loadPosts()
    const index = posts.findIndex((p) => p.id === targetId)
    if (index !== -1) {
      posts[index] = {
        ...posts[index],
        flagCount: (posts[index].flagCount ?? 0) + 1,
        status: 'flagged',
      }
      save(KEYS.posts, posts)
    }
  }
}

/* ------------------------------------------------------------- seeding */

/**
 * Drops the sample posts in once, on the first visit, so an empty local feed
 * has something to read. They carry `sample: true` and the UI labels them.
 */
export function localSeedOnce() {
  if (read(KEYS.seeded, false)) return
  save(KEYS.seeded, true)
  if (loadPosts().length > 0) return

  const now = Date.now()
  save(
    KEYS.posts,
    SAMPLE_POSTS.map((entry) => ({
      id: newId('sample'),
      userId: `sample_${entry.handle}`,
      handle: entry.handle,
      content: entry.content,
      category: entry.category,
      createdAt: now - entry.ageMinutes * 60_000,
      likesCount: 0,
      commentsCount: 0,
      flagCount: 0,
      status: 'visible',
      sample: true,
    })),
  )
}
