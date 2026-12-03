/**
 * Provider selection.
 *
 * Every provider exposes the same four things — `id`, `makeClient`,
 * `evaluate`, `describeError` — so the service never branches on which one is
 * in use. The prompt, the schema, the validation and the entire UI are shared;
 * only the transport differs.
 */
import * as anthropic from './anthropic.mjs'
import * as gemini from './gemini.mjs'

export const PROVIDERS = { anthropic, gemini }

/**
 * Pick a provider: an explicit choice if given, otherwise whichever key is
 * present. Gemini is tried first because its free tier means it is the one most
 * likely to be deliberately configured.
 */
export function selectProvider(env = process.env) {
  const named = env.CLICKWISE_AI_PROVIDER?.trim().toLowerCase()
  if (named) {
    const provider = PROVIDERS[named]
    if (!provider) {
      throw new Error(`Unknown CLICKWISE_AI_PROVIDER "${named}". Use one of: ${Object.keys(PROVIDERS).join(', ')}`)
    }
    return provider
  }
  if (env.GEMINI_API_KEY) return gemini
  if (env.ANTHROPIC_API_KEY) return anthropic
  return null
}
