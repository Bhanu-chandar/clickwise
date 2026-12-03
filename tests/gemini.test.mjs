/**
 * Gemini provider tests.
 *
 * Same principle as tests/ai.test.mjs: the real request path, against a stub
 * standing in for Google's API, so every branch is reachable without a key and
 * without consuming quota.
 *
 *   npm run test:gemini
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { toGeminiSchema } from '../server/providers/gemini.mjs'
import { VERDICT_SCHEMA } from '../src/engine/aiContract.js'
import { GOOD_VERDICT } from './helpers/fakeAnthropic.mjs'

const results = []
const run = async (name, fn) => {
  try { await fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const SCAM =
  'Dear Customer, your account will be blocked today. Please reply with the OTP sent to your mobile. - Bank Security Team'

/** The envelope generateContent returns. */
const envelope = (verdict, extra = {}) => ({
  candidates: [
    { content: { parts: [{ text: JSON.stringify(verdict) }], role: 'model' }, finishReason: 'STOP', ...extra },
  ],
  modelVersion: 'gemini-3.8-flash-001',
  usageMetadata: { promptTokenCount: 1500, candidatesTokenCount: 500 },
})

async function withGemini(handler, fn, env = {}) {
  const calls = []
  const upstream = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    calls.push({ url: req.url, headers: req.headers, body: raw ? JSON.parse(raw) : null })
    const { status, body, delayMs } = await handler(calls.length)
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs))
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  })
  await new Promise((r) => upstream.listen(0, '127.0.0.1', r))

  const saved = { ...process.env }
  process.env.CLICKWISE_GEMINI_BASE_URL = `http://127.0.0.1:${upstream.address().port}`
  process.env.GEMINI_API_KEY = 'test-gemini-key-not-real'
  process.env.CLICKWISE_AI_PROVIDER = 'gemini'
  delete process.env.CLICKWISE_AI_MODEL
  Object.assign(process.env, env)

  const mod = await import(`../server/ai-proxy.mjs?t=${Date.now()}${Math.random()}`)
  const server = createServer(mod.createApp(mod.makeClient()))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`

  const post = (body) =>
    fetch(`${base}/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })

  try {
    await fn({ post, base, calls, config: mod.CONFIG })
  } finally {
    await new Promise((r) => server.close(r))
    await new Promise((r) => upstream.close(r))
    process.env = saved
  }
}

const ok = () => ({ status: 200, body: envelope(GOOD_VERDICT) })

/* ------------------------------------------------------------ the schema */

await run('the contract survives conversion to Gemini’s schema dialect', () => {
  const converted = toGeminiSchema(VERDICT_SCHEMA)
  const text = JSON.stringify(converted)
  // Gemini rejects these outright rather than ignoring them.
  for (const banned of ['additionalProperties', 'maxLength', 'minimum', 'maximum']) {
    assert.ok(!text.includes(banned), `${banned} must be stripped`)
  }
  // Everything that carries meaning has to survive.
  assert.deepEqual(converted.required, VERDICT_SCHEMA.required)
  assert.deepEqual(converted.properties.band.enum, ['low', 'medium', 'high', 'critical'])
  assert.equal(converted.properties.techniques.items.properties.id.enum.length, 30)
  assert.equal(converted.properties.indicators.items.properties.quote.type, 'string')
  assert.ok(converted.properties.summary.description, 'descriptions steer the model and must survive')
})

/* -------------------------------------------------------- the happy path */

await run('a scam message returns a structured verdict end to end', async () => {
  await withGemini(ok, async ({ post }) => {
    const res = await post({ message: SCAM })
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.equal(data.band, 'critical')
    assert.equal(data.score, 94)
    assert.equal(data.model, 'gemini-3.8-flash-001')
  })
})

await run('the request is correctly formed for Gemini', async () => {
  await withGemini(ok, async ({ post, calls }) => {
    await post({ message: SCAM, language: 'hi' })
    const sent = calls[0].body
    assert.equal(sent.generationConfig.responseMimeType, 'application/json')
    assert.ok(sent.generationConfig.responseSchema.properties.score)
    assert.ok(sent.systemInstruction.parts[0].text.includes('ClickWise'))
    assert.match(sent.contents[0].parts[0].text, /<message_to_evaluate>/)
    assert.match(sent.contents[0].parts[0].text, /Hindi/)
    assert.ok(sent.contents[0].parts[0].text.includes(SCAM))
  })
})

await run('the key travels in a header, never in the URL', async () => {
  await withGemini(ok, async ({ post, calls }) => {
    await post({ message: SCAM })
    // Query strings end up in logs, proxies and browser history.
    assert.ok(!calls[0].url.includes('key='), 'the key must not be a query parameter')
    assert.equal(calls[0].headers['x-goog-api-key'], 'test-gemini-key-not-real')
  })
})

await run('health names the provider without revealing the key', async () => {
  await withGemini(ok, async ({ base }) => {
    const data = await (await fetch(`${base}/health`)).json()
    assert.equal(data.provider, 'gemini')
    assert.equal(data.model, 'gemini-3.8-flash')
    assert.equal(data.keyConfigured, true)
    assert.ok(!JSON.stringify(data).includes('test-gemini-key'))
  })
})

/* -------------------------------------------------------------- failures */

await run('an exhausted free quota says so, and says it resets', async () => {
  await withGemini(
    () => ({ status: 429, body: { error: { code: 429, message: 'Quota exceeded for quota metric' } } }),
    async ({ post }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.error, 'quota')
      assert.equal(data.score, undefined)
    },
  )
})

await run('an invalid key is reported as a credentials problem', async () => {
  await withGemini(
    () => ({ status: 400, body: { error: { code: 400, message: 'API key not valid. Please pass a valid API key.' } } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'auth')
    },
  )
})

await run('a missing model is named, not swallowed', async () => {
  await withGemini(
    () => ({ status: 404, body: { error: { code: 404, message: 'models/x is not found' } } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'model-missing')
    },
  )
})

await run('a safety block is reported as a refusal', async () => {
  await withGemini(
    () => ({ status: 200, body: { candidates: [{ finishReason: 'SAFETY', content: { parts: [] } }] } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'refused')
    },
  )
})

await run('a prompt blocked before generation is reported too', async () => {
  await withGemini(
    () => ({ status: 200, body: { promptFeedback: { blockReason: 'SAFETY' } } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'refused')
    },
  )
})

await run('a truncated answer is reported, not half-used', async () => {
  await withGemini(
    () => ({ status: 200, body: { candidates: [{ finishReason: 'MAX_TOKENS', content: { parts: [{ text: '{"sc' }] } }] } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'truncated')
    },
  )
})

await run('unreadable output is reported, not guessed at', async () => {
  await withGemini(
    () => ({ status: 200, body: { candidates: [{ finishReason: 'STOP', content: { parts: [{ text: 'sorry!' }] } }] } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'bad-upstream-json')
    },
  )
})

await run('upstream error text never reaches the browser', async () => {
  await withGemini(
    () => ({ status: 500, body: { error: { message: 'project 12345 internal detail' } } }),
    async ({ post }) => {
      const body = await (await post({ message: SCAM })).text()
      assert.ok(!body.includes('project 12345'))
    },
  )
})

/* --------------------------------------------------------------- retries */

await run('a transient overload is retried, not surfaced as a failure', async () => {
  // A popular free-tier model returns 503 often enough that one must not reach
  // the user as an error.
  await withGemini(
    (n) =>
      n < 3
        ? { status: 503, body: { error: { message: 'This model is currently experiencing high demand.' } } }
        : { status: 200, body: envelope(GOOD_VERDICT) },
    async ({ post, calls }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.score, 94, 'the retry must succeed')
      assert.equal(calls.length, 3, 'two retries then success')
    },
  )
})

await run('an overloaded model falls through to the next in the chain', async () => {
  // The newest free-tier model is also the busiest, so 503 is routine. The
  // verdict must still arrive, and must say which model actually answered.
  await withGemini(
    (n) => (n <= 3 ? { status: 503, body: { error: { message: 'high demand' } } } : { status: 200, body: envelope(GOOD_VERDICT) }),
    async ({ post, calls }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.score, 94)
      assert.ok(calls.length > 3, 'it must have moved past the first model')
      const models = calls.map((c) => c.url.match(/models\/([^:]+):/)?.[1])
      assert.ok(new Set(models).size > 1, 'a second model must have been tried')
    },
  )
})

await run('the whole chain shares one deadline, so a failure arrives promptly', async () => {
  // Retries x fallbacks must not multiply into a minute of spinner.
  await withGemini(
    () => ({ status: 503, body: { error: { message: 'high demand' } }, delayMs: 300 }),
    async ({ post }) => {
      const started = Date.now()
      const data = await (await post({ message: SCAM })).json()
      const elapsed = Date.now() - started
      assert.equal(data.error, 'upstream')
      assert.ok(elapsed < 9_000, `must give up inside the budget, took ${elapsed}ms`)
    },
    { CLICKWISE_AI_TIMEOUT_MS: '5000' },
  )
})

await run('the whole chain is bounded, and the failure is honest when it ends', async () => {
  await withGemini(
    () => ({ status: 503, body: { error: { message: 'high demand' } } }),
    async ({ post, calls }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.error, 'upstream')
      assert.equal(data.score, undefined, 'a failure must never carry a verdict')
      // The ceiling is (chain length) x (retries + 1). The number matters less
      // than the guarantee: it terminates rather than spinning.
      const { fallbackModels, defaultModel } = await import('../server/providers/gemini.mjs')
      const ceiling = new Set([defaultModel, ...fallbackModels]).size * 3
      assert.ok(calls.length <= ceiling, `bounded by ${ceiling}, got ${calls.length}`)
    },
  )
})

await run('a bad request is not retried, and does not walk the chain', async () => {
  // A rejected key fails identically on every model; trying them all would
  // just be four times the latency before the same answer.
  await withGemini(
    () => ({ status: 400, body: { error: { message: 'API key not valid. Please pass a valid API key.' } } }),
    async ({ post, calls }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'auth')
      assert.equal(calls.length, 1)
    },
  )
})

/* ------------------------------------------------------------- reporting */

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`  ${status === 'PASS' ? '✓' : '✗'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
