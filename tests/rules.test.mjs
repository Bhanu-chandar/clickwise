/**
 * Security-rule acceptance tests for the ClickWise Community, run against the
 * Firestore emulator with the real firestore.rules file.
 *
 * These are the scenarios from the brief's final-testing list.
 *
 *   npm run emulators    (terminal 1)
 *   npm run test:rules   (terminal 2)
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing'
import {
  collection, deleteDoc, doc, getDoc, getDocs, query, serverTimestamp,
  setDoc, updateDoc, where, writeBatch, increment,
} from 'firebase/firestore'

const PROJECT = 'clickwise-test'
const results = []
const run = async (name, fn) => {
  try {
    await fn()
    results.push(['PASS', name])
  } catch (error) {
    results.push(['FAIL', `${name} — ${error.message.split('\n')[0]}`])
  }
}

const testEnv = await initializeTestEnvironment({
  projectId: PROJECT,
  firestore: { rules: readFileSync('firestore.rules', 'utf8'), host: '127.0.0.1', port: 8080 },
})
await testEnv.clearFirestore()

// User A, user B, a moderator and an anonymous visitor.
const a = testEnv.authenticatedContext('userA', { email: 'alice@example.com', email_verified: true })
const b = testEnv.authenticatedContext('userB', { email: 'bob@example.com', email_verified: true })
const mod = testEnv.authenticatedContext('mod', { email: 'mod@example.com', moderator: true })
const anon = testEnv.unauthenticatedContext()

const aDb = a.firestore(), bDb = b.firestore(), modDb = mod.firestore(), anonDb = anon.firestore()

const POST_TEXT =
  'Got an SMS claiming my electricity would be cut tonight unless I called a number. The number was not on my bill.'

const postDoc = (over = {}) => ({
  userId: 'userA',
  handle: 'alert_heron_4821',
  content: POST_TEXT,
  category: 'phishing',
  createdAt: serverTimestamp(),
  likesCount: 0,
  commentsCount: 0,
  flagCount: 0,
  status: 'visible',
  ...over,
})

/* ---------------------------------------------------------------- profiles */

await run('a user can create their own profile with a generated handle', () =>
  assertSucceeds(
    setDoc(doc(aDb, 'users/userA'), {
      handle: 'alert_heron_4821', email: 'alice@example.com',
      createdAt: serverTimestamp(), postCount: 0,
    }),
  ))

await run('a user cannot write an email that is not the one in their token', () =>
  assertFails(
    setDoc(doc(bDb, 'users/userB'), {
      handle: 'calm_otter_1122', email: 'alice@example.com',
      createdAt: serverTimestamp(), postCount: 0,
    }),
  ))

await run('PRIVACY: another signed-in user cannot read a profile', () =>
  assertFails(getDoc(doc(bDb, 'users/userA'))))

await run('PRIVACY: an anonymous visitor cannot read a profile', () =>
  assertFails(getDoc(doc(anonDb, 'users/userA'))))

await run('a user can rename their handle', () =>
  assertSucceeds(updateDoc(doc(aDb, 'users/userA'), { handle: 'alert_heron_9001' })))

await run('a user cannot rewrite their verified email address', () =>
  assertFails(updateDoc(doc(aDb, 'users/userA'), { email: 'someone.else@example.com' })))

await run('a handle with spaces or capitals is rejected', () =>
  assertFails(updateDoc(doc(aDb, 'users/userA'), { handle: 'Alert Heron' })))

/* ------------------------------------------------------------------ posts */

await setDoc(doc(bDb, 'users/userB'), {
  handle: 'calm_otter_1122', email: 'bob@example.com',
  createdAt: serverTimestamp(), postCount: 0,
})

const POST_A = 'post_a'

await run('TEST 1: user A publishes a text post', () =>
  assertSucceeds(setDoc(doc(aDb, 'posts', POST_A), postDoc())))

await run('an anonymous visitor cannot publish', () =>
  assertFails(setDoc(doc(anonDb, 'posts/post_anon'), postDoc({ userId: 'nobody' }))))

await run('a user cannot publish as somebody else', () =>
  assertFails(setDoc(doc(bDb, 'posts/post_spoof'), postDoc({ userId: 'userA' }))))

await run('a post cannot be created with a head start on likes', () =>
  assertFails(setDoc(doc(aDb, 'posts/post_cheat'), postDoc({ likesCount: 99 }))))

await run('a post carrying an email address is rejected', () =>
  assertFails(setDoc(doc(aDb, 'posts/post_leak'), { ...postDoc(), email: 'alice@example.com' })))

await run('a post carrying a phone number is rejected', () =>
  assertFails(setDoc(doc(aDb, 'posts/post_leak2'), { ...postDoc(), phone: '+919876543210' })))

await run('a post over 500 characters is rejected', () =>
  assertFails(setDoc(doc(aDb, 'posts/post_long'), postDoc({ content: 'x'.repeat(501) }))))

await run('a post with an unknown category is rejected', () =>
  assertFails(setDoc(doc(aDb, 'posts/post_cat'), postDoc({ category: 'nonsense' }))))

await run('TEST 2: user B can read user A’s post', async () => {
  const snap = await assertSucceeds(getDoc(doc(bDb, 'posts', POST_A)))
  assert.equal(snap.data().content, POST_TEXT)
  assert.equal(snap.data().email, undefined, 'no email address on a public post')
  assert.equal(snap.data().phone, undefined, 'no phone number on a public post')
})

await run('TEST 2: an anonymous visitor can read the feed', () =>
  assertSucceeds(getDocs(query(collection(anonDb, 'posts'), where('status', '==', 'visible')))))

/* ------------------------------------------------------------------ likes */

const likeBatch = (db, uid, delta) => {
  const batch = writeBatch(db)
  const likeRef = doc(db, 'postLikes', `${POST_A}_${uid}`)
  if (delta > 0) batch.set(likeRef, { postId: POST_A, userId: uid, createdAt: serverTimestamp() })
  else batch.delete(likeRef)
  batch.update(doc(db, 'posts', POST_A), { likesCount: increment(delta) })
  return batch.commit()
}

await run('TEST 3: user B likes the post', () => assertSucceeds(likeBatch(bDb, 'userB', 1)))

await run('the like is reflected in the stored count', async () => {
  const snap = await getDoc(doc(bDb, 'posts', POST_A))
  assert.equal(snap.data().likesCount, 1)
})

await run('DUPLICATE LIKE: the same user cannot like twice', () =>
  assertFails(likeBatch(bDb, 'userB', 1)))

await run('a bare counter bump without a like document is refused', () =>
  assertFails(updateDoc(doc(bDb, 'posts', POST_A), { likesCount: increment(1) })))

await run('a user cannot inflate the like count by an arbitrary amount', () =>
  assertFails(updateDoc(doc(bDb, 'posts', POST_A), { likesCount: increment(500) })))

await run('a user cannot create a like document in someone else’s name', () =>
  assertFails(
    setDoc(doc(bDb, 'postLikes', `${POST_A}_userA`), {
      postId: POST_A, userId: 'userA', createdAt: serverTimestamp(),
    }),
  ))

await run('user B can unlike, and the count comes back down', async () => {
  await assertSucceeds(likeBatch(bDb, 'userB', -1))
  const snap = await getDoc(doc(bDb, 'posts', POST_A))
  assert.equal(snap.data().likesCount, 0)
  await assertSucceeds(likeBatch(bDb, 'userB', 1))
})

/* --------------------------------------------------------------- comments */

const COMMENT_B = 'comment_b'

await run('TEST 4: user B comments on the post', () => {
  const batch = writeBatch(bDb)
  batch.set(doc(bDb, 'comments', COMMENT_B), {
    postId: POST_A, userId: 'userB', handle: 'calm_otter_1122',
    content: 'Same message reached me yesterday. The number was different.',
    createdAt: serverTimestamp(),
  })
  batch.update(doc(bDb, 'posts', POST_A), { commentsCount: increment(1) })
  return assertSucceeds(batch.commit())
})

await run('TEST 5: user A sees the updated like and comment counts', async () => {
  const snap = await getDoc(doc(aDb, 'posts', POST_A))
  assert.equal(snap.data().likesCount, 1, 'like count')
  assert.equal(snap.data().commentsCount, 1, 'comment count')
})

await run('a comment over 300 characters is rejected', () =>
  assertFails(
    setDoc(doc(bDb, 'comments/comment_long'), {
      postId: POST_A, userId: 'userB', handle: 'calm_otter_1122',
      content: 'x'.repeat(301), createdAt: serverTimestamp(),
    }),
  ))

await run('a comment cannot be posted in someone else’s name', () =>
  assertFails(
    setDoc(doc(bDb, 'comments/comment_spoof'), {
      postId: POST_A, userId: 'userA', handle: 'alert_heron_9001',
      content: 'Pretending to be user A here.', createdAt: serverTimestamp(),
    }),
  ))

await run('TEST 7: user A cannot delete user B’s comment', () =>
  assertFails(deleteDoc(doc(aDb, 'comments', COMMENT_B))))

await run('a commenter can delete their own comment', async () => {
  const batch = writeBatch(bDb)
  batch.delete(doc(bDb, 'comments', COMMENT_B))
  batch.update(doc(bDb, 'posts', POST_A), { commentsCount: increment(-1) })
  await assertSucceeds(batch.commit())
  const snap = await getDoc(doc(bDb, 'comments', COMMENT_B))
  assert.equal(snap.exists(), false)
})

await run('CLEANUP: deleting a post may clear its comments in the same commit', async () => {
  // A throwaway post with a comment from the other user on it.
  await setDoc(doc(aDb, 'posts/post_cleanup'), postDoc({ userId: 'userA' }))
  await setDoc(doc(bDb, 'comments/comment_cleanup'), {
    postId: 'post_cleanup', userId: 'userB', handle: 'calm_otter_1122',
    content: 'A comment by somebody other than the post author.',
    createdAt: serverTimestamp(),
  })
  // ...and a like from that other user, which the author must be able to list
  // and clear. (Regression: an over-tight list rule once broke exactly this.)
  await setDoc(doc(bDb, 'postLikes/post_cleanup_userB'), {
    postId: 'post_cleanup', userId: 'userB', createdAt: serverTimestamp(),
  })
  await assertSucceeds(
    getDocs(query(collection(aDb, 'postLikes'), where('postId', '==', 'post_cleanup'))),
  )

  // Allowed, because the post goes in the same batch.
  const batch = writeBatch(aDb)
  batch.delete(doc(aDb, 'comments/comment_cleanup'))
  batch.delete(doc(aDb, 'postLikes/post_cleanup_userB'))
  batch.delete(doc(aDb, 'posts/post_cleanup'))
  await assertSucceeds(batch.commit())
})

/* ----------------------------------------------------------------- saves */

await run('a save is private to the user who made it', async () => {
  await assertSucceeds(
    setDoc(doc(bDb, 'savedPosts', `${POST_A}_userB`), {
      postId: POST_A, userId: 'userB', createdAt: serverTimestamp(),
    }),
  )
  await assertFails(getDoc(doc(aDb, 'savedPosts', `${POST_A}_userB`)))
})

/* ------------------------------------------------------------ moderation */

await run('TEST 8: reporting flags a post rather than deleting it', async () => {
  const batch = writeBatch(bDb)
  batch.set(doc(bDb, 'contentReports', `${POST_A}_userB`), {
    kind: 'post', targetId: POST_A, postId: POST_A, reportedBy: 'userB',
    reason: 'misleading', createdAt: serverTimestamp(), resolved: false,
  })
  batch.update(doc(bDb, 'posts', POST_A), { flagCount: increment(1), status: 'flagged' })
  await assertSucceeds(batch.commit())

  const snap = await getDoc(doc(anonDb, 'posts', POST_A))
  assert.equal(snap.exists(), true, 'a flagged post stays readable pending review')
  assert.equal(snap.data().status, 'flagged')
})

await run('PRIVACY: reports are readable only by moderators', async () => {
  await assertFails(getDoc(doc(aDb, 'contentReports', `${POST_A}_userB`)))
  await assertSucceeds(getDoc(doc(modDb, 'contentReports', `${POST_A}_userB`)))
})

await run('a reporter cannot file a report pre-marked resolved', () =>
  assertFails(
    setDoc(doc(bDb, 'contentReports/fake_resolved'), {
      kind: 'post', targetId: POST_A, postId: POST_A, reportedBy: 'userB',
      reason: 'spam', createdAt: serverTimestamp(), resolved: true,
    }),
  ))

await run('a moderator can remove a post from the public feed', () =>
  assertSucceeds(updateDoc(doc(modDb, 'posts', POST_A), { status: 'removed' })))

await run('a removed post is hidden from the public but visible to its author', async () => {
  await assertFails(getDoc(doc(anonDb, 'posts', POST_A)))
  await assertSucceeds(getDoc(doc(aDb, 'posts', POST_A)))
  await updateDoc(doc(modDb, 'posts', POST_A), { status: 'visible' })
})

/* ------------------------------------------------------------- ownership */

await run('TEST 7: user B cannot edit user A’s post', () =>
  assertFails(updateDoc(doc(bDb, 'posts', POST_A), { content: 'Hijacked content goes right here.' })))

await run('TEST 7: user B cannot delete user A’s post', () =>
  assertFails(deleteDoc(doc(bDb, 'posts', POST_A))))

await run('TEST 6: user A can delete their own post', () =>
  assertSucceeds(deleteDoc(doc(aDb, 'posts', POST_A))))

await testEnv.cleanup()

for (const [status, name] of results) console.log(`${status === 'PASS' ? '  ✓' : '  ✗'} ${name}`)
const failed = results.filter(([s]) => s === 'FAIL')
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
