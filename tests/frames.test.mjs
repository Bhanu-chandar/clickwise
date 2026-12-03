/**
 * Context-analysis tests.
 *
 * Regression suite for the defect this module exists to fix: the matcher saw
 * "share your OTP" inside "Never share your OTP" and scored the message High.
 * These cases pin the distinction between a demand and everything else.
 *
 *   npm run test:frames
 */
import assert from 'node:assert/strict'
import { classifySpan, classifyMessage, FRAME } from '../src/engine/linguistics.js'
import { analyseMessage } from '../src/engine/detectionEngine.js'

const results = []
const run = (name, fn) => {
  try { fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const frameOf = (text, needle) => classifySpan(text, text.indexOf(needle)).frame

/* ------------------------------------------------------------- the defect */

run('REGRESSION: "Never share your OTP" is advice, not a demand', () => {
  assert.equal(frameOf('Never share your OTP with anyone.', 'share your OTP'), FRAME.prohibition)
  assert.equal(analyseMessage('Never share your OTP with anyone.').band, 'low')
})

run('REGRESSION: ClickWise’s own safety advice scores Low', () => {
  for (const advice of [
    'Never share your OTP. No bank, courier or officer ever needs it.',
    'Receiving money never needs your UPI PIN or a QR scan.',
    'Remember, no bank will ever ask for your UPI PIN.',
    'Do not share the OTP sent to your mobile with anyone who calls you.',
    'I will never ask you to share your OTP or PIN.',
  ]) {
    const r = analyseMessage(advice)
    assert.equal(r.band, 'low', `"${advice.slice(0, 40)}" scored ${r.score}/${r.band}`)
  }
})

/* ----------------------------------------------------------------- frames */

run('an unnegated instruction is a demand', () => {
  assert.equal(frameOf('Share the OTP sent to your mobile.', 'share the OTP'.replace('s', 'S')), FRAME.demand)
  assert.equal(frameOf('Please share the OTP immediately.', 'share the OTP'), FRAME.demand)
})

run('negation does not reach across a clause boundary', () => {
  // "Don't" negates "delay", not "share" — the comma ends its scope.
  assert.equal(frameOf("Don't delay, share the OTP now.", 'share the OTP'), FRAME.demand)
  assert.equal(frameOf('Do not wait. Share the OTP now.', 'Share the OTP'), FRAME.demand)
})

run('negation reaches across words inside one clause', () => {
  assert.equal(frameOf('No bank will ever ask for your UPI PIN.', 'ask for your UPI PIN'), FRAME.prohibition)
})

run('reported speech is recognised', () => {
  assert.equal(frameOf('A scammer called and said: share the OTP.', 'share the OTP'), FRAME.report)
  assert.equal(frameOf('He asked me to share the OTP.', 'share the OTP'), FRAME.report)
})

run('quoted text is treated as somebody else’s words', () => {
  assert.equal(frameOf('The message said "share the OTP now" and I nearly did.', 'share the OTP'), FRAME.report)
})

run('a hypothetical is not a demand', () => {
  assert.equal(frameOf('If someone asks you to share your OTP, refuse.', 'share your OTP'), FRAME.hypothetical)
})

run('unapostrophised spellings still negate', () => {
  assert.equal(frameOf('Dont share your OTP with callers.', 'share your OTP'), FRAME.prohibition)
})

/* --------------------------------------------------------------- scoring */

run('a suppressed indicator is reported, not silently dropped', () => {
  const r = analyseMessage('Never share your OTP with anyone who calls you.')
  assert.ok(r.suppressed.length > 0, 'nothing was reported as suppressed')
  const otp = r.suppressed.find((i) => i.id === 'otpRequest')
  assert.ok(otp, 'the OTP rule should appear as suppressed')
  assert.equal(otp.frame, FRAME.prohibition)
  assert.ok(otp.suppressedBy, 'the suppressing word should be named')
})

run('a critical rule cannot force High when it is a prohibition', () => {
  const r = analyseMessage('Never share your OTP, and never approve a UPI request to receive money.')
  assert.equal(r.criticalIds.length, 0)
  assert.equal(r.band, 'low')
})

run('a critical rule still forces High when it is a demand', () => {
  const r = analyseMessage('Share the OTP sent to your mobile to complete verification.')
  assert.ok(r.criticalIds.includes('otpRequest'))
  assert.equal(r.band, 'high')
})

run('reported speech scores lower than the same words as a demand', () => {
  const demand = analyseMessage('Share the OTP sent to your registered mobile right now.')
  const report = analyseMessage('A scammer called and said I should share the OTP sent to my mobile.')
  assert.ok(report.score < demand.score, `report ${report.score} should be below demand ${demand.score}`)
})

run('mixed messages still count the real demand', () => {
  // Advice wrapper around a genuine ask — the ask must win.
  const r = analyseMessage(
    'We never ask for your PIN. However, to release your refund, share the OTP sent to your mobile now.',
  )
  assert.equal(r.band, 'high')
})

/* ------------------------------------------------------- message framing */

run('classifyMessage recognises advisory messages', () => {
  const m = classifyMessage('Never share your OTP.', [FRAME.prohibition])
  assert.equal(m.isAdvisory, true)
  assert.equal(m.demands, 0)
})

run('classifyMessage recognises a retelling', () => {
  const m = classifyMessage('A scammer asked me for the OTP.', [FRAME.report])
  assert.equal(m.isRetelling, true)
})

/* ----------------------------------------------------- no false negatives */

run('every real scam in the corpus still scores Medium or High', async () => {
  const { SAMPLES } = await import('../src/data/samples.js')
  const { SCAM_TOPICS } = await import('../src/data/scamLibrary.js')
  const scams = [
    ...SAMPLES.filter((s) => s.id !== 'legit').map((s) => s.body),
    ...SCAM_TOPICS.map((t) => t.example),
  ]
  for (const scam of scams) {
    const r = analyseMessage(scam)
    assert.notEqual(r.band, 'low', `missed: "${scam.slice(0, 50)}" scored ${r.score}`)
  }
})

run('genuine messages still score zero', async () => {
  for (const ok of [
    'Your Amazon order 402-9918734 has been shipped and arrives Thursday.',
    'Hi beta, I reached home safely. The train was late by two hours.',
    'Your OTP for Amazon login is 884231. Do not share this code with anyone.',
  ]) {
    assert.equal(analyseMessage(ok).score, 0, `false positive on "${ok.slice(0, 40)}"`)
  }
})

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`${status === 'PASS' ? '  ✓' : '  ✗'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
process.exit(failed.length ? 1 : 0)
