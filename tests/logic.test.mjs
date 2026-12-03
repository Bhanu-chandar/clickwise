/**
 * Unit tests for the pure parts of the community layer — validation, public
 * shaping, search, handles and feed insights. No emulator needed.
 *
 *   npm test
 */
import assert from 'node:assert/strict'
import {
  validatePost, validateComment, validateHandle,
  toPublicPost, toPublicComment, summariseFeed, searchPosts,
  POST_MAX, COMMENT_MAX,
} from '../src/services/community.js'
import { generateHandle, initialsFor, normaliseHandle, HANDLE_RE } from '../src/data/handles.js'
import { POST_CATEGORIES, categoryById } from '../src/data/postCategories.js'
import { isValidEmail, passwordProblem, PASSWORD_MIN } from '../src/auth/credentials.js'

const results = []
const run = async (name, fn) => {
  try { await fn(); results.push(['PASS', name]) }
  catch (error) { results.push(['FAIL', `${name} — ${error.message.split('\n')[0]}`]) }
}

const GOOD = 'Got an SMS claiming my KYC was pending and the account would be blocked tonight.'

/* ------------------------------------------------------------- post rules */

await run('a well-formed post validates', () => {
  assert.equal(validatePost({ content: GOOD, category: 'phishing' }).valid, true)
})

await run('an empty post is rejected', () => {
  assert.equal(validatePost({ content: '   ', category: 'general' }).errors.content, 'required')
})

await run('a very short post is rejected', () => {
  assert.equal(validatePost({ content: 'scam!', category: 'general' }).errors.content, 'tooShort')
})

await run('a post over 500 characters is rejected', () => {
  assert.equal(validatePost({ content: 'x'.repeat(POST_MAX + 1), category: 'general' }).errors.content, 'tooLong')
})

await run('a post of exactly 500 characters is accepted', () => {
  assert.equal(validatePost({ content: 'x'.repeat(POST_MAX), category: 'general' }).valid, true)
})

await run('an unknown category is rejected', () => {
  assert.equal(validatePost({ content: GOOD, category: 'not_a_category' }).errors.category, 'required')
})

/* ---------------------------------------------------------- comment rules */

await run('a comment validates and trims', () => {
  const r = validateComment('  Same message reached me.  ')
  assert.equal(r.valid, true)
  assert.equal(r.text, 'Same message reached me.')
})

await run('an empty comment is rejected', () => {
  assert.equal(validateComment('').error, 'required')
})

await run('a comment over 300 characters is rejected', () => {
  assert.equal(validateComment('x'.repeat(COMMENT_MAX + 1)).error, 'tooLong')
})

/* --------------------------------------------------------------- handles */

await run('generated handles always match the public handle pattern', () => {
  for (let i = 0; i < 200; i += 1) assert.ok(HANDLE_RE.test(generateHandle()))
})

await run('handles are normalised to safe characters', () => {
  assert.equal(normaliseHandle('Ravi Kumar!! <script>'), 'ravikumarscript')
})

await run('a too-short handle is rejected', () => {
  assert.equal(validateHandle('ab').valid, false)
})

await run('initials come from the handle, never from a phone number', () => {
  assert.equal(initialsFor('alert_heron_4821'), 'AH')
  assert.equal(initialsFor('solo'), 'SO')
})

/* -------------------------------------------------- public shaping (privacy) */

await run('PRIVACY: toPublicPost drops anything not on the allow-list', () => {
  const snap = {
    id: 'p1',
    data: () => ({
      userId: 'userA', handle: 'alert_heron_4821', content: GOOD, category: 'phishing',
      likesCount: 3, commentsCount: 2, status: 'visible',
      // None of these may survive.
      email: 'alice@example.com', userEmail: 'alice@example.com',
      phone: '+919876543210', address: '12 Some Street',
    }),
  }
  const pub = toPublicPost(snap)
  for (const leaked of ['email', 'userEmail', 'phone', 'address']) {
    assert.equal(pub[leaked], undefined, `${leaked} leaked into the public post`)
  }
  assert.equal(pub.handle, 'alert_heron_4821')
})

await run('PRIVACY: toPublicComment drops contact fields too', () => {
  const pub = toPublicComment({
    id: 'c1',
    data: () => ({
      postId: 'p1', userId: 'u', handle: 'calm_otter_1122', content: 'hi there',
      email: 'bob@example.com', phone: '+9199',
    }),
  })
  assert.equal(pub.email, undefined)
  assert.equal(pub.phone, undefined)
  assert.equal(pub.content, 'hi there')
})

await run('an injected category falls back to general', () => {
  const pub = toPublicPost({ id: 'p2', data: () => ({ content: GOOD, category: '<injected>' }) })
  assert.equal(pub.category, 'general')
})

await run('negative or missing counters are clamped to zero', () => {
  const pub = toPublicPost({ id: 'p3', data: () => ({ content: GOOD, likesCount: -5 }) })
  assert.equal(pub.likesCount, 0)
  assert.equal(pub.commentsCount, 0)
})

await run('post content is truncated to the limit even if the document is longer', () => {
  const pub = toPublicPost({ id: 'p4', data: () => ({ content: 'x'.repeat(900) }) })
  assert.equal(pub.content.length, POST_MAX)
})

/* ---------------------------------------------------------------- search */

const rows = [
  { id: '1', content: 'UPI collect request from an OLX buyer', handle: 'calm_otter_1122', category: 'upi', likesCount: 5, commentsCount: 1, createdAt: 3 },
  { id: '2', content: 'Fake job offer asked for a registration fee', handle: 'alert_heron_4821', category: 'job', likesCount: 2, commentsCount: 6, createdAt: 2 },
  { id: '3', content: 'Someone called pretending to be the bank', handle: 'wise_lotus_7781', category: 'banking', likesCount: 0, commentsCount: 0, createdAt: 1 },
]

await run('search matches post content', () => {
  assert.deepEqual(searchPosts(rows, 'OLX').map((p) => p.id), ['1'])
})

await run('search matches a handle', () => {
  assert.deepEqual(searchPosts(rows, 'alert_heron').map((p) => p.id), ['2'])
})

await run('search is case-insensitive and an empty term returns everything', () => {
  assert.equal(searchPosts(rows, 'FAKE JOB').length, 1)
  assert.equal(searchPosts(rows, '  ').length, 3)
})

/* -------------------------------------------------------------- insights */

await run('insights rank trending by likes plus weighted comments', () => {
  const stats = summariseFeed(rows)
  assert.equal(stats.total, 3)
  // Post 2 scores 2 + 6*2 = 14; post 1 scores 5 + 1*2 = 7.
  assert.equal(stats.trending[0].id, '2')
  assert.equal(stats.mostLiked[0].id, '1')
  assert.equal(stats.mostDiscussed[0].id, '2')
})

await run('posts with no engagement are left out of trending', () => {
  const stats = summariseFeed(rows)
  assert.ok(!stats.trending.some((p) => p.id === '3'))
})

await run('insights on an empty feed produce usable empty structures', () => {
  const stats = summariseFeed([])
  assert.equal(stats.total, 0)
  assert.deepEqual(stats.categories, [])
  assert.deepEqual(stats.trending, [])
  assert.deepEqual(stats.mostLiked, [])
})

await run('category counts are derived, not hardcoded', () => {
  const stats = summariseFeed([...rows, { ...rows[0], id: '4' }])
  assert.deepEqual(stats.categories[0], { key: 'upi', count: 2 })
})

/* ------------------------------------------------------------ categories */

await run('there are nine post categories and lookup never returns undefined', () => {
  assert.equal(POST_CATEGORIES.length, 9)
  assert.equal(categoryById('does_not_exist').id, 'general')
  for (const c of POST_CATEGORIES) {
    for (const lang of ['en', 'hi', 'te']) assert.ok(c.label[lang], `${c.id} missing ${lang}`)
  }
})

/* --------------------------------------------------------- credentials */

await run('obvious email typos are caught before a round trip', () => {
  for (const good of ['a@b.co', 'ravi.kumar@example.in', 'x_y+z@sub.domain.org']) {
    assert.ok(isValidEmail(good), good)
  }
  for (const bad of ['', 'nope', 'no@domain', 'two@@at.com', 'spaces in@mail.com', '@nouser.com']) {
    assert.ok(!isValidEmail(bad), bad)
  }
})

await run('passwords must reach the minimum length', () => {
  assert.equal(passwordProblem(''), 'required')
  assert.equal(passwordProblem('ab1'), 'passwordShort')
  // One character short of the minimum, even with a digit.
  assert.equal(passwordProblem('a'.repeat(PASSWORD_MIN - 2) + '1'), 'passwordShort')
  // Exactly the minimum, with letters and a digit, is accepted.
  assert.equal(passwordProblem('a'.repeat(PASSWORD_MIN - 1) + '1'), null)
})

await run('all-letter and all-digit passwords are rejected as weak', () => {
  assert.equal(passwordProblem('password'), 'passwordWeak')
  assert.equal(passwordProblem('12345678'), 'passwordWeak')
  assert.equal(passwordProblem('passw0rd'), null)
  assert.equal(passwordProblem('correct horse 7'), null)
})

/**
 * Regression: AuthContext re-exports the credential helpers for callers, but it
 * also *uses* isValidEmail internally. A bare `export … from` does not bind the
 * name in the re-exporting module's scope, which once made password reset throw
 * a ReferenceError at runtime. Guard the whole source tree against that shape.
 */
await run('no module re-exports a name it also uses without importing it', async () => {
  const { readFileSync, readdirSync, statSync } = await import('node:fs')
  const { join } = await import('node:path')

  const walk = (dir) =>
    readdirSync(dir).flatMap((entry) => {
      const full = join(dir, entry)
      return statSync(full).isDirectory() ? walk(full) : full
    })

  const offenders = []
  for (const file of walk('src').filter((f) => /\.jsx?$/.test(f))) {
    const source = readFileSync(file, 'utf8')
    const body = source.replace(/^(?:import|export) .*$/gm, '')
    for (const match of source.matchAll(/^export \{([^}]*)\} from ['"][^'"]+['"]/gm)) {
      for (const raw of match[1].split(',')) {
        const name = raw.trim().split(' as ')[0].trim()
        if (!name) continue
        const usedInBody = new RegExp(`\\b${name}\\b`).test(body)
        const alsoImported = new RegExp(`^import .*\\b${name}\\b.* from`, 'm').test(source)
        if (usedInBody && !alsoImported) offenders.push(`${file}: ${name}`)
      }
    }
  }
  assert.deepEqual(offenders, [], `re-exported but not imported: ${offenders.join(', ')}`)
})

for (const [status, name] of results) console.log(`${status === 'PASS' ? '  ✓' : '  ✗'} ${name}`)
const failed = results.filter(([s]) => s === 'FAIL')
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
