/**
 * The AI analyst — the primary evaluator.
 *
 * The browser sends the message to ClickWise's own server (server/ai-proxy.mjs),
 * which holds the API key and asks Claude to read the message. What comes back
 * is a judgement about meaning and intent, not a count of matched words.
 *
 * Two rules govern everything here:
 *
 *   1. **A model response is still input.** Every field is validated, clamped
 *      and type-checked before it can reach the UI. A structured output schema
 *      makes a malformed answer unlikely, not impossible, and this code also
 *      runs against whatever is at the configured endpoint.
 *
 *   2. **A failure is reported, never papered over.** If the service is down,
 *      the user is told so plainly and shown the local analysis instead. The
 *      app must never present a guess as if an AI had made it.
 *
 * The key lives in the proxy and never in this bundle. See README → AI analysis.
 */
import { BANDS, CONFIDENCE, TECHNIQUES, bandFromScore } from './aiContract.js'
import { resolveSpans } from './aiHighlight.js'

const ENDPOINT = import.meta.env?.VITE_AI_ANALYSIS_ENDPOINT ?? ''

export function aiStatus() {
  return ENDPOINT ? { configured: true, endpoint: ENDPOINT } : { configured: false, endpoint: null }
}

/* ------------------------------------------------------------- validation */

const str = (value, max) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

const strList = (value, maxItems, maxLen) =>
  Array.isArray(value)
    ? value
        .filter((x) => typeof x === 'string' && x.trim())
        .slice(0, maxItems)
        .map((x) => x.trim().slice(0, maxLen))
    : []

const SEVERITIES = ['low', 'medium', 'high']

/**
 * Accept only the shape that was asked for, and keep the parts that hold
 * together. An indicator with no title is dropped; a band that contradicts its
 * score is corrected rather than trusted.
 */
export function toVerdict(data, message = '') {
  const score = Math.max(0, Math.min(100, Math.round(Number(data?.score)) || 0))

  // The model picks the band, but it must stay consistent with its own score —
  // a "low" verdict carrying 90 points would mislead whichever the user reads.
  const claimed = BANDS.includes(data?.band) ? data.band : null
  const derived = bandFromScore(score)
  const band = claimed && Math.abs(BANDS.indexOf(claimed) - BANDS.indexOf(derived)) <= 1 ? claimed : derived

  const indicators = Array.isArray(data?.indicators)
    ? data.indicators
        .filter((i) => i && typeof i.title === 'string' && i.title.trim())
        .slice(0, 8)
        .map((i) => ({
          title: str(i.title, 120),
          detail: str(i.detail, 500),
          quote: str(i.quote, 300),
          severity: SEVERITIES.includes(i.severity) ? i.severity : 'medium',
        }))
    : []

  const techniques = Array.isArray(data?.techniques)
    ? data.techniques
        .filter((x) => x && TECHNIQUES.includes(x.id))
        .slice(0, 6)
        .map((x) => ({ id: x.id, detail: str(x.detail, 350) }))
    : []

  // Locate the quotes now, once, so the panel and the highlighted message
  // always agree about which words a finding refers to.
  const { spans, unlocated } = resolveSpans(message, indicators)

  return {
    engine: 'ai',
    score,
    band,
    confidence: CONFIDENCE.includes(data?.confidence) ? data.confidence : 'medium',
    request: str(data?.request, 240),
    summary: str(data?.summary, 700),
    techniques,
    indicators: indicators.map((indicator, index) => ({
      ...indicator,
      located: !unlocated.includes(index),
    })),
    spans,
    consequences: strList(data?.consequences, 4, 240),
    avoid: strList(data?.avoid, 5, 240),
    doNow: strList(data?.doNow, 5, 240),
    limitations: str(data?.limitations, 500),
    model: str(data?.model, 60),
    stub: isStubModel(data?.model),
    cached: Boolean(data?.cached),
    usage: data?.usage && typeof data.usage === 'object' ? data.usage : null,
  }
}

/**
 * A development stub returns the same canned verdict for every message. That is
 * useful for building the layout and dangerous everywhere else: it looks
 * exactly like a real analysis. Anything whose model name says "stub" is
 * flagged so the UI can shout about it.
 */
export const isStubModel = (model) => /stub|mock|fake|test/i.test(model ?? '')

/**
 * A verdict is only usable if it actually says something. A well-formed but
 * empty answer is a failure, not a result.
 */
function isUsable(verdict) {
  return Boolean(verdict.summary) && Boolean(verdict.request)
}

/* ----------------------------------------------------------------- errors */

/**
 * Every failure the UI can encounter, named. The copy lives in the i18n file
 * under `analyze.ai.errors`; this keeps the set closed so no error can reach a
 * user as an untranslated code.
 */
export const AI_ERRORS = [
  'not-configured',
  'offline',
  'network',
  'timeout',
  'rate-limited',
  'rate-limited-upstream',
  'auth',
  'billing',
  'quota',
  'model-missing',
  'refused',
  'truncated',
  'rejected',
  'upstream',
  'bad-upstream-json',
  'bad-response',
  'too-short',
  'too-long',
  'bad-json',
  'bad-request',
  'aborted',
]

const asReason = (value) => (AI_ERRORS.includes(value) ? value : 'upstream')

/** Worth offering a retry button for? A bad request will fail the same way twice. */
export const isTransient = (reason) =>
  ['network', 'timeout', 'upstream', 'rate-limited', 'rate-limited-upstream', 'offline', 'bad-upstream-json'].includes(
    reason,
  )

/* ------------------------------------------------------------------ fetch */

const CLIENT_TIMEOUT_MS = 60_000

/**
 * The verdict comes back in `language`, so a Telugu reader gets the reasoning
 * in Telugu — the part that actually transfers understanding — while the
 * quoted evidence stays in the message's own words.
 *
 * @returns {Promise<{ ok: true, verdict: object } | { ok: false, reason: string, detail?: string }>}
 */
export async function analyseWithAI(message, { signal, language = 'en' } = {}) {
  if (!ENDPOINT) return { ok: false, reason: 'not-configured' }
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, reason: 'offline' }
  }

  // The proxy has its own timeout; this one covers a server that accepts the
  // connection and then never answers at all.
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CLIENT_TIMEOUT_MS)
  const onAbort = () => controller.abort()
  signal?.addEventListener('abort', onAbort)

  try {
    const res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, language }),
      signal: controller.signal,
    })

    let data = null
    try {
      data = await res.json()
    } catch {
      return { ok: false, reason: 'bad-response' }
    }

    if (!res.ok || data?.error) {
      return { ok: false, reason: asReason(data?.error), detail: str(data?.detail, 200) }
    }
    if (typeof data?.score !== 'number') return { ok: false, reason: 'bad-response' }

    const verdict = toVerdict(data, message)
    if (!isUsable(verdict)) return { ok: false, reason: 'bad-response' }

    return { ok: true, verdict }
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { ok: false, reason: signal?.aborted ? 'aborted' : 'timeout' }
    }
    return { ok: false, reason: 'network' }
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', onAbort)
  }
}

/* -------------------------------------------------------------- agreement */

/**
 * Do the AI and the local checks disagree enough that the user should be told?
 *
 * Shown rather than hidden: when a deterministic check sees something the AI
 * did not, that gap is information the user deserves.
 */
export function compareVerdicts(ruleResult, aiVerdict) {
  if (!ruleResult || !aiVerdict) return null
  const ai = BANDS.indexOf(aiVerdict.band)
  const rule = BANDS.indexOf(ruleResult.band)
  const gap = ai - rule
  return {
    agree: Math.abs(gap) <= 0,
    close: Math.abs(gap) === 1,
    direction: gap > 0 ? 'ai-higher' : gap < 0 ? 'rule-higher' : 'same',
    gap: Math.abs(gap),
  }
}
