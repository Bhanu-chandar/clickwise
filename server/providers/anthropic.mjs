/**
 * Anthropic provider.
 *
 * The highest-quality option, and the one the prompt was written against.
 * Requires a paid balance — the API has no free tier — so it is not the
 * default; see `gemini.mjs` for the free route.
 */
import Anthropic from '@anthropic-ai/sdk'
import { APIConnectionTimeoutError, APIUserAbortError } from '@anthropic-ai/sdk'
import { VERDICT_SCHEMA } from '../../src/engine/aiContract.js'
import { SYSTEM, userTurn } from '../aiPrompt.mjs'

export const id = 'anthropic'
export const defaultModel = 'claude-opus-5-5'
export const keyEnv = 'ANTHROPIC_API_KEY'

export function makeClient(config) {
  const client = new Anthropic({
    apiKey: config.apiKey,
    baseURL: process.env.CLICKWISE_AI_BASE_URL || undefined,
    timeout: config.timeoutMs,
    maxRetries: config.retries,
  })
  return { client, model: config.model, effort: config.effort }
}

export async function evaluate({ client, model, effort }, { message, language }) {
  const response = await client.beta.messages.create({
    model,
    max_tokens: 4_000,
    // Scam text can trip a safety classifier. Fall back rather than fail the user.
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    system: [{ type: 'text', text: SYSTEM, cache_control: { type: 'ephemeral' } }],
    output_config: { effort, format: { type: 'json_schema', schema: VERDICT_SCHEMA } },
    messages: [{ role: 'user', content: userTurn(message, language) }],
  })

  if (response.stop_reason === 'refusal') {
    return { ok: false, error: 'refused', detail: 'The AI service declined to analyse this message.' }
  }
  if (response.stop_reason === 'max_tokens') {
    return { ok: false, error: 'truncated', detail: 'The analysis was cut short before it finished.' }
  }

  const text = response.content.find((b) => b.type === 'text')?.text ?? ''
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
      model: response.model,
      usage: {
        input: response.usage?.input_tokens ?? 0,
        output: response.usage?.output_tokens ?? 0,
        cacheRead: response.usage?.cache_read_input_tokens ?? 0,
      },
    },
  }
}

export function describeError(error) {
  const status = error?.status ?? 0
  // Typed classes, not message matching — the SDK's wording is not a contract.
  if (error instanceof APIConnectionTimeoutError || error instanceof APIUserAbortError) {
    return { http: 504, error: 'timeout', detail: 'The AI service took too long to answer.' }
  }
  if (status === 400 && /credit balance|billing|purchase credits/i.test(error?.message ?? '')) {
    // The one upstream failure the operator can actually fix, so it gets its
    // own name. The upstream text is matched here and discarded — only the
    // code travels, because that text can carry account detail.
    return { http: 502, error: 'billing', detail: 'The AI account has no credit left.' }
  }
  return null
}
