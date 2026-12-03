/**
 * Data layer for the ClickWise Community feed.
 *
 * Two backends sit behind one API. With a Firebase project configured every
 * call goes to Firestore and the security rules apply. Without one, the app
 * runs in LOCAL MODE against this browser's storage — fully functional, but
 * private to this device. `isLocalMode` tells the UI which it is, and the UI
 * says so plainly rather than implying posts are shared.
 *
 * Three invariants are enforced here *and* in firestore.rules, so a bug in one
 * cannot break the other:
 *   1. A post never carries the author's email address — only their handle.
 *   2. likesCount and commentsCount move only alongside the matching
 *      postLikes / comments document, in the same atomic batch.
 *   3. A user can like a post at most once: the like document id is
 *      `${postId}_${uid}`, so a duplicate is impossible by construction.
 */
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  increment,
  limit as fsLimit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore'
import { isFirebaseConfigured } from './firebase.js'
import { db } from './firestore.js'
import * as local from './localCommunity.js'
import { CATEGORY_IDS } from '../data/postCategories.js'
import { HANDLE_RE, avatarHue, generateHandle, initialsFor, normaliseHandle } from '../data/handles.js'

export const POSTS = 'posts'
export const COMMENTS = 'comments'
export const LIKES = 'postLikes'
export const SAVES = 'savedPosts'
export const USERS = 'users'
export const FLAGS = 'contentReports'

export const POST_MAX = 500
export const COMMENT_MAX = 300
export const PAGE_SIZE = 12

/** Posts stay visible when flagged; a moderator decides whether to remove them. */
export const POST_STATUS = { visible: 'visible', flagged: 'flagged', removed: 'removed' }

/** Client-side spam guard. The rules cannot time-limit, so this does. */
export const POST_COOLDOWN_MS = 30_000

/** True when no Firebase project is configured and storage is this browser. */
export const isLocalMode = !isFirebaseConfigured

function assertReady() {
  if (!db) throw new Error('Firestore is unavailable.')
}

const millis = (value) => {
  if (!value) return null
  if (typeof value?.toMillis === 'function') return value.toMillis()
  if (value instanceof Date) return value.getTime()
  return typeof value === 'number' ? value : null
}

const likeId = (postId, uid) => `${postId}_${uid}`

/* ------------------------------------------------------------------ users */

/**
 * Creates the profile on first sign-in with a generated public handle.
 * The email address is stored here and nowhere else — never on a post.
 */
export async function ensureUserProfile(user) {
  if (isLocalMode) {
    local.localSeedOnce()
    return local.localEnsureProfile(user)
  }
  assertReady()
  const ref = doc(db, USERS, user.uid)
  const existing = await getDoc(ref)
  if (existing.exists()) return { id: ref.id, ...existing.data() }

  const handle = generateHandle()
  const profile = {
    handle,
    email: user.email ?? null,
    createdAt: serverTimestamp(),
    postCount: 0,
  }
  await setDoc(ref, profile)
  return { id: ref.id, ...profile }
}

export async function getUserProfile(uid) {
  if (isLocalMode) return local.localGetProfile(uid)
  assertReady()
  const snap = await getDoc(doc(db, USERS, uid))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

export function validateHandle(raw) {
  const handle = normaliseHandle(raw)
  if (!handle) return { valid: false, error: 'required', handle }
  if (!HANDLE_RE.test(handle)) return { valid: false, error: 'handleShape', handle }
  return { valid: true, handle }
}

/** Renames the author on every post and comment they own, so the feed stays consistent. */
export async function updateHandle(uid, raw) {
  const { valid, error, handle } = validateHandle(raw)
  if (!valid) throw Object.assign(new Error('invalid-handle'), { error })
  if (isLocalMode) return local.localUpdateHandle(uid, handle)
  assertReady()

  const batch = writeBatch(db)
  batch.update(doc(db, USERS, uid), { handle })

  const [posts, comments] = await Promise.all([
    getDocs(query(collection(db, POSTS), where('userId', '==', uid), fsLimit(300))),
    getDocs(query(collection(db, COMMENTS), where('userId', '==', uid), fsLimit(300))),
  ])
  for (const snap of [...posts.docs, ...comments.docs]) batch.update(snap.ref, { handle })

  await batch.commit()
  return handle
}

/* ------------------------------------------------------------------ posts */

export function validatePost({ content, category }) {
  const errors = {}
  const text = String(content ?? '').trim()
  if (!text) errors.content = 'required'
  else if (text.length < 10) errors.content = 'tooShort'
  else if (text.length > POST_MAX) errors.content = 'tooLong'
  if (!CATEGORY_IDS.includes(category)) errors.category = 'required'
  return { valid: Object.keys(errors).length === 0, errors }
}

/** Shapes a document into the only form the feed is allowed to render. */
export function toPublicPost(snapshot, { likedByMe = false, savedByMe = false } = {}) {
  // Accepts a Firestore snapshot or a plain local-mode row.
  const d = (typeof snapshot.data === 'function' ? snapshot.data() : snapshot) ?? {}
  return {
    id: snapshot.id,
    userId: d.userId ?? null,
    handle: d.handle ?? 'member',
    sample: Boolean(d.sample),
    content: typeof d.content === 'string' ? d.content.slice(0, POST_MAX) : '',
    category: CATEGORY_IDS.includes(d.category) ? d.category : 'general',
    createdAt: millis(d.createdAt),
    likesCount: Math.max(0, Number(d.likesCount) || 0),
    commentsCount: Math.max(0, Number(d.commentsCount) || 0),
    status: d.status ?? POST_STATUS.visible,
    flagCount: Number(d.flagCount) || 0,
    likedByMe,
    savedByMe,
  }
}

export function toPublicComment(snapshot) {
  const d = (typeof snapshot.data === 'function' ? snapshot.data() : snapshot) ?? {}
  return {
    id: snapshot.id,
    postId: d.postId ?? null,
    userId: d.userId ?? null,
    handle: d.handle ?? 'member',
    content: typeof d.content === 'string' ? d.content.slice(0, COMMENT_MAX) : '',
    createdAt: millis(d.createdAt),
  }
}

export async function createPost(user, profile, { content, category }) {
  const { valid, errors } = validatePost({ content, category })
  if (!valid) throw Object.assign(new Error('invalid-post'), { errors })
  if (isLocalMode) return local.localCreatePost(user, profile, { content, category })
  assertReady()

  const ref = await addDoc(collection(db, POSTS), {
    userId: user.uid,
    handle: profile?.handle ?? 'member',
    content: String(content).trim().slice(0, POST_MAX),
    category,
    createdAt: serverTimestamp(),
    likesCount: 0,
    commentsCount: 0,
    flagCount: 0,
    status: POST_STATUS.visible,
  })
  return ref.id
}

export async function deleteOwnPost(postId) {
  if (isLocalMode) return local.localDeletePost(postId)
  assertReady()
  // Comments and likes are removed first so no orphans survive the post.
  const [comments, likes] = await Promise.all([
    getDocs(query(collection(db, COMMENTS), where('postId', '==', postId), fsLimit(400))),
    getDocs(query(collection(db, LIKES), where('postId', '==', postId), fsLimit(400))),
  ])
  const batch = writeBatch(db)
  for (const snap of [...comments.docs, ...likes.docs]) batch.delete(snap.ref)
  batch.delete(doc(db, POSTS, postId))
  await batch.commit()
}

/* ------------------------------------------------------------- feed reads */

const FEED_ORDER = {
  latest: ['createdAt', 'desc'],
  foryou: ['createdAt', 'desc'],
  popular: ['likesCount', 'desc'],
}

/**
 * One page of the feed. `cursor` is the last document snapshot of the previous
 * page, which is how Firestore paginates without offsets.
 */
export async function fetchFeed({ tab = 'foryou', category = null, uid = null, cursor = null, pageSize = PAGE_SIZE } = {}) {
  if (isLocalMode) {
    local.localSeedOnce()
    return local.localFetchFeed({ tab, category, uid, cursor, pageSize })
  }
  assertReady()
  const clauses = [where('status', 'in', [POST_STATUS.visible, POST_STATUS.flagged])]
  if (tab === 'mine') {
    if (!uid) return { posts: [], cursor: null, done: true }
    clauses.push(where('userId', '==', uid))
  }
  if (category) clauses.push(where('category', '==', category))

  const [field, direction] = FEED_ORDER[tab] ?? FEED_ORDER.latest
  const parts = [collection(db, POSTS), ...clauses, orderBy(field, direction)]
  // A secondary sort keeps "popular" stable when several posts tie on likes.
  if (field !== 'createdAt') parts.push(orderBy('createdAt', 'desc'))
  if (cursor) parts.push(startAfter(cursor))
  parts.push(fsLimit(pageSize))

  const snap = await getDocs(query(...parts))
  const docs = snap.docs
  const posts = docs.map((d) => toPublicPost(d))

  return {
    posts,
    raw: docs,
    cursor: docs.length ? docs[docs.length - 1] : null,
    done: docs.length < pageSize,
  }
}

/** Posts the user has saved. Read separately because saves are per-user docs. */
export async function fetchSavedPosts(uid, { max = 60 } = {}) {
  if (isLocalMode) return local.localFetchSaved(uid)
  assertReady()
  const saves = await getDocs(
    query(collection(db, SAVES), where('userId', '==', uid), orderBy('createdAt', 'desc'), fsLimit(max)),
  )
  const ids = saves.docs.map((d) => d.data().postId).filter(Boolean)
  if (!ids.length) return []

  // `in` takes at most 30 values per query, so fetch in chunks.
  const chunks = []
  for (let i = 0; i < ids.length; i += 30) chunks.push(ids.slice(i, i + 30))
  const results = await Promise.all(
    chunks.map((chunk) => getDocs(query(collection(db, POSTS), where('__name__', 'in', chunk)))),
  )
  const order = new Map(ids.map((id, i) => [id, i]))
  return results
    .flatMap((snap) => snap.docs.map((d) => toPublicPost(d, { savedByMe: true })))
    .sort((a, b) => order.get(a.id) - order.get(b.id))
}

export async function fetchPost(postId) {
  if (isLocalMode) return local.localFetchPost(postId)
  assertReady()
  const snap = await getDoc(doc(db, POSTS, postId))
  return snap.exists() ? toPublicPost(snap) : null
}

/** Which of these posts the current user has already liked or saved. */
export async function fetchMyInteractions(uid, postIds) {
  if (!uid || !postIds.length) return { liked: new Set(), saved: new Set() }
  if (isLocalMode) return local.localInteractions(uid, postIds)
  assertReady()

  // Scoped by userId as well as postId: the security rules evaluate `list`
  // per returned document, so querying by document id for ids that may not
  // exist would leave `resource` null and fail the whole query.
  const chunks = []
  for (let i = 0; i < postIds.length; i += 30) chunks.push(postIds.slice(i, i + 30))
  const byOwner = (col, chunk) =>
    getDocs(query(collection(db, col), where('userId', '==', uid), where('postId', 'in', chunk)))

  const [likeSnaps, saveSnaps] = await Promise.all([
    Promise.all(chunks.map((c) => byOwner(LIKES, c))),
    Promise.all(chunks.map((c) => byOwner(SAVES, c))),
  ])
  return {
    liked: new Set(likeSnaps.flatMap((s) => s.docs.map((d) => d.data().postId))),
    saved: new Set(saveSnaps.flatMap((s) => s.docs.map((d) => d.data().postId))),
  }
}

/* ------------------------------------------------------------------ likes */

/**
 * Toggles a like. The like document and the counter move in one batch, which is
 * exactly what the security rules check — the counter cannot drift.
 */
export async function toggleLike(postId, uid, currentlyLiked) {
  if (isLocalMode) return local.localToggleLike(postId, uid, currentlyLiked)
  assertReady()
  const batch = writeBatch(db)
  const likeRef = doc(db, LIKES, likeId(postId, uid))
  const postRef = doc(db, POSTS, postId)

  if (currentlyLiked) {
    batch.delete(likeRef)
    batch.update(postRef, { likesCount: increment(-1) })
  } else {
    batch.set(likeRef, { postId, userId: uid, createdAt: serverTimestamp() })
    batch.update(postRef, { likesCount: increment(1) })
  }
  await batch.commit()
  return !currentlyLiked
}

export async function toggleSave(postId, uid, currentlySaved) {
  if (isLocalMode) return local.localToggleSave(postId, uid, currentlySaved)
  assertReady()
  const ref = doc(db, SAVES, likeId(postId, uid))
  if (currentlySaved) await deleteDoc(ref)
  else await setDoc(ref, { postId, userId: uid, createdAt: serverTimestamp() })
  return !currentlySaved
}

/* --------------------------------------------------------------- comments */

export function validateComment(content) {
  const text = String(content ?? '').trim()
  if (!text) return { valid: false, error: 'required' }
  if (text.length < 2) return { valid: false, error: 'tooShort' }
  if (text.length > COMMENT_MAX) return { valid: false, error: 'tooLong' }
  return { valid: true, text }
}

export async function fetchComments(postId, { max = 50 } = {}) {
  if (isLocalMode) return local.localFetchComments(postId)
  assertReady()
  const snap = await getDocs(
    query(collection(db, COMMENTS), where('postId', '==', postId), orderBy('createdAt', 'asc'), fsLimit(max)),
  )
  return snap.docs.map(toPublicComment)
}

export async function addComment(postId, user, profile, content) {
  const { valid, error, text } = validateComment(content)
  if (!valid) throw Object.assign(new Error('invalid-comment'), { error })
  if (isLocalMode) return local.localAddComment(postId, user, profile, text)
  assertReady()

  const commentRef = doc(collection(db, COMMENTS))
  const batch = writeBatch(db)
  batch.set(commentRef, {
    postId,
    userId: user.uid,
    handle: profile?.handle ?? 'member',
    content: text,
    createdAt: serverTimestamp(),
  })
  batch.update(doc(db, POSTS, postId), { commentsCount: increment(1) })
  await batch.commit()
  return commentRef.id
}

export async function deleteOwnComment(postId, commentId, uid) {
  if (isLocalMode) {
    if (!local.localDeleteComment(postId, commentId, uid)) throw new Error('not-your-comment')
    return
  }
  assertReady()
  const batch = writeBatch(db)
  batch.delete(doc(db, COMMENTS, commentId))
  batch.update(doc(db, POSTS, postId), { commentsCount: increment(-1) })
  await batch.commit()
}

/* ------------------------------------------------------------- moderation */

/**
 * Flags content for review. Nothing is deleted automatically — a report raises
 * flagCount and files a record a moderator can act on.
 */
export async function reportContent({ kind, targetId, postId, uid, reason }) {
  if (isLocalMode) return local.localReport({ kind, targetId, postId, uid, reason })
  assertReady()
  const batch = writeBatch(db)
  batch.set(doc(db, FLAGS, `${targetId}_${uid}`), {
    kind,
    targetId,
    postId: postId ?? targetId,
    reportedBy: uid,
    reason: String(reason ?? '').slice(0, 200),
    createdAt: serverTimestamp(),
    resolved: false,
  })
  if (kind === 'post') {
    batch.update(doc(db, POSTS, targetId), { flagCount: increment(1), status: POST_STATUS.flagged })
  }
  await batch.commit()
}

/* -------------------------------------------------------------- insights */

/** Counts the whole collection without downloading it. */
export async function countPosts() {
  if (isLocalMode) return local.localFetchFeed({ pageSize: 9999 }).posts.length
  assertReady()
  const snap = await getCountFromServer(
    query(collection(db, POSTS), where('status', 'in', [POST_STATUS.visible, POST_STATUS.flagged])),
  )
  return snap.data().count
}

/**
 * Right-rail insights, derived entirely from documents that were actually read.
 * Returns empty structures when there is not enough data — never placeholders.
 */
export function summariseFeed(posts) {
  const byCategory = new Map()
  for (const post of posts) {
    byCategory.set(post.category, (byCategory.get(post.category) ?? 0) + 1)
  }
  const engaged = [...posts].sort(
    (a, b) => b.likesCount + b.commentsCount * 2 - (a.likesCount + a.commentsCount * 2),
  )
  return {
    total: posts.length,
    categories: [...byCategory.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([key, count]) => ({ key, count })),
    trending: engaged.filter((p) => p.likesCount + p.commentsCount > 0).slice(0, 4),
    mostLiked: [...posts].sort((a, b) => b.likesCount - a.likesCount).filter((p) => p.likesCount > 0).slice(0, 3),
    mostDiscussed: [...posts]
      .sort((a, b) => b.commentsCount - a.commentsCount)
      .filter((p) => p.commentsCount > 0)
      .slice(0, 3),
  }
}

/** Keyword search across the page of posts already loaded. */
export function searchPosts(posts, term) {
  const needle = String(term ?? '').trim().toLowerCase()
  if (!needle) return posts
  return posts.filter(
    (p) =>
      p.content.toLowerCase().includes(needle) ||
      p.handle.toLowerCase().includes(needle) ||
      p.category.includes(needle),
  )
}

export { avatarHue, initialsFor }
