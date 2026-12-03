/**
 * A stand-in for the Anthropic API.
 *
 * It lets the whole request path be exercised for real — the proxy's
 * validation, the SDK call, the response handling, the client's validation —
 * without an API key and without spending money. What it cannot test is the
 * model's judgement; that needs a real key, and the suite says so rather than
 * pretending otherwise.
 */
import { createServer } from 'node:http'

export const GOOD_VERDICT = {
  score: 94,
  band: 'critical',
  confidence: 'high',
  request: 'It asks you to send the OTP from your bank SMS.',
  summary:
    'The message claims your account will be blocked and asks you to reply with the code your bank just sent. No bank asks for that code.',
  techniques: [
    { id: 'otp-theft', detail: 'Asks you to forward the one-time code that authorises a transaction.' },
    { id: 'bank-impersonation', detail: 'Signs off as the bank security team with no verifiable detail.' },
  ],
  indicators: [
    { title: 'Asks for your OTP', quote: 'reply with the OTP', detail: 'That code authorises a payment.', severity: 'high' },
    { title: 'Threatens account closure', quote: 'will be blocked', detail: 'Pressure to act before thinking.', severity: 'medium' },
  ],
  consequences: ['Money can be moved out of your account within seconds.'],
  avoid: ['Do not reply with the code.'],
  doNow: ['Call the number printed on your bank card.'],
  limitations: 'I cannot verify whether the sending number belongs to your bank.',
}

/**
 * @param {(callNumber: number, rawBody: string) => object} handler
 *   returns { status, body, delayMs }
 */
export async function startFakeAnthropic(handler) {
  const calls = []
  const server = createServer(async (req, res) => {
    let raw = ''
    for await (const chunk of req) raw += chunk
    calls.push({ url: req.url, headers: req.headers, body: raw ? JSON.parse(raw) : null })

    const { status, body, delayMs } = await handler(calls.length, raw)
    if (delayMs) await new Promise((r) => setTimeout(r, delayMs))
    res.writeHead(status, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(body))
  })

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  return {
    url: `http://127.0.0.1:${server.address().port}`,
    calls,
    close: () => new Promise((resolve) => server.close(resolve)),
  }
}

/** The envelope the Messages API returns around a structured output. */
export const messageEnvelope = (verdict, extra = {}) => ({
  id: 'msg_test',
  type: 'message',
  role: 'assistant',
  model: 'claude-opus-5-5',
  content: [{ type: 'text', text: JSON.stringify(verdict) }],
  stop_reason: 'end_turn',
  usage: { input_tokens: 1200, output_tokens: 400, cache_read_input_tokens: 1100 },
  ...extra,
})
