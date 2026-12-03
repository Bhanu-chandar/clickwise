/**
 * Local-mode backend tests.
 *
 * Local mode is a real implementation, so it gets real tests: the same
 * invariants the Firestore rules enforce (one like per person, counters that
 * match the stored rows, ownership on delete) are checked here in code.
 *
 *   npm run test:local
 */
import assert from 'node:assert/strict'

/* A minimal localStorage and crypto so the browser module runs under Node. */
const store = new Map()
globalThis.window = {
  localStorage: {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  },
  addEventListener() {},
  removeEventListener() {},
}
// Node 20+ already exposes a read-only globalThis.crypto; only shim if absent.
if (!globalThis.crypto?.subtle) {
  const { webcrypto } = await import('node:crypto')
  Object.defineProperty(globalThis, 'crypto', { value: webcrypto, configurable: true })
}

const { KEYS, clearLocalData, hashPassword, newSalt } = await import('../src/services/localStore.js')
const { localRegister, localSignIn, localSignOut, currentLocalUser } = await import('../src/services/localAuth.js')
const local = await import('../src/services/localCommunity.js')

const results = []
const run = async (name, fn) => {
  try { await fn(); results.push(['PASS', name]) }
  catch (error) { results.push(['FAIL', `${name} — ${error.message.split('\n')[0]}`]) }
}

const reset = () => { store.clear() }

/* -------------------------------------------------------------- accounts */

await run('register creates an account and signs it in', async () => {
  reset()
  const result = await localRegister({ email: 'Alice@Example.com ', password: 'clickwise99' })
  assert.equal(result.ok, true)
  const user = currentLocalUser()
  assert.equal(user.email, 'alice@example.com', 'address is normalised')
  assert.equal(user.emailVerified, false, 'local mode cannot prove an address')
})

await run('the password is never stored in plain text', async () => {
  reset()
  await localRegister({ email: 'alice@example.com', password: 'clickwise99' })
  const raw = JSON.stringify(JSON.parse(store.get(KEYS.users)))
  assert.ok(!raw.includes('clickwise99'), 'plaintext password found in storage')
  assert.ok(/passwordHash/.test(raw))
})

await run('the same address cannot register twice', async () => {
  reset()
  await localRegister({ email: 'alice@example.com', password: 'clickwise99' })
  const second = await localRegister({ email: 'alice@example.com', password: 'another99' })
  assert.equal(second.ok, false)
  assert.equal(second.key, 'emailInUse')
})

await run('sign-in accepts the right password and rejects the wrong one', async () => {
  reset()
  await localRegister({ email: 'alice@example.com', password: 'clickwise99' })
  localSignOut()
  assert.equal(currentLocalUser(), null)

  const bad = await localSignIn({ email: 'alice@example.com', password: 'wrongpass9' })
  assert.equal(bad.ok, false)
  assert.equal(bad.key, 'badCredentials')

  const good = await localSignIn({ email: 'alice@example.com', password: 'clickwise99' })
  assert.equal(good.ok, true)
  assert.equal(currentLocalUser().email, 'alice@example.com')
})

await run('an unknown address gives the same error as a wrong password', async () => {
  reset()
  const result = await localSignIn({ email: 'nobody@example.com', password: 'whatever99' })
  assert.equal(result.key, 'badCredentials', 'must not reveal whether the account exists')
})

await run('hashing is salted, so identical passwords differ in storage', async () => {
  const a = await hashPassword('samepassword', newSalt())
  const b = await hashPassword('samepassword', newSalt())
  assert.notEqual(a, b)
})

/* ------------------------------------------------------- posts and feed */

async function seedUser(email = 'alice@example.com') {
  await localRegister({ email, password: 'clickwise99' })
  const user = currentLocalUser()
  const profile = local.localEnsureProfile(user)
  return { user, profile }
}

const LONG = 'A message claiming my parcel was held at customs asked for a clearance fee on a shortened link.'

await run('a published post appears at the top of the feed', async () => {
  reset()
  const { user, profile } = await seedUser()
  local.localCreatePost(user, profile, { content: LONG, category: 'phishing' })
  const { posts } = local.localFetchFeed({ tab: 'latest' })
  assert.equal(posts.length, 1)
  assert.equal(posts[0].content, LONG)
  assert.equal(posts[0].handle, profile.handle)
  assert.equal(posts[0].likesCount, 0)
})

await run('PRIVACY: a stored post carries no email address', async () => {
  reset()
  const { user, profile } = await seedUser()
  local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  const raw = store.get(KEYS.posts)
  assert.ok(!raw.includes('alice@example.com'), 'email leaked into a post')
})

await run('an unknown category falls back to general', async () => {
  reset()
  const { user, profile } = await seedUser()
  local.localCreatePost(user, profile, { content: LONG, category: 'nonsense' })
  assert.equal(local.localFetchFeed({}).posts[0].category, 'general')
})

await run('My Posts returns only the signed-in author’s posts', async () => {
  reset()
  const a = await seedUser('alice@example.com')
  local.localCreatePost(a.user, a.profile, { content: LONG, category: 'upi' })
  localSignOut()
  const b = await seedUser('bob@example.com')
  local.localCreatePost(b.user, b.profile, { content: `${LONG} Second.`, category: 'job' })

  assert.equal(local.localFetchFeed({ tab: 'latest' }).posts.length, 2)
  assert.equal(local.localFetchFeed({ tab: 'mine', uid: b.user.uid }).posts.length, 1)
  assert.equal(local.localFetchFeed({ tab: 'mine', uid: a.user.uid }).posts[0].userId, a.user.uid)
})

await run('the category filter narrows the feed', async () => {
  reset()
  const { user, profile } = await seedUser()
  local.localCreatePost(user, profile, { content: LONG, category: 'upi' })
  local.localCreatePost(user, profile, { content: `${LONG} Two.`, category: 'job' })
  assert.equal(local.localFetchFeed({ category: 'upi' }).posts.length, 1)
})

await run('paging walks the feed without repeating a post', async () => {
  reset()
  const { user, profile } = await seedUser()
  for (let i = 0; i < 7; i += 1) {
    local.localCreatePost(user, profile, { content: `${LONG} number ${i}.`, category: 'general' })
  }
  const first = local.localFetchFeed({ pageSize: 3 })
  assert.equal(first.posts.length, 3)
  assert.equal(first.done, false)
  const second = local.localFetchFeed({ pageSize: 3, cursor: first.cursor })
  const ids = new Set([...first.posts, ...second.posts].map((p) => p.id))
  assert.equal(ids.size, 6, 'pages overlapped')
  const third = local.localFetchFeed({ pageSize: 3, cursor: second.cursor })
  assert.equal(third.done, true)
})

/* ------------------------------------------------------------ reactions */

await run('a like is counted once, and a second like from the same person toggles it off', async () => {
  reset()
  const { user, profile } = await seedUser()
  const postId = local.localCreatePost(user, profile, { content: LONG, category: 'general' })

  local.localToggleLike(postId, user.uid, false)
  assert.equal(local.localFetchPost(postId).likesCount, 1)

  // The stored rows win, so a stale "not liked" flag cannot double-count.
  local.localToggleLike(postId, user.uid, false)
  assert.equal(local.localFetchPost(postId).likesCount, 0, 'duplicate like was counted')
})

await run('two different people each add one like', async () => {
  reset()
  const a = await seedUser('alice@example.com')
  const postId = local.localCreatePost(a.user, a.profile, { content: LONG, category: 'general' })
  localSignOut()
  const b = await seedUser('bob@example.com')

  local.localToggleLike(postId, a.user.uid, false)
  local.localToggleLike(postId, b.user.uid, false)
  assert.equal(local.localFetchPost(postId).likesCount, 2)
})

await run('saves are per person and readable back', async () => {
  reset()
  const { user, profile } = await seedUser()
  const postId = local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  local.localToggleSave(postId, user.uid, false)
  assert.equal(local.localFetchSaved(user.uid).length, 1)
  local.localToggleSave(postId, user.uid, true)
  assert.equal(local.localFetchSaved(user.uid).length, 0)
})

/* ------------------------------------------------------------- comments */

await run('a comment raises the count and reads back in order', async () => {
  reset()
  const { user, profile } = await seedUser()
  const postId = local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  local.localAddComment(postId, user, profile, 'First reply.')
  local.localAddComment(postId, user, profile, 'Second reply.')
  assert.equal(local.localFetchPost(postId).commentsCount, 2)
  assert.deepEqual(local.localFetchComments(postId).map((c) => c.content), ['First reply.', 'Second reply.'])
})

await run('OWNERSHIP: one person cannot delete another’s comment', async () => {
  reset()
  const a = await seedUser('alice@example.com')
  const postId = local.localCreatePost(a.user, a.profile, { content: LONG, category: 'general' })
  localSignOut()
  const b = await seedUser('bob@example.com')
  const commentId = local.localAddComment(postId, b.user, b.profile, 'Bob’s reply.')

  assert.equal(local.localDeleteComment(postId, commentId, a.user.uid), false, 'alice deleted bob’s comment')
  assert.equal(local.localFetchPost(postId).commentsCount, 1)

  assert.equal(local.localDeleteComment(postId, commentId, b.user.uid), true)
  assert.equal(local.localFetchPost(postId).commentsCount, 0)
})

await run('deleting a post clears its comments, likes and saves', async () => {
  reset()
  const { user, profile } = await seedUser()
  const postId = local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  local.localAddComment(postId, user, profile, 'A reply.')
  local.localToggleLike(postId, user.uid, false)
  local.localToggleSave(postId, user.uid, false)

  local.localDeletePost(postId)
  assert.equal(local.localFetchPost(postId), null)
  assert.equal(local.localFetchComments(postId).length, 0)
  assert.equal(local.localFetchSaved(user.uid).length, 0)
  assert.equal(JSON.parse(store.get(KEYS.likes) ?? '[]').length, 0)
})

/* ------------------------------------------------------------ moderation */

await run('reporting flags a post instead of deleting it', async () => {
  reset()
  const { user, profile } = await seedUser()
  const postId = local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  local.localReport({ kind: 'post', targetId: postId, postId, uid: user.uid, reason: 'spam' })
  const post = local.localFetchPost(postId)
  assert.equal(post.status, 'flagged')
  assert.equal(post.flagCount, 1)
  assert.ok(local.localFetchFeed({}).posts.some((p) => p.id === postId), 'flagged post vanished from the feed')
})

/* --------------------------------------------------------------- handles */

await run('renaming a handle updates existing posts and comments', async () => {
  reset()
  const { user, profile } = await seedUser()
  const postId = local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  local.localAddComment(postId, user, profile, 'A reply.')

  local.localUpdateHandle(user.uid, 'brand_new_handle')
  assert.equal(local.localFetchPost(postId).handle, 'brand_new_handle')
  assert.equal(local.localFetchComments(postId)[0].handle, 'brand_new_handle')
})

/* ---------------------------------------------------------------- seeding */

await run('sample posts are seeded once and are clearly marked', async () => {
  reset()
  local.localSeedOnce()
  const { posts } = local.localFetchFeed({})
  assert.ok(posts.length > 0)
  assert.ok(posts.every((p) => p.sample === true), 'a seeded post is not marked as a sample')

  local.localSeedOnce()
  assert.equal(local.localFetchFeed({}).posts.length, posts.length, 'seeded twice')
})

await run('resetting local data removes everything', async () => {
  reset()
  const { user, profile } = await seedUser()
  local.localCreatePost(user, profile, { content: LONG, category: 'general' })
  clearLocalData()
  assert.equal(currentLocalUser(), null)
  assert.equal(local.localFetchFeed({}).posts.length, 0)
})

for (const [status, name] of results) console.log(`${status === 'PASS' ? '  ✓' : '  ✗'} ${name}`)
const failed = results.filter(([s]) => s === 'FAIL')
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
