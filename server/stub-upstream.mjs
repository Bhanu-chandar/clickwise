/**
 * A stand-in for the Anthropic API, for developing the interface without a key.
 *
 *   npm run ai-stub        # terminal 1 — fake API on :8788
 *   npm run ai-proxy:stub  # terminal 2 — the real proxy, pointed at it
 *
 * It returns a fixed, obviously-synthetic verdict. It exists so the UI can be
 * built and checked; it does NOT evaluate anything, and the verdict it returns
 * says so in its own text, so a screenshot taken against it can never be
 * mistaken for a real analysis.
 */
import { createServer } from 'node:http'

const PORT = Number(process.env.CLICKWISE_STUB_PORT ?? 8788)

const verdict = (message) => {
  const quoted = (needle) => (message.includes(needle) ? needle : '')
  return {
    score: 92,
    band: 'critical',
    confidence: 'high',
    request: 'It asks you to send back the one-time code your bank texted you.',
    summary:
      'STUB RESPONSE — no AI evaluated this message. The message threatens that your account will close and then asks for the code your bank sent. A bank never asks for that code, because the code is what authorises a payment.',
    techniques: [
      { id: 'otp-theft', detail: 'Asks you to forward the one-time code that authorises a transaction.' },
      { id: 'bank-impersonation', detail: 'Signs off as a bank security team, which anyone can type.' },
      { id: 'urgency-pressure', detail: 'Sets a same-day deadline so you act before checking.' },
    ],
    indicators: [
      {
        title: 'Asks you for your OTP',
        quote: quoted('OTP') || 'OTP',
        detail: 'That code is the final lock on your money. Anyone who has it can take a payment from your account.',
        severity: 'high',
      },
      {
        title: 'Threatens to close your account',
        quote: quoted('blocked') || 'blocked',
        detail: 'A deadline exists to stop you checking with your bank first.',
        severity: 'medium',
      },
    ],
    consequences: [
      'Money can be taken from your account within seconds of you sending the code.',
      'A second transaction can follow before you notice the first.',
    ],
    avoid: ['Do not reply with the code.', 'Do not call any number given in this message.'],
    doNow: [
      'Call the number printed on the back of your bank card.',
      'Report it on the national cybercrime helpline, 1930.',
    ],
    limitations:
      'This is a stub used for interface development. It did not read your message and its verdict means nothing.',
  }
}

createServer(async (req, res) => {
  let raw = ''
  for await (const chunk of req) raw += chunk
  const body = raw ? JSON.parse(raw) : {}
  const text = body?.messages?.[0]?.content ?? ''

  res.writeHead(200, { 'Content-Type': 'application/json' })
  res.end(
    JSON.stringify({
      id: 'msg_stub',
      type: 'message',
      role: 'assistant',
      model: 'stub-not-a-real-model',
      content: [{ type: 'text', text: JSON.stringify(verdict(text)) }],
      stop_reason: 'end_turn',
      usage: { input_tokens: 0, output_tokens: 0 },
    }),
  )
}).listen(PORT, () => console.log(`  stub upstream on http://localhost:${PORT} — returns a fixed verdict, evaluates nothing\n`))
