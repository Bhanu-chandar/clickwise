/**
 * Browser-side AI tests: validation of the model's answer, and locating its
 * quotes inside the original message.
 *
 * The governing idea: a model response is still input. Everything here asks
 * what happens when the answer is wrong, hostile or malformed — because a
 * schema makes that unlikely, not impossible.
 *
 *   npm run test:ai-client
 */
import assert from 'node:assert/strict'
import { toVerdict, compareVerdicts, isTransient, AI_ERRORS } from '../src/engine/aiAnalysis.js'
import { locateQuote, resolveSpans, segmentMessage } from '../src/engine/aiHighlight.js'
import { BANDS, TECHNIQUES, bandFromScore } from '../src/engine/aiContract.js'

const results = []
const run = (name, fn) => {
  try { fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const base = {
  score: 70, band: 'high', confidence: 'high', request: 'r', summary: 's',
  techniques: [], indicators: [], consequences: [], avoid: [], doNow: [], limitations: 'l',
}

/* ------------------------------------------------------------ the bands */

run('score bands are continuous and ordered', () => {
  assert.equal(bandFromScore(0), 'low')
  assert.equal(bandFromScore(24), 'low')
  assert.equal(bandFromScore(25), 'medium')
  assert.equal(bandFromScore(59), 'medium')
  assert.equal(bandFromScore(60), 'high')
  assert.equal(bandFromScore(84), 'high')
  assert.equal(bandFromScore(85), 'critical')
  assert.equal(bandFromScore(100), 'critical')
})

run('a band that flatly contradicts its score is corrected', () => {
  // A "low" label on 95 points would mislead whichever of the two the user reads.
  assert.equal(toVerdict({ ...base, score: 95, band: 'low' }).band, 'critical')
  assert.equal(toVerdict({ ...base, score: 2, band: 'critical' }).band, 'low')
})

run('a band one step from its score is left alone', () => {
  // Judgement near a boundary is the model's to make.
  assert.equal(toVerdict({ ...base, score: 62, band: 'medium' }).band, 'medium')
  assert.equal(toVerdict({ ...base, score: 58, band: 'high' }).band, 'high')
})

run('an out-of-range or missing score is clamped, never trusted', () => {
  assert.equal(toVerdict({ ...base, score: 9999 }).score, 100)
  assert.equal(toVerdict({ ...base, score: -40 }).score, 0)
  assert.equal(toVerdict({ ...base, score: 'eighty' }).score, 0)
  assert.equal(toVerdict({ ...base, score: null }).score, 0)
})

/* -------------------------------------------------------- hostile input */

run('unknown enum values fall back instead of reaching the UI', () => {
  const v = toVerdict({
    ...base,
    confidence: '<script>',
    indicators: [{ title: 'x', detail: 'd', quote: 'q', severity: 'catastrophic' }],
  })
  assert.equal(v.confidence, 'medium')
  assert.equal(v.indicators[0].severity, 'medium')
})

run('unknown techniques are dropped, known ones kept', () => {
  const v = toVerdict({
    ...base,
    techniques: [{ id: 'otp-theft', detail: 'a' }, { id: 'mind-control', detail: 'b' }, { id: 123 }],
  })
  assert.equal(v.techniques.length, 1)
  assert.equal(v.techniques[0].id, 'otp-theft')
})

run('every technique in the contract has a name in all three languages', async () => {
  const { ui } = await import('../src/i18n/ui.js')
  for (const lang of ['en', 'hi', 'te']) {
    for (const id of TECHNIQUES) {
      assert.ok(ui[lang].analyze.ai.techniqueNames[id], `${lang} is missing ${id}`)
    }
  }
})

run('every error the client can produce has translated copy', async () => {
  const { ui } = await import('../src/i18n/ui.js')
  for (const lang of ['en', 'hi', 'te']) {
    for (const code of AI_ERRORS) {
      assert.ok(ui[lang].analyze.ai.errors[code], `${lang} is missing the error "${code}"`)
    }
  }
})

run('wrong types never crash the validator', () => {
  const v = toVerdict({
    score: {}, band: [], confidence: 7, request: null, summary: undefined,
    techniques: 'none', indicators: { a: 1 }, consequences: 5, avoid: null, doNow: 'x', limitations: [],
  })
  assert.equal(v.score, 0)
  assert.deepEqual(v.indicators, [])
  assert.deepEqual(v.avoid, [])
  assert.equal(v.summary, '')
})

run('overlong text is clamped rather than rendered whole', () => {
  const v = toVerdict({ ...base, summary: 'x'.repeat(5000), avoid: ['y'.repeat(5000)] })
  assert.ok(v.summary.length <= 700)
  assert.ok(v.avoid[0].length <= 240)
})

run('list lengths are capped at what the layout expects', () => {
  const many = Array.from({ length: 40 }, (_, i) => `item ${i}`)
  const v = toVerdict({
    ...base,
    avoid: many, doNow: many, consequences: many,
    indicators: many.map((m) => ({ title: m, detail: 'd', quote: '', severity: 'low' })),
  })
  assert.ok(v.indicators.length <= 8)
  assert.ok(v.avoid.length <= 5)
  assert.ok(v.consequences.length <= 4)
})

run('an indicator with no title is discarded', () => {
  const v = toVerdict({
    ...base,
    indicators: [{ title: '   ', detail: 'd', quote: 'q', severity: 'low' }, { detail: 'd' }],
  })
  assert.deepEqual(v.indicators, [])
})

/* ------------------------------------------------------------- quoting */

const MSG = 'Dear Customer,\nYour KYC is pending. Please reply with the OTP  sent to you — account will be blocked.'

run('an exact quote is located', () => {
  assert.deepEqual(locateQuote(MSG, 'Your KYC is pending'), { start: 15, end: 34 })
})

run('a quote the model tidied is still located', () => {
  // Case changed, double space collapsed, em dash normalised.
  assert.ok(locateQuote(MSG, 'reply with the OTP sent to you'))
  assert.ok(locateQuote(MSG, 'YOUR KYC IS PENDING'))
})

run('a quote that is not in the message is reported, never guessed', () => {
  assert.equal(locateQuote(MSG, 'click this link to verify'), null)
  assert.equal(locateQuote(MSG, 'xx'), null)
})

run('an exact quote is honoured however short', () => {
  // The model quoted the message faithfully; highlighting it is correct.
  assert.deepEqual(locateQuote(MSG, 'Your KYC'), { start: 15, end: 23 })
})

run('the degraded match needs real substance before it anchors a highlight', () => {
  // Only the leading words of these exist in the message. A highlight may be
  // trimmed to what is actually there, but never invented from a weak overlap.
  assert.ok(
    locateQuote(MSG, 'Your KYC is pending and overdue since March'),
    'a long true prefix may still highlight',
  )
  assert.equal(
    locateQuote(MSG, 'Dear sir, kindly remit the amount'),
    null,
    'a quote sharing only a couple of words must not anchor anything',
  )
})

run('an unlocated quote is flagged on its indicator', () => {
  const v = toVerdict(
    { ...base, indicators: [
      { title: 'real', detail: 'd', quote: 'Your KYC is pending', severity: 'high' },
      { title: 'invented', detail: 'd', quote: 'send Rs 5000 to this account', severity: 'high' },
    ] },
    MSG,
  )
  assert.equal(v.indicators[0].located, true)
  assert.equal(v.indicators[1].located, false)
  assert.equal(v.spans.length, 1, 'only the real quote may be highlighted')
})

run('overlapping findings are resolved by severity, not by order', () => {
  const text = 'please share the OTP now'
  const { spans } = resolveSpans(text, [
    { quote: 'share the OTP', severity: 'low' },
    { quote: 'share the OTP now', severity: 'high' },
  ])
  assert.equal(spans.length, 1)
  assert.equal(spans[0].severity, 'high')
})

run('segments reproduce the message exactly, whatever the spans say', () => {
  const { spans } = resolveSpans(MSG, [
    { quote: 'Your KYC is pending', severity: 'high' },
    { quote: 'account will be blocked', severity: 'medium' },
  ])
  assert.equal(segmentMessage(MSG, spans).map((s) => s.text).join(''), MSG)
})

run('a message with no findings renders as one unmarked segment', () => {
  const segs = segmentMessage(MSG, [])
  assert.equal(segs.length, 1)
  assert.equal(segs[0].marked, false)
})

run('a stub verdict is flagged so it cannot pass as an analysis', () => {
  // The stub returns the same canned answer for every message. If that ever
  // reaches a user unlabelled, the product is lying to them.
  assert.equal(toVerdict({ ...base, model: 'stub-not-a-real-model' }).stub, true)
  assert.equal(toVerdict({ ...base, model: 'mock-upstream' }).stub, true)
  assert.equal(toVerdict({ ...base, model: 'claude-opus-5-5' }).stub, false)
  assert.equal(toVerdict({ ...base }).stub, false)
})

run('the stub warning is translated into every language', async () => {
  const { ui } = await import('../src/i18n/ui.js')
  for (const lang of ['en', 'hi', 'te']) {
    assert.ok(ui[lang].analyze.ai.stubTitle, `${lang} is missing stubTitle`)
    assert.ok(ui[lang].analyze.ai.stubBody, `${lang} is missing stubBody`)
  }
})

/* ---------------------------------------------------------- agreement */

run('agreement between the two engines is reported accurately', () => {
  const rule = (band) => ({ band, score: 0 })
  assert.equal(compareVerdicts(rule('high'), { band: 'high' }).agree, true)
  assert.equal(compareVerdicts(rule('medium'), { band: 'high' }).close, true)
  assert.equal(compareVerdicts(rule('low'), { band: 'critical' }).gap, 3)
  assert.equal(compareVerdicts(rule('low'), { band: 'critical' }).direction, 'ai-higher')
  assert.equal(compareVerdicts(rule('critical'), { band: 'low' }).direction, 'rule-higher')
  assert.equal(compareVerdicts(null, { band: 'low' }), null)
})

run('only recoverable failures offer a retry', () => {
  assert.equal(isTransient('network'), true)
  assert.equal(isTransient('timeout'), true)
  assert.equal(isTransient('upstream'), true)
  assert.equal(isTransient('too-short'), false, 'retrying cannot fix the input')
  assert.equal(isTransient('not-configured'), false)
  assert.equal(isTransient('auth'), false, 'a bad key will not fix itself')
})

run('the band list stays in the order the UI compares on', () => {
  assert.deepEqual(BANDS, ['low', 'medium', 'high', 'critical'])
})

/* ----------------------------------------------------------- reporting */

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`  ${status === 'PASS' ? '✓' : '✗'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
