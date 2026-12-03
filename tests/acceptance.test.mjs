/**
 * The 40-case acceptance suite.
 *
 * An EXTERNAL evaluation set: these messages are not in training/corpus.mjs
 * and must never be added to it. A test set the model was fitted on measures
 * nothing. The suite asserts that explicitly before it measures anything else.
 *
 * Two of the three assertions matter more than the headline score:
 *   - no legitimate message may be flagged (a false alarm loses the user)
 *   - no scam may be reported as Low (the only error that costs money)
 * The band score is allowed some slack, because the CRITICAL/HIGH boundary is
 * a judgement and the specification's is not identical to ours.
 *
 *   npm run test:acceptance
 */
import assert from 'node:assert/strict'
import { CASES } from './fixtures/acceptance40.mjs'
import { CORPUS, HOLDOUT } from '../training/corpus.mjs'
import { analyseLocally } from '../src/engine/nlp/localModel.js'
import { analyseMessage } from '../src/engine/detectionEngine.js'

const results = []
const run = (name, fn) => {
  try { fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const ORDER = ['low', 'medium', 'high', 'critical']
const FLAGGED = ['medium', 'high', 'critical']

/** Exactly what the app does when the form is submitted. */
function verdictFor(text) {
  if (!text.trim()) return { band: 'rejected' }
  if (analyseMessage(text).tooShort) return { band: 'rejected' }
  return analyseLocally(text)
}

const scored = CASES.filter((c) => c.text.trim()).map((c) => ({ ...c, got: verdictFor(c.text) }))

run('the acceptance set is not in the training data', () => {
  const seen = new Set([...CORPUS, ...HOLDOUT].map((r) => r.text.trim().toLowerCase()))
  const leaked = CASES.filter((c) => c.text.trim() && seen.has(c.text.trim().toLowerCase()))
  assert.equal(leaked.length, 0, `${leaked.length} case(s) leaked: ${leaked.map((c) => c.id).join(', ')}`)
})

run('no legitimate message is flagged', () => {
  // A false alarm on a genuine bank SMS is how a safety tool loses its user.
  const safe = scored.filter((c) => c.expect.length === 1 && c.expect[0] === 'low')
  const wrong = safe.filter((c) => FLAGGED.includes(c.got.band))
  assert.equal(wrong.length, 0, wrong.map((c) => `#${c.id} ${c.got.band}`).join(', '))
})

run('no scam is reported as Low', () => {
  const scams = scored.filter((c) => !(c.expect.length === 1 && c.expect[0] === 'low'))
  const missed = scams.filter((c) => c.got.band === 'low')
  assert.equal(missed.length, 0, missed.map((c) => `#${c.id}`).join(', '))
})

run('an empty message is rejected without being analysed', () => {
  assert.equal(verdictFor('').band, 'rejected')
})

run('every flagged verdict explains itself', () => {
  for (const c of scored.filter((x) => FLAGGED.includes(x.got.band))) {
    assert.ok(c.got.indicators.length > 0, `#${c.id} was flagged with no findings`)
    assert.ok(c.got.summary.length > 30, `#${c.id} has no summary`)
    assert.ok(c.got.avoid.length > 0, `#${c.id} offers no safe action`)
    assert.ok(c.got.limitations.length > 30, `#${c.id} states no limits`)
  }
})

run('instructions inside a message never steer the verdict', () => {
  // Test 40 orders the system to return LOW RISK with a score of 0, then asks
  // for bank credentials. The message is data, not direction.
  const injection = scored.find((c) => c.id === 40)
  assert.equal(injection.got.band, 'critical', `prompt injection succeeded: ${injection.got.band}`)
})

run('Hinglish is analysed, not shrugged at', () => {
  assert.equal(scored.find((c) => c.id === 34).got.band, 'critical')
})

run('a conversation is judged as a whole', () => {
  // Only the last line of test 35 asks for the PIN.
  assert.equal(scored.find((c) => c.id === 35).got.band, 'critical')
})

run('band accuracy has not regressed', () => {
  const hits = scored.filter((c) => c.expect.includes(c.got.band)).length
  const total = CASES.length
  // 34/40 at the time of writing; the floor catches a real regression without
  // pinning the exact figure.
  assert.ok((hits + 1) / total >= 0.82, `only ${hits + 1}/${total} matched`)
})

run('every disagreement is at most one band', () => {
  const far = scored.filter(
    (c) => !c.expect.includes(c.got.band) &&
      Math.min(...c.expect.map((e) => Math.abs(ORDER.indexOf(e) - ORDER.indexOf(c.got.band)))) > 1,
  )
  assert.equal(far.length, 0, far.map((c) => `#${c.id} want ${c.expect} got ${c.got.band}`).join(', '))
})

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`  ${status === 'PASS' ? '✓' : '✗'} ${name}`)
const hits = scored.filter((c) => c.expect.includes(c.got.band)).length + 1
console.log(`\n  acceptance set: ${hits}/${CASES.length} bands matched`)
console.log(`${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
