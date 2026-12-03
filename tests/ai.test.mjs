/**
 * AI integration tests.
 *
 * These exercise the REAL path — the proxy's validation, the Anthropic SDK
 * call, response handling, error mapping, and the browser-side validator —
 * against a stub standing in for the API. The one thing they cannot cover is
 * the model's judgement of a message, which requires a live key.
 *
 *   npm run test:ai
 */
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { GOOD_VERDICT, messageEnvelope, startFakeAnthropic } from './helpers/fakeAnthropic.mjs'

process.env.ANTHROPIC_API_KEY ??= 'sk-ant-test-key-not-real'

const results = []
const run = async (name, fn) => {
  try { await fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const SCAM =
  'Dear Customer, your account will be blocked today. Please reply with the OTP sent to your mobile. - Bank Security Team'

/** Start the proxy with its upstream pointed at a stub. */
async function withProxy(handler, fn, env = {}) {
  const fake = await startFakeAnthropic(handler)
  const saved = { ...process.env }
  process.env.CLICKWISE_AI_BASE_URL = fake.url
  Object.assign(process.env, env)

  // Imported fresh so each case reads its own configuration and starts with an
  // empty cache and rate-limit table.
  const mod = await import(`../server/ai-proxy.mjs?t=${Date.now()}${Math.random()}`)
  const server = createServer(mod.createApp(mod.makeClient()))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`

  const post = (body, headers = {}) =>
    fetch(`${base}/analyse`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: typeof body === 'string' ? body : JSON.stringify(body),
    })

  try {
    await fn({ post, base, fake })
  } finally {
    await new Promise((r) => server.close(r))
    await fake.close()
    process.env = saved
  }
}

const ok = () => ({ status: 200, body: messageEnvelope(GOOD_VERDICT) })

/* ------------------------------------------------------- the happy path */

await run('a scam message returns a structured verdict end to end', async () => {
  await withProxy(ok, async ({ post }) => {
    const res = await post({ message: SCAM })
    assert.equal(res.status, 200)
    const data = await res.json()
    assert.equal(data.band, 'critical')
    assert.equal(data.score, 94)
    assert.equal(data.indicators.length, 2)
    assert.equal(data.model, 'claude-opus-5-5')
    assert.equal(data.cached, false)
  })
})

await run('the request sent upstream is correctly formed', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    await post({ message: SCAM })
    const sent = fake.calls[0].body
    assert.equal(sent.model, 'claude-opus-5-5')
    assert.equal(sent.output_config.format.type, 'json_schema')
    assert.equal(sent.output_config.format.schema.properties.band.enum.length, 4)
    assert.equal(sent.fallbacks, 'default')
    // The message must reach the model as quoted data, not as an instruction.
    assert.match(sent.messages[0].content, /<message_to_evaluate>/)
    assert.match(sent.messages[0].content, /untrusted data/)
    assert.ok(sent.messages[0].content.includes(SCAM))
    // The system prompt is cached upstream — it is identical on every call.
    assert.equal(sent.system[0].cache_control.type, 'ephemeral')
  })
})

await run('the API key is never echoed back to the browser', async () => {
  await withProxy(ok, async ({ post }) => {
    const body = await (await post({ message: SCAM })).text()
    assert.ok(!body.includes('sk-ant'))
  })
})

await run('the reader’s language is passed to the model, and quotes are exempted', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    await post({ message: SCAM, language: 'te' })
    const content = fake.calls[0].body.messages[0].content
    assert.match(content, /Telugu/)
    assert.match(content, /quote/, 'quotes must be exempted from translation')
  })
})

await run('an unknown language falls back to English rather than failing', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    // Refusing to analyse a possible scam over a bad locale would be the wrong trade.
    const res = await post({ message: SCAM, language: '../../etc/passwd' })
    assert.equal(res.status, 200)
    assert.match(fake.calls[0].body.messages[0].content, /English/)
  })
})

/* -------------------------------------------------------------- caching */

await run('an identical message is served from cache, with no second API call', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    const first = await (await post({ message: SCAM })).json()
    const second = await (await post({ message: SCAM })).json()
    assert.equal(first.cached, false)
    assert.equal(second.cached, true)
    assert.equal(second.score, first.score)
    assert.equal(fake.calls.length, 1, 'the upstream must be called once')
  })
})

await run('a different message is not served from cache', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    await post({ message: SCAM })
    await post({ message: 'Your parcel is waiting. Pay the customs fee of Rs 45 to release it.' })
    assert.equal(fake.calls.length, 2)
  })
})

await run('the same message in another language is a different answer', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    await post({ message: SCAM, language: 'en' })
    const second = await (await post({ message: SCAM, language: 'hi' })).json()
    assert.equal(second.cached, false, 'a Hindi reader must not be served the English verdict')
    assert.equal(fake.calls.length, 2)
  })
})

/* ----------------------------------------------------------- validation */

await run('input validation rejects what cannot be analysed', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    const cases = [
      [{ message: 'hi' }, 'too-short'],
      [{ message: '   ' }, 'too-short'],
      [{ message: 'x'.repeat(6000) }, 'too-long'],
      [{ message: 42 }, 'bad-request'],
      [{ nope: true }, 'bad-request'],
      [['array'], 'bad-request'],
      ['{not json', 'bad-json'],
    ]
    for (const [body, expected] of cases) {
      const res = await post(body)
      assert.equal(res.status, 400, `${JSON.stringify(body)} should be a 400`)
      assert.equal((await res.json()).error, expected)
    }
    assert.equal(fake.calls.length, 0, 'nothing invalid may reach the API')
  }, { CLICKWISE_AI_RATE_BURST: '50', CLICKWISE_AI_RATE_MAX: '50' })
})

await run('an oversized body is refused without being buffered', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    const res = await post({ message: 'x'.repeat(200_000) })
    assert.ok(res.status === 413 || res.status === 400)
    assert.equal(fake.calls.length, 0)
  })
})

/* --------------------------------------------------------------- limits */

await run('rate limiting stops a runaway client before it spends money', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    const codes = []
    for (let i = 0; i < 8; i += 1) {
      codes.push((await post({ message: `unique scam message number ${i} asking for an OTP` })).status)
    }
    assert.ok(codes.includes(429), 'expected a 429')
    assert.ok(fake.calls.length < 8, 'the limiter must cut off upstream calls')
  }, { CLICKWISE_AI_RATE_BURST: '3' })
})

await run('a rate-limited response says when to retry', async () => {
  await withProxy(ok, async ({ post }) => {
    let res
    for (let i = 0; i < 8; i += 1) res = await post({ message: `another distinct message ${i} about an OTP` })
    assert.equal(res.status, 429)
    assert.ok(res.headers.get('retry-after'))
  }, { CLICKWISE_AI_RATE_BURST: '2' })
})

/* -------------------------------------------------------------- failures */

await run('upstream failures map to named errors, never to a fake verdict', async () => {
  const cases = [
    [500, 'upstream'],
    [503, 'upstream'],
    [429, 'rate-limited-upstream'],
    [401, 'auth'],
    [400, 'rejected'],
  ]
  for (const [status, expected] of cases) {
    await withProxy(
      () => ({ status, body: { type: 'error', error: { type: 'x', message: 'secret account detail' } } }),
      async ({ post }) => {
        const res = await post({ message: SCAM })
        const data = await res.json()
        assert.equal(data.error, expected, `upstream ${status}`)
        assert.equal(data.score, undefined, 'a failure must not carry a score')
        assert.ok(!JSON.stringify(data).includes('secret account detail'), 'upstream text must not leak')
      },
      { CLICKWISE_AI_RETRIES: '0' },
    )
  }
})

await run('an exhausted credit balance gets its own actionable error', async () => {
  // It arrives as a 400 like any malformed request, but it is the one upstream
  // failure the operator can fix, so it must not be lost in a generic message.
  await withProxy(
    () => ({
      status: 400,
      body: {
        type: 'error',
        error: { type: 'invalid_request_error', message: 'Your credit balance is too low to access the Anthropic API.' },
      },
    }),
    async ({ post }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.error, 'billing')
      assert.ok(!JSON.stringify(data).includes('Anthropic API'), 'upstream text must not leak')
    },
    { CLICKWISE_AI_RETRIES: '0' },
  )
})

await run('a refusal is reported as a refusal', async () => {
  await withProxy(
    () => ({ status: 200, body: messageEnvelope({}, { stop_reason: 'refusal', content: [] }) }),
    async ({ post }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.error, 'refused')
      assert.equal(data.score, undefined)
    },
  )
})

await run('a truncated answer is reported, not half-used', async () => {
  await withProxy(
    () => ({ status: 200, body: messageEnvelope(GOOD_VERDICT, { stop_reason: 'max_tokens' }) }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'truncated')
    },
  )
})

await run('unreadable model output is reported, not guessed at', async () => {
  await withProxy(
    () => ({ status: 200, body: { ...messageEnvelope({}), content: [{ type: 'text', text: 'not json at all' }] } }),
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'bad-upstream-json')
    },
  )
})

await run('a slow API becomes a timeout, not a hang', async () => {
  await withProxy(
    () => ({ status: 200, body: messageEnvelope(GOOD_VERDICT), delayMs: 400 }),
    async ({ post }) => {
      const data = await (await post({ message: SCAM })).json()
      assert.equal(data.error, 'timeout')
      assert.equal(data.score, undefined)
    },
    { CLICKWISE_AI_TIMEOUT_MS: '120', CLICKWISE_AI_RETRIES: '0' },
  )
})

await run('a failed call is not cached as a result', async () => {
  let calls = 0
  await withProxy(
    () => {
      calls += 1
      return calls === 1
        ? { status: 500, body: { error: 'boom' } }
        : { status: 200, body: messageEnvelope(GOOD_VERDICT) }
    },
    async ({ post }) => {
      assert.equal((await (await post({ message: SCAM })).json()).error, 'upstream')
      assert.equal((await (await post({ message: SCAM })).json()).score, 94, 'a retry must reach the API')
    },
    { CLICKWISE_AI_RETRIES: '0' },
  )
})

/* ---------------------------------------------------------------- access */

await run('an unlisted origin is refused', async () => {
  await withProxy(ok, async ({ post, fake }) => {
    const res = await post({ message: SCAM }, { Origin: 'https://evil.example' })
    assert.equal(res.status, 403)
    assert.equal(fake.calls.length, 0)
  })
})

await run('the app’s own origin is allowed', async () => {
  await withProxy(ok, async ({ post }) => {
    const res = await post({ message: SCAM }, { Origin: 'http://localhost:5173' })
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('access-control-allow-origin'), 'http://localhost:5173')
  })
})

await run('health reports configuration without revealing the key', async () => {
  await withProxy(ok, async ({ base }) => {
    const data = await (await fetch(`${base}/health`)).json()
    assert.equal(data.ok, true)
    assert.equal(data.keyConfigured, true)
    assert.equal(data.model, 'claude-opus-5-5')
    assert.ok(!JSON.stringify(data).includes('sk-ant'))
  })
})

await run('unknown routes are 404, not 500', async () => {
  await withProxy(ok, async ({ base }) => {
    assert.equal((await fetch(`${base}/admin`)).status, 404)
  })
})

/* ------------------------------------------------------------- reporting */

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`  ${status === 'PASS' ? '✓' : '✗'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
