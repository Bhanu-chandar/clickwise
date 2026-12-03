/**
 * ClickWise AI evaluation service.
 *
 * The browser must never hold an Anthropic API key — anyone could read it out
 * of the bundle and spend your credits. This server holds the key, takes a
 * message from the app, asks Claude to evaluate it, validates the answer, and
 * returns a structured verdict.
 *
 *   npm install            # @anthropic-ai/sdk is a dependency
 *   export ANTHROPIC_API_KEY=sk-ant-...
 *   npm run ai-proxy
 *
 * Then in clickwise/.env.local:
 *   VITE_AI_ANALYSIS_ENDPOINT=http://localhost:8787/analyse
 *
 * Endpoints:
 *   GET  /health    configuration and liveness; never reveals the key
 *   POST /analyse   { message } -> verdict
 *
 * Design rules, in order of importance:
 *   1. A failed call returns an error. It never returns an invented verdict.
 *   2. The key never leaves this process, and upstream errors never reach the
 *      browser verbatim.
 *   3. Every call costs money, so identical messages are served from cache and
 *      the system prompt is cached upstream.
 */
import { createServer } from 'node:http'
import { createHash } from 'node:crypto'
import { LANGUAGES } from './aiPrompt.mjs'
import { selectProvider } from './providers/index.mjs'

/* --------------------------------------------------------------- config */

const num = (value, fallback) => {
  const n = Number(value)
  return Number.isFinite(n) && n > 0 ? n : fallback
}

/** Like `num`, but 0 is a legitimate setting (retries, for instance). */
const count = (value, fallback) => {
  const n = Number(value)
  return Number.isInteger(n) && n >= 0 ? n : fallback
}

export const PROVIDER = selectProvider()

export const CONFIG = {
  port: num(process.env.CLICKWISE_AI_PORT ?? process.env.PORT, 8787),
  provider: PROVIDER?.id ?? null,
  model: process.env.CLICKWISE_AI_MODEL ?? PROVIDER?.defaultModel ?? 'unset',
  effort: process.env.CLICKWISE_AI_EFFORT ?? 'medium',
  timeoutMs: num(process.env.CLICKWISE_AI_TIMEOUT_MS, 45_000),
  maxChars: num(process.env.CLICKWISE_AI_MAX_CHARS, 5_000),
  minChars: 12,
  maxBodyBytes: 64_000,
  cacheTtlMs: num(process.env.CLICKWISE_AI_CACHE_TTL_MS, 15 * 60_000),
  cacheMax: 200,
  rate: {
    windowMs: 60_000,
    max: num(process.env.CLICKWISE_AI_RATE_MAX, 20),
    burst: num(process.env.CLICKWISE_AI_RATE_BURST, 5),
  },
  // Vite walks up from 5173 when the port is taken, so the development default
  // covers the range it actually lands on. A production deployment sets
  // CLICKWISE_AI_ORIGINS to its own origin and none of this applies.
  origins: (
    process.env.CLICKWISE_AI_ORIGINS ??
    process.env.CLICKWISE_ALLOWED_ORIGINS ??
    [5173, 5174, 5175, 5176].flatMap((port) => [`http://localhost:${port}`, `http://127.0.0.1:${port}`]).join(',')
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
}

/* ---------------------------------------------------------------- client */

/** Hands the selected provider the settings it needs, and nothing else. */
export function makeClient(provider = PROVIDER) {
  if (!provider) throw new Error('No AI provider is configured.')
  return provider.makeClient({
    apiKey: process.env[provider.keyEnv],
    model: CONFIG.model,
    effort: CONFIG.effort,
    timeoutMs: CONFIG.timeoutMs,
    retries: count(process.env.CLICKWISE_AI_RETRIES, 2),
    fallbackModels: process.env.CLICKWISE_AI_FALLBACK_MODELS?.split(',').map((m) => m.trim()).filter(Boolean),
  })
}

/* ----------------------------------------------------------------- cache */

/** message hash -> { verdict, at }. Bounded, so a long-running server cannot grow without limit. */
const cache = new Map()
const keyOf = (message, language) =>
  createHash('sha256').update(`${CONFIG.model}\u0000${language}\u0000${message}`).digest('hex')

function cacheGet(key) {
  const entry = cache.get(key)
  if (!entry) return null
  if (Date.now() - entry.at > CONFIG.cacheTtlMs) {
    cache.delete(key)
    return null
  }
  // Refresh recency so the eviction below is least-recently-used.
  cache.delete(key)
  cache.set(key, entry)
  return entry.verdict
}

function cacheSet(key, verdict) {
  cache.set(key, { verdict, at: Date.now() })
  while (cache.size > CONFIG.cacheMax) cache.delete(cache.keys().next().value)
}

/* ------------------------------------------------------------ rate limit */

const hits = new Map()

/** @returns {null | { retryAfter: number, reason: string }} */
export function rateCheck(ip, now = Date.now()) {
  const bucket = (hits.get(ip) ?? []).filter((t) => now - t < CONFIG.rate.windowMs)
  // A burst guard as well as a window cap: a runaway render loop fires fast.
  const recent = bucket.filter((t) => now - t < 10_000)
  if (recent.length >= CONFIG.rate.burst) return { retryAfter: 10, reason: 'burst' }
  if (bucket.length >= CONFIG.rate.max) return { retryAfter: 60, reason: 'window' }
  bucket.push(now)
  hits.set(ip, bucket)
  if (hits.size > 5_000) hits.clear()
  return null
}

/* -------------------------------------------------------------- validation */

/**
 * @returns {{ ok: true, message: string } | { ok: false, error: string, detail: string }}
 */
export function validateRequest(raw) {
  let parsed
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'bad-json', detail: 'The request body was not valid JSON.' }
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'bad-request', detail: 'Expected a JSON object with a "message" field.' }
  }
  if (typeof parsed.message !== 'string') {
    return { ok: false, error: 'bad-request', detail: 'The "message" field must be a string.' }
  }
  const message = parsed.message.trim()
  if (message.length < CONFIG.minChars) {
    return {
      ok: false,
      error: 'too-short',
      detail: `A message needs at least ${CONFIG.minChars} characters to be worth analysing.`,
    }
  }
  if (message.length > CONFIG.maxChars) {
    return {
      ok: false,
      error: 'too-long',
      detail: `Messages are limited to ${CONFIG.maxChars.toLocaleString()} characters.`,
    }
  }
  // An unknown language is not worth failing a request over — fall back to
  // English rather than refusing to analyse a possible scam.
  const language = LANGUAGES[parsed.language] ? parsed.language : 'en'
  return { ok: true, message, language }
}

/* ------------------------------------------------------------------ http */

const CORS = (origin) => ({
  'Access-Control-Allow-Origin': origin ?? CONFIG.origins[0] ?? '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Max-Age': '86400',
  Vary: 'Origin',
})

const send = (res, status, body, origin, extra = {}) => {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...CORS(origin), ...extra })
  res.end(JSON.stringify(body))
}

/**
 * Upstream failures, mapped to something the UI can say out loud. The upstream
 * message itself is logged, never returned — it can carry account detail.
 */
export function describeUpstream(error, provider = PROVIDER) {
  // The provider gets first refusal: it knows its own failure vocabulary.
  const specific = provider?.describeError?.(error)
  if (specific) return specific

  const status = error?.status ?? 0
  if (error?.name === 'AbortError') {
    return { http: 504, error: 'timeout', detail: 'The AI service took too long to answer.' }
  }
  if (status === 408 || status === 504) {
    return { http: 504, error: 'timeout', detail: 'The AI service took too long to answer.' }
  }
  if (status === 401 || status === 403) {
    return { http: 502, error: 'auth', detail: 'The AI service rejected this server’s credentials.' }
  }
  if (status === 429) {
    return { http: 429, error: 'rate-limited-upstream', detail: 'The AI service is rate limiting this server.' }
  }
  if (status === 400) {
    return { http: 502, error: 'rejected', detail: 'The AI service rejected the request.' }
  }
  if (status >= 500) {
    return { http: 502, error: 'upstream', detail: 'The AI service is temporarily unavailable.' }
  }
  return { http: 502, error: 'upstream', detail: 'The AI service could not be reached.' }
}

/* --------------------------------------------------------------- the call */

export async function evaluate(client, message, language = 'en', provider = PROVIDER) {
  return provider.evaluate(client, { message, language })
}

/* -------------------------------------------------------------- the server */

export function createApp(client) {
  return async (req, res) => {
    const origin = req.headers.origin
    const allowed = !origin || CONFIG.origins.includes(origin)
    const url = (req.url ?? '/').split('?')[0]

    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS(allowed ? origin : undefined))
      return res.end()
    }
    if (!allowed) return send(res, 403, { error: 'origin-not-allowed' })

    if (req.method === 'GET' && url === '/health') {
      return send(
        res,
        200,
        {
          ok: true,
          provider: CONFIG.provider,
          model: CONFIG.model,
          effort: CONFIG.effort,
          // Presence only. The key itself is never serialised.
          keyConfigured: Boolean(PROVIDER && process.env[PROVIDER.keyEnv]),
          cached: cache.size,
          maxChars: CONFIG.maxChars,
        },
        origin,
      )
    }

    // A setup aid: which models can this key actually use? Read-only, and the
    // key never appears in the answer.
    if (req.method === 'GET' && url === '/models') {
      if (!PROVIDER?.listModels) {
        return send(res, 501, { error: 'unsupported', detail: 'This provider cannot list models.' }, origin)
      }
      try {
        const models = await PROVIDER.listModels(makeClient())
        return send(res, 200, { provider: CONFIG.provider, configured: CONFIG.model, models }, origin)
      } catch (error) {
        const mapped = describeUpstream(error)
        console.error('[clickwise-ai] models', error?.status ?? '', error?.message ?? error)
        return send(res, mapped.http, { error: mapped.error, detail: mapped.detail }, origin)
      }
    }

    if (req.method !== 'POST' || url !== '/analyse') {
      return send(res, 404, { error: 'not-found', detail: 'POST /analyse, or GET /health or /models.' }, origin)
    }

    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || 'unknown'
    const limited = rateCheck(ip)
    if (limited) {
      return send(
        res,
        429,
        { error: 'rate-limited', detail: 'Too many analyses from this address. Wait a moment and try again.' },
        origin,
        { 'Retry-After': String(limited.retryAfter) },
      )
    }

    let raw = ''
    let oversize = false
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > CONFIG.maxBodyBytes) {
        oversize = true
        // Stop reading, but answer before hanging up: a destroyed socket
        // reaches the browser as "network error", which tells it nothing.
        req.pause()
        break
      }
    }
    if (oversize) {
      send(res, 413, { error: 'too-long', detail: 'That message is too large to analyse.' }, origin)
      req.resume()
      req.on('end', () => {})
      return
    }

    const check = validateRequest(raw)
    if (!check.ok) return send(res, 400, { error: check.error, detail: check.detail }, origin)

    const key = keyOf(check.message, check.language)
    const hit = cacheGet(key)
    if (hit) return send(res, 200, { ...hit, cached: true }, origin)

    try {
      const outcome = await evaluate(client, check.message, check.language)
      if (!outcome.ok) {
        console.warn('[clickwise-ai]', outcome.error)
        return send(res, 502, { error: outcome.error, detail: outcome.detail }, origin)
      }
      cacheSet(key, outcome.verdict)
      return send(res, 200, { ...outcome.verdict, cached: false }, origin)
    } catch (error) {
      const mapped = describeUpstream(error)
      console.error('[clickwise-ai]', error?.status ?? '', error?.message ?? error)
      return send(res, mapped.http, { error: mapped.error, detail: mapped.detail }, origin)
    }
  }
}

/* ------------------------------------------------------------------ main */

const isMain = import.meta.url === `file://${process.argv[1]}`

if (isMain) {
  if (!PROVIDER) {
    console.error('\n  No AI provider is configured.\n')
    console.error('  Free option — Google Gemini (no card required):')
    console.error('    export GEMINI_API_KEY=...        key: https://aistudio.google.com/apikey')
    console.error('  Paid option — Anthropic:')
    console.error('    export ANTHROPIC_API_KEY=sk-ant-...   key: https://console.anthropic.com/settings/keys\n')
    process.exit(1)
  }
  if (!process.env[PROVIDER.keyEnv]) {
    console.error(`\n  ${PROVIDER.keyEnv} is not set for provider "${PROVIDER.id}".\n`)
    process.exit(1)
  }
  // Check the model before serving, not on the first request. Availability
  // varies by account and changes over time, and a failure twenty minutes into
  // a demo is the worst moment to discover it.
  //
  // The check is a real generation, not a lookup: a model can be listed and
  // still be refused, which is a confusing way to lose an afternoon.
  if (PROVIDER.probe) {
    const result = await PROVIDER.probe(makeClient()).catch((error) => ({
      ok: false,
      status: 0,
      message: error?.message ?? String(error),
    }))

    if (!result.ok && (result.status === 404 || result.status === 400)) {
      console.error(`\n  The model "${CONFIG.model}" cannot be used by this account.\n`)
      console.error(`  ${result.message}\n`)
      if (PROVIDER.listModels) {
        const models = await PROVIDER.listModels(makeClient()).catch(() => [])
        const usable = models.map((m) => m.id).filter((id) => /flash|pro/.test(id) && !/preview|tts|image|omni|lyria|nano/.test(id))
        if (usable.length) {
          console.error('  Models this account lists:')
          for (const id of usable.slice(0, 8)) console.error(`    ${id}`)
        }
      }
      console.error(`\n  Pick one with:  CLICKWISE_AI_MODEL=<id> npm run ai-proxy\n`)
      process.exit(1)
    }

    if (!result.ok) {
      // Overload and the like: worth starting anyway, since it may clear — but
      // say so now rather than letting every analysis fail unexplained.
      console.warn(`\n  Warning: the model did not answer a test request.`)
      console.warn(`  ${result.message}`)
      console.warn(`  The service will start, but analyses may fail until this clears.\n`)
    } else {
      console.log(`\n  Model check: ${CONFIG.model} answered a test request.`)
    }
  }

  const server = createServer(createApp(makeClient()))

  // A raw EADDRINUSE stack trace tells the operator nothing they can act on.
  // The usual cause is a previous run of this same service still holding the
  // port, so say that, and say how to clear it.
  server.on('error', (error) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`\n  Port ${CONFIG.port} is already in use.\n`)
      console.error('  Another ClickWise AI service is probably still running. Stop it with:')
      console.error(`    lsof -ti:${CONFIG.port} | xargs kill -9\n`)
      console.error(`  Or run this one on a different port:`)
      console.error(`    CLICKWISE_AI_PORT=8790 npm run ai-proxy\n`)
      process.exit(1)
    }
    console.error('\n  Could not start the AI service:', error.message, '\n')
    process.exit(1)
  })

  server.listen(CONFIG.port, () => {
    console.log(`\n  ClickWise AI service`)
    console.log(`  analyse  http://localhost:${CONFIG.port}/analyse`)
    console.log(`  health   http://localhost:${CONFIG.port}/health`)
    console.log(`  models   http://localhost:${CONFIG.port}/models`)
    console.log(`  provider ${CONFIG.provider}`)
    console.log(`  model    ${CONFIG.model}`)
    console.log(`  origins  ${CONFIG.origins.join(', ')}\n`)
  })
}
