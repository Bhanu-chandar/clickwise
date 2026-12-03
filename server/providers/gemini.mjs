/**
 * Google Gemini provider.
 *
 * Chosen because its free tier is genuinely free — no payment method, no trial
 * clock — and it supports constrained JSON output, which is what lets the rest
 * of ClickWise treat a model answer as data rather than prose to be guessed at.
 *
 * Talks to the REST endpoint directly rather than through an SDK: it is one
 * POST, and a dependency that exists to wrap one POST is a dependency that can
 * break the build for no benefit.
 *
 * Key: https://aistudio.google.com/apikey  (free, no card)
 */
import { VERDICT_SCHEMA } from '../../src/engine/aiContract.js'
import { SYSTEM, userTurn } from '../aiPrompt.mjs'

export const id = 'gemini'
/**
 * Pinned, not an alias. `gemini-flash-latest` would silently change the app's
 * behaviour between runs with no deploy and no diff — unacceptable for a
 * product whose verdicts people are meant to trust, and for a project whose
 * results have to be reproducible. Change this deliberately.
 */
export const defaultModel = 'gemini-3.8-flash'

/**
 * Tried in order when the chosen model is overloaded.
 *
 * The newest free-tier model is also the most popular one, so 503 is a normal
 * condition rather than an exception. Falling through to a slightly older
 * sibling keeps the product working; the model that answered is reported in
 * the verdict, so nothing is hidden from the user.
 */
export const fallbackModels = [
  'gemini-3.7-flash',
  'gemini-flash-latest',
  // Lite models last: weaker at subtle reasoning, but far less contended. A
  // slightly rougher verdict that arrives beats a perfect one that 503s.
  'gemini-3.1-flash-lite',
  'gemini-flash-lite-latest',
]
export const keyEnv = 'GEMINI_API_KEY'
/**
 * Read per call rather than captured at module load: a value frozen at import
 * time cannot be overridden by a test that imports this module first, and the
 * failure mode is silent — the test passes while talking to the real API.
 */
const baseUrl = () => process.env.CLICKWISE_GEMINI_BASE_URL || 'https://generativelanguage.googleapis.com/v1beta'

/**
 * Gemini accepts an OpenAPI-flavoured subset of JSON Schema and rejects the
 * rest outright. Strip what it will not take.
 *
 * Dropping the length and range constraints is safe: `toVerdict()` in the
 * browser clamps every one of them anyway, because a model response is still
 * input whatever the schema claimed.
 */
export function toGeminiSchema(schema) {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema)
  if (!schema || typeof schema !== 'object') return schema

  const DROP = new Set([
    'additionalProperties',
    'maxLength',
    'minLength',
    'minimum',
    'maximum',
    'exclusiveMinimum',
    'exclusiveMaximum',
    'pattern',
    '$schema',
  ])

  const out = {}
  for (const [key, value] of Object.entries(schema)) {
    if (DROP.has(key)) continue
    out[key] = key === 'properties'
      ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, toGeminiSchema(v)]))
      : toGeminiSchema(value)
  }
  // Gemini emits object keys in schema order; naming it keeps the order stable.
  if (out.type === 'object' && out.properties) {
    out.propertyOrdering = Object.keys(out.properties)
  }
  return out
}

const SCHEMA = toGeminiSchema(VERDICT_SCHEMA)

export function makeClient(config) {
  return {
    apiKey: config.apiKey,
    model: config.model,
    timeoutMs: config.timeoutMs,
    retries: config.retries ?? 2,
    // The chosen model first, then the alternatives, with duplicates removed.
    chain: [...new Set([config.model, ...(config.fallbackModels ?? fallbackModels)])],
  }
}

/** Transient upstream states: worth trying again, unlike a bad key or a bad request. */
const RETRYABLE = new Set([429, 500, 502, 503, 504])

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * One HTTP attempt. Separated so the retry loop above stays readable, and so a
 * timeout aborts this attempt rather than the whole sequence.
 */
async function attempt(client, body, model, budgetMs) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), Math.max(1_000, budgetMs))
  try {
    return await fetch(`${baseUrl()}/models/${encodeURIComponent(model)}:generateContent`, {
      method: 'POST',
      // The key goes in a header, never the URL: query strings end up in logs,
      // proxies and browser history.
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': client.apiKey },
      signal: controller.signal,
      body,
    })
  } finally {
    clearTimeout(timer)
  }
}

/** Gemini signals a blocked or truncated answer through finishReason. */
const FINISH = {
  SAFETY: { error: 'refused', detail: 'The AI service declined to analyse this message.' },
  BLOCKLIST: { error: 'refused', detail: 'The AI service declined to analyse this message.' },
  PROHIBITED_CONTENT: { error: 'refused', detail: 'The AI service declined to analyse this message.' },
  SPII: { error: 'refused', detail: 'The AI service declined to analyse this message.' },
  RECITATION: { error: 'refused', detail: 'The AI service declined to analyse this message.' },
  MAX_TOKENS: { error: 'truncated', detail: 'The analysis was cut short before it finished.' },
}

export async function evaluate(client, { message, language }) {
  const payload = JSON.stringify({
    systemInstruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [{ text: userTurn(message, language) }] }],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: SCHEMA,
      temperature: 0.2,
      maxOutputTokens: 4096,
    },
  })

  // Two layers of resilience, because an overloaded free-tier model is a
  // normal condition: retry the same model with backoff, then move down the
  // chain to a less busy one. Only transient statuses do either — a bad key
  // would fail identically on every model.
  //
  // The whole sequence shares ONE deadline. Without it, retries and fallbacks
  // multiply: the user waits a minute to be told it did not work, which is a
  // worse experience than failing in five seconds.
  const deadline = Date.now() + client.timeoutMs
  const remaining = () => deadline - Date.now()

  let response
  let used = client.model
  outer: for (const model of client.chain) {
    used = model
    for (let tryNumber = 0; ; tryNumber += 1) {
      response = await attempt(client, payload, model, remaining())
      if (!RETRYABLE.has(response.status)) break outer
      if (tryNumber >= client.retries) break

      const retryAfter = Number(response.headers.get('retry-after'))
      const backoff = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 600 * 2 ** tryNumber
      // No point sleeping past the deadline, or retrying with no time left.
      if (remaining() - backoff < 1_500) break outer
      await wait(backoff)
    }
    if (remaining() < 1_500) break
  }

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    const err = new Error(body?.error?.message ?? 'gemini request failed')
    err.status = response.status
    throw err
  }

  const candidate = body?.candidates?.[0]
  if (!candidate) {
    // A prompt blocked before generation reports itself here instead.
    const blocked = body?.promptFeedback?.blockReason
    return blocked
      ? { ok: false, error: 'refused', detail: 'The AI service declined to analyse this message.' }
      : { ok: false, error: 'bad-upstream-json', detail: 'The AI service returned an empty answer.' }
  }

  const finish = candidate.finishReason
  if (finish && finish !== 'STOP' && FINISH[finish]) return { ok: false, ...FINISH[finish] }

  const text = candidate.content?.parts?.map((p) => p.text).join('') ?? ''
  let verdict
  try {
    verdict = JSON.parse(text)
  } catch {
    return { ok: false, error: 'bad-upstream-json', detail: 'The AI service returned an unreadable answer.' }
  }

  return {
    ok: true,
    verdict: {
      ...verdict,
      model: body.modelVersion ?? used,
      usage: {
        input: body.usageMetadata?.promptTokenCount ?? 0,
        output: body.usageMetadata?.candidatesTokenCount ?? 0,
        cacheRead: body.usageMetadata?.cachedContentTokenCount ?? 0,
      },
    },
  }
}

/**
 * Which models this key can actually use.
 *
 * Model availability varies by account and changes over time, so a 404 on the
 * configured model is a setup question, not a bug — and guessing is worse than
 * asking. `/models` on the service answers it without anyone handling the key.
 */
export async function listModels(client) {
  const response = await fetch(`${baseUrl()}/models`, {
    headers: { 'x-goog-api-key': client.apiKey },
  })
  const body = await response.json().catch(() => null)
  if (!response.ok) {
    const err = new Error(body?.error?.message ?? 'could not list models')
    err.status = response.status
    throw err
  }
  return (body?.models ?? [])
    .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
    .map((m) => ({
      id: m.name?.replace(/^models\//, ''),
      label: m.displayName,
      inputLimit: m.inputTokenLimit,
    }))
}

/**
 * Can this key actually generate with this model, right now?
 *
 * Listing is not enough: a model can appear in /models and still be refused to
 * newer accounts, which is exactly how an hour gets lost. The only honest
 * check is the smallest real request.
 *
 * @returns {{ ok: true } | { ok: false, status: number, message: string }}
 */
export async function probe(client) {
  const response = await attempt(
    client,
    JSON.stringify({
      contents: [{ parts: [{ text: 'ok' }] }],
      generationConfig: { maxOutputTokens: 1, temperature: 0 },
    }),
    client.model,
    10_000,
  )
  if (response.ok) return { ok: true }
  const body = await response.json().catch(() => null)
  return { ok: false, status: response.status, message: body?.error?.message ?? `HTTP ${response.status}` }
}

/**
 * Gemini's own failure vocabulary, mapped to ClickWise's. Returns null when the
 * error is not one this provider recognises, so the caller falls through to its
 * generic handling.
 */
export function describeError(error) {
  const status = error?.status ?? 0
  const text = error?.message ?? ''

  if (status === 429 || /quota|rate limit/i.test(text)) {
    return {
      http: 429,
      error: 'quota',
      detail: 'The free quota for this AI account is used up for now. It resets automatically.',
    }
  }
  if (status === 400 && /API key not valid|API_KEY_INVALID/i.test(text)) {
    return { http: 502, error: 'auth', detail: 'The AI service rejected this server’s credentials.' }
  }
  if (status === 403) {
    return { http: 502, error: 'auth', detail: 'The AI service rejected this server’s credentials.' }
  }
  if (status === 404) {
    return { http: 502, error: 'model-missing', detail: 'The configured AI model does not exist for this account.' }
  }
  return null
}
