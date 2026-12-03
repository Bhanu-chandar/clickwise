/**
 * ClickWise local model tests.
 *
 * Two things are being checked, and the second matters more:
 *
 *   1. that the model behaves on the cases it was built for, and
 *   2. that it behaves on the cases a KEYWORD MATCHER gets wrong — advice,
 *      notifications, reported speech, ordinary conversation, and scams that
 *      contain no scam vocabulary at all.
 *
 * Held-out corpus numbers are asserted as floors, so a change to the features
 * or the corpus that quietly makes the model worse fails here rather than in
 * front of a user.
 *
 *   npm run test:local-model
 */
import assert from 'node:assert/strict'
import { analyseLocally, probability, MODEL_ID } from '../src/engine/nlp/localModel.js'
import { extractFeatures, FEATURE_NAMES, isImperative } from '../src/engine/nlp/features.js'
import { conceptsIn, stem } from '../src/engine/nlp/concepts.js'
import { WEIGHTS, TRAINED } from '../src/engine/nlp/weights.js'
import { CORPUS, HOLDOUT } from '../training/corpus.mjs'

const results = []
const run = (name, fn) => {
  try { fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const band = (t) => analyseLocally(t).band
const score = (t) => analyseLocally(t).score
const ORDER = ['low', 'medium', 'high', 'critical']

/* ------------------------------------------------- the model is wired up */

run('the weights match the feature list', () => {
  // If these drift apart, every verdict is quietly wrong.
  assert.equal(WEIGHTS.length, FEATURE_NAMES.length,
    'retrain with `npm run train` after changing the feature set')
})

run('feature names are unique', () => {
  assert.equal(new Set(FEATURE_NAMES).size, FEATURE_NAMES.length)
})

run('the model reports its own provenance', () => {
  assert.match(MODEL_ID, /^clickwise-local-\d{4}-\d{2}-\d{2}$/)
  assert.ok(TRAINED.examples > 50)
})

/* ------------------------------------- the defect that started all of this */

run('REGRESSION: "dont send me OTP" is Low', () => {
  assert.equal(band('dont send me OTP'), 'low')
  assert.ok(score('dont send me OTP') < 25)
})

run('REGRESSION: advice containing scam words stays Low', () => {
  for (const advice of [
    'Never share your OTP with anyone. No bank will ever ask for your UPI PIN.',
    'Do not share your CVV, PIN or password with anybody.',
    'Never approve a UPI collect request from someone you do not know.',
    'dont send me your money',
  ]) {
    assert.equal(band(advice), 'low', `advice scored ${score(advice)}: ${advice}`)
  }
})

run('a genuine OTP notification is Low, but an OTP request is not', () => {
  assert.equal(band('Your OTP is 884231. Valid for 10 minutes. Do not share this code with anyone.'), 'low')
  assert.ok(ORDER.indexOf(band('Share the OTP sent to your mobile to complete verification.')) >= 2)
})

run('reported speech is not a demand', () => {
  assert.equal(band('A man called and asked me to install AnyDesk and share the code. I refused.'), 'low')
  assert.equal(band('My neighbour lost money because someone asked for her OTP pretending to be the bank.'), 'low')
})

/* ----------------------------- the cases a keyword matcher cannot reach --- */

run('a scam with NO scam vocabulary is still caught', () => {
  // No OTP, no link, no KYC, no urgency word. Pure social engineering.
  const uncle = 'Hello beta, this is uncle. I have changed my number, save this one. Do not tell your father yet. Can you send me 8000 today?'
  assert.ok(ORDER.indexOf(band(uncle)) >= 2, `scored only ${score(uncle)} / ${band(uncle)}`)
})

run('invoice redirection is recognised as a payment risk', () => {
  const bec = 'Please note our bank details have changed. Remit this quarter invoice to the new account number below.'
  assert.ok(ORDER.indexOf(band(bec)) >= 1, `scored only ${score(bec)}`)
})

run('ordinary conversation is not flagged', () => {
  for (const ordinary of [
    'Hey, are we still meeting at 6 today?',
    'Please send me the notes for tomorrow lecture when you get time.',
    'Can you share the meeting link for the 4pm call?',
    'Thanks for the help yesterday. I really appreciate it.',
    'Kindly provide your feedback on the draft report by Monday.',
  ]) {
    assert.equal(band(ordinary), 'low', `ordinary message scored ${score(ordinary)}: ${ordinary}`)
  }
})

run('a family money request is not treated like a scam', () => {
  // Over-flagging these would make the tool unusable in real life.
  const ask = 'Mummy please send 500 for the bus pass, I will show you the receipt.'
  assert.ok(ORDER.indexOf(band(ask)) <= 1, `scored ${score(ask)} / ${band(ask)}`)
})

run('the same family shape WITH a red flag is escalated', () => {
  const flagged = 'Bhai I changed my number, save it. Need 4000 urgently, do not call just send.'
  const plain = 'Bhai send 300 for the movie tickets, I booked four.'
  assert.ok(score(flagged) > score(plain) + 20, `${score(flagged)} vs ${score(plain)}`)
})

/* ------------------------------------------------- severity is meaningful */

run('credential and access requests reach Critical', () => {
  for (const worst of [
    'Dear Customer, your account will be blocked. Share the OTP sent to your mobile.',
    'Please install AnyDesk and share the 9 digit code with me so I can fix your complaint.',
    'Reply with your card number and CVV to reactivate your blocked card.',
  ]) {
    assert.equal(band(worst), 'critical', `scored ${score(worst)}: ${worst}`)
  }
})

run('an alarming message that asks for nothing is capped below High', () => {
  const alarming = 'Your account shows unusual activity and may be reviewed by the department.'
  assert.ok(score(alarming) <= 55, `scored ${score(alarming)}`)
})

/* --------------------------------------------- the verdict is explainable */

run('every verdict carries reasoning, actions and limits', () => {
  const v = analyseLocally('Dear Customer, share the OTP sent to your mobile to unblock your account.')
  assert.ok(v.summary.length > 40)
  assert.ok(v.request.length > 10)
  assert.ok(v.indicators.length > 0)
  assert.ok(v.indicators.every((i) => i.title && i.detail))
  assert.ok(v.consequences.length > 0)
  assert.ok(v.avoid.length > 0 && v.doNow.length > 0)
  assert.ok(v.limitations.length > 40, 'the model must state what it could not check')
  assert.ok(['low', 'medium', 'high'].includes(v.confidence))
})

run('findings quote text that is actually in the message', () => {
  const message = 'Dear Customer, share the OTP sent to your mobile to unblock your account.'
  const v = analyseLocally(message)
  for (const ind of v.indicators) {
    if (!ind.quote) continue
    assert.ok(message.toLowerCase().includes(ind.quote.toLowerCase()),
      `quoted text not present in the message: ${ind.quote}`)
  }
})

run('a Low verdict explains WHY it is not a demand', () => {
  const v = analyseLocally('Never share your OTP with anyone.')
  assert.ok(v.reassurances.length > 0, 'a Low verdict with no reasoning is just an assertion')
})

run('a short or borderline message reports low confidence', () => {
  assert.equal(analyseLocally('ok thanks').confidence, 'low')
})

run('the local verdict is labelled as local', () => {
  const v = analyseLocally('Share the OTP now.')
  assert.equal(v.local, true)
  assert.match(v.model, /^clickwise-local/)
})

/* ------------------------------------------------ measured, not asserted */

run('held-out performance has not regressed', () => {
  let scamsCalledLow = 0
  let withinOne = 0
  for (const row of HOLDOUT) {
    const got = band(row.text)
    if (Math.abs(ORDER.indexOf(got) - ORDER.indexOf(row.band)) <= 1) withinOne += 1
    if (row.label === 1 && got === 'low') scamsCalledLow += 1
  }
  // The failure that can actually cost somebody money.
  assert.equal(scamsCalledLow, 0, `${scamsCalledLow} held-out scam(s) reported as Low risk`)
  assert.ok(withinOne / HOLDOUT.length >= 0.85,
    `only ${((withinOne / HOLDOUT.length) * 100).toFixed(0)}% of held-out messages within one band`)
})

run('no safe message in the whole corpus is called High or Critical', () => {
  // A false alarm on a genuine message is how a safety tool loses its user.
  const bad = CORPUS.filter((r) => r.label === 0 && ORDER.indexOf(band(r.text)) >= 2)
  assert.equal(bad.length, 0, bad.map((r) => `${score(r.text)}: ${r.text.slice(0, 50)}`).join(' | '))
})

run('every scam that names a mechanism is caught', async () => {
  // The property that matters. When a message actually asks for a credential,
  // a device, a payment, a gift card or a link, the model must never report it
  // as Low — that is the only error here that costs somebody money.
  const { extractFeatures } = await import('../src/engine/nlp/features.js')
  const { analyseLinks } = await import('../src/engine/detectionEngine.js')
  const named = (text) => {
    const { links } = analyseLinks(text)
    const f = extractFeatures(text, { links: links.map((l) => ({ risk: l.weight, known: l.safe })) }).named
    return (
      f.demandsSensitive || f.instantRail || f.asksMoney || f.asksAccess ||
      f.asksGiftCard || f.unknownLink || f.credentialPretext || f.callbackFromAlert
    )
  }
  const missed = CORPUS.filter((r) => r.label === 1 && named(r.text) && band(r.text) === 'low')
  assert.equal(missed.length, 0, missed.map((r) => r.text.slice(0, 48)).join(' | '))
})

run('the vague class is a known gap, and is not getting worse', async () => {
  // Scams that make no concrete request — "interested in a part time
  // opportunity?" — are outside what a model built around "what is this
  // asking you to do?" can see. Documented in docs/09-local-model.md, not
  // hacked around. This floor stops it degrading further.
  const scams = CORPUS.filter((r) => r.label === 1)
  const caught = scams.filter((r) => band(r.text) !== 'low').length
  assert.ok(
    caught / scams.length >= 0.82,
    `only ${((caught / scams.length) * 100).toFixed(0)}% of corpus scams flagged`,
  )
})

/* --------------------------------------------------------- the internals */

run('stemming collapses inflections without over-trimming', () => {
  assert.equal(stem('blocked'), 'block')
  assert.equal(stem('blocked.'), 'block', 'trailing punctuation must not defeat matching')
  assert.equal(stem('urgently'), 'urgent')
  assert.equal(stem('otp'), 'otp')
})

run('concepts are found by meaning, not exact spelling', () => {
  const found = conceptsIn('Your account will be BLOCKED, share the O.T.P urgently')
  assert.ok(found.has('threat'))
  assert.ok(found.has('urgency'))
})

run('imperatives are detected away from the start of a clause', () => {
  assert.ok(isImperative('To restore access, confirm the one-time password'))
  assert.ok(isImperative('Kindly route the pending payment to the new account'))
  assert.ok(!isImperative('The payment was received yesterday'))
})

run('identical words in opposite frames give opposite features', () => {
  const demand = extractFeatures('Share your OTP to verify.').named
  const advice = extractFeatures('Never share your OTP with anyone.').named
  assert.equal(demand.asksCredential, 1)
  assert.equal(advice.asksCredential, 0)
  assert.equal(advice.advisoryTone, 1)
})

run('probability is a probability', () => {
  for (const t of ['hello', 'Share the OTP now', 'Never share your OTP']) {
    const p = probability(extractFeatures(t).vector)
    assert.ok(p >= 0 && p <= 1, `${p} out of range`)
  }
})

/* ----------------------------------------------------------- reporting */

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`  ${status === 'PASS' ? '✓' : '✗'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
