/**
 * ClickWise detection engine — deterministic, rule-based, explainable.
 *
 * The engine never invents a score. Every point in the risk total traces back to a
 * named indicator with a quoted piece of the message, which is what the UI shows.
 *
 * Matching alone is not enough. A phrase only counts when the message is
 * actually ASKING the reader to do it — "Never share your OTP" contains the
 * same words as "Share your OTP" and means the opposite. Every match is passed
 * through src/engine/linguistics.js, which frames it as a demand, a
 * prohibition, reported speech or a hypothetical, and the frame scales the
 * weight. See §"frames" below.
 */

import { FRAME, FRAME_WEIGHT, classifyMessage, classifySpan } from './linguistics.js'
import {
  RULES,
  URL_PATTERN,
  SHORTENERS,
  RISKY_TLDS,
  SPOOFED_BRANDS,
  TRUSTED_HOSTS,
} from './rules.js'

export const RISK_BANDS = { low: 'low', medium: 'medium', high: 'high' }

const MAX_INPUT = 5000

/* ------------------------------------------------------------------ helpers */

function hostOf(rawUrl) {
  const withScheme = /^https?:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`
  try {
    return new URL(withScheme).hostname.toLowerCase().replace(/^www\./, '')
  } catch {
    return rawUrl.toLowerCase().replace(/^www\./, '').split('/')[0]
  }
}

function registrableSuffix(host) {
  const parts = host.split('.')
  // Handles co.in / gov.in / org.in style suffixes well enough for advisory use.
  if (parts.length > 2 && ['co', 'gov', 'org', 'net', 'ac', 'nic'].includes(parts[parts.length - 2])) {
    return parts.slice(-3).join('.')
  }
  return parts.slice(-2).join('.')
}

function isTrusted(host) {
  const base = registrableSuffix(host)
  return TRUSTED_HOSTS.some((t) => base === t || host === t || host.endsWith(`.${t}`))
}

/* ------------------------------------------------------------- link scanner */

/**
 * Inspects every URL in the message and returns findings plus highlight spans.
 * Each link carries `reasons` — i18n keys explaining exactly what is wrong.
 */
export function analyseLinks(text) {
  const links = []
  const spans = []
  URL_PATTERN.lastIndex = 0

  let match
  while ((match = URL_PATTERN.exec(text)) !== null) {
    const raw = match[0].replace(/[.,;:!?]+$/, '')
    const host = hostOf(raw)
    const base = registrableSuffix(host)
    const tld = host.split('.').pop()
    const labels = host.split('.')
    const reasons = []
    let weight = 0

    if (SHORTENERS.includes(base)) {
      reasons.push('shortener')
      weight += 30
    }
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
      reasons.push('rawIp')
      weight += 38
    }
    if (/^http:\/\//i.test(raw)) {
      reasons.push('insecure')
      weight += 14
    }
    if (RISKY_TLDS.includes(tld)) {
      reasons.push('riskyTld')
      weight += 24
    }
    if (host.includes('xn--')) {
      reasons.push('punycode')
      weight += 34
    }
    if (labels.length >= 4) {
      reasons.push('deepSubdomain')
      weight += 16
    }

    // A trusted brand name appearing anywhere except the real registered domain.
    const impersonated = SPOOFED_BRANDS.find((brand) => {
      const brandInHost = host.replace(/[^a-z0-9]/g, '').includes(brand)
      return brandInHost && !isTrusted(host)
    })
    if (impersonated) {
      reasons.push('lookalike')
      weight += 36
    }

    if (/[a-z]-[a-z]*(?:secure|verify|login|update|kyc|alert|service|help|support|offer)/.test(host)) {
      reasons.push('phishyWords')
      weight += 20
    }

    if (isTrusted(host) && reasons.length === 0) {
      reasons.push('recognised')
    }

    links.push({
      raw,
      host,
      impersonated: impersonated || null,
      reasons,
      weight,
      safe: reasons.length === 1 && reasons[0] === 'recognised',
    })

    spans.push({
      start: match.index,
      end: match.index + raw.length,
      ruleId: weight > 0 ? 'suspiciousLink' : 'knownLink',
      category: 'link',
      weight,
    })
  }

  return { links, spans }
}

/* --------------------------------------------------------- style heuristics */

function styleSignals(text) {
  const found = []
  const letters = text.replace(/[^A-Za-z]/g, '')
  const upper = text.replace(/[^A-Z]/g, '')

  if (letters.length > 24 && upper.length / letters.length > 0.6) {
    found.push({ id: 'shoutingText', category: 'style', weight: 12 })
  }
  if (/[!?]{3,}/.test(text)) {
    found.push({ id: 'excessivePunctuation', category: 'style', weight: 10 })
  }
  // Free mailbox claiming to be an institution.
  if (/@(?:gmail|yahoo|outlook|hotmail|rediffmail|proton(?:mail)?)\.[a-z.]{2,6}/i.test(text) &&
      /\b(?:bank|kyc|official|department|support|verification|government|refund)\b/i.test(text)) {
    found.push({ id: 'freeMailSender', category: 'identity', weight: 26 })
  }
  return found
}

/* ----------------------------------------------------------------- scoring */

/**
 * Saturating curve: the first few indicators move the needle a lot, extra
 * indicators keep adding but can never push a message past 100.
 */
function curve(raw) {
  return Math.round(100 * (1 - Math.exp(-raw / 78)))
}

function bandFor(score) {
  if (score >= 60) return RISK_BANDS.high
  if (score >= 25) return RISK_BANDS.medium
  return RISK_BANDS.low
}

/** Drops spans that overlap a span already accepted (highest weight wins). */
function mergeSpans(spans) {
  const sorted = [...spans].sort((a, b) => b.weight - a.weight || a.start - b.start)
  const kept = []
  for (const span of sorted) {
    const clash = kept.some((k) => span.start < k.end && span.end > k.start)
    if (!clash) kept.push(span)
  }
  return kept.sort((a, b) => a.start - b.start)
}

/** Splits the message into plain / highlighted segments for rendering. */
export function buildSegments(text, spans) {
  const segments = []
  let cursor = 0
  for (const span of spans) {
    if (span.start > cursor) {
      segments.push({ type: 'text', value: text.slice(cursor, span.start) })
    }
    segments.push({
      type: 'mark',
      value: text.slice(span.start, span.end),
      ruleId: span.ruleId,
      category: span.category,
      frame: span.frame,
      weight: span.weight,
    })
    cursor = span.end
  }
  if (cursor < text.length) segments.push({ type: 'text', value: text.slice(cursor) })
  return segments
}

/* -------------------------------------------------------------- main entry */

/**
 * @param {string} input raw message pasted by the user
 * @returns {object} analysis result consumed directly by the dashboard
 */
export function analyseMessage(input) {
  const text = String(input ?? '').slice(0, MAX_INPUT)
  const trimmed = text.trim()

  if (!trimmed) {
    return { empty: true }
  }
  if (trimmed.length < 12) {
    return { tooShort: true, length: trimmed.length }
  }

  const hits = new Map() // ruleId -> { rule, matches: [string] }
  const spans = []

  for (const rule of RULES) {
    for (const pattern of rule.patterns) {
      pattern.lastIndex = 0
      let m
      while ((m = pattern.exec(text)) !== null) {
        if (m[0].length === 0) {
          pattern.lastIndex += 1
          continue
        }
        const { frame, cue } = classifySpan(text, m.index)
        const entry = hits.get(rule.id) ?? { rule, matches: [], frames: [] }
        const phrase = m[0].trim()
        if (!entry.matches.some((x) => x.text.toLowerCase() === phrase.toLowerCase())) {
          entry.matches.push({ text: phrase, frame, cue })
        }
        entry.frames.push(frame)
        hits.set(rule.id, entry)
        spans.push({
          start: m.index,
          end: m.index + m[0].length,
          ruleId: rule.id,
          category: rule.category,
          frame,
          // A suppressed match must not win the overlap contest against a real
          // one, so its span weight drops with its frame.
          weight: rule.weight * FRAME_WEIGHT[frame],
        })
      }
    }
  }

  const { links, spans: linkSpans } = analyseLinks(text)
  spans.push(...linkSpans)

  const style = styleSignals(text)

  /* ---- indicators -------------------------------------------------------- */

  /* ---- frames -----------------------------------------------------------
   * An indicator is scored by its STRONGEST frame. One genuine demand is
   * enough to count in full even if the message also quotes the phrase; a
   * rule whose every match is a prohibition contributes nothing and is
   * reported to the UI as suppressed, with the word that suppressed it.
   * -------------------------------------------------------------------- */
  const FRAME_RANK = [FRAME.demand, FRAME.hypothetical, FRAME.report, FRAME.prohibition]

  const indicators = [...hits.values()].map(({ rule, matches, frames }) => {
    const strongest = FRAME_RANK.find((f) => frames.includes(f)) ?? FRAME.demand
    const multiplier = FRAME_WEIGHT[strongest]
    const repeats = matches.filter((m) => m.frame === strongest).length
    return {
      id: rule.id,
      category: rule.category,
      weight: rule.weight,
      // Only a demand can force a High verdict on its own.
      critical: Boolean(rule.critical) && strongest === FRAME.demand,
      frame: strongest,
      suppressed: multiplier === 0,
      suppressedBy: matches.find((m) => m.frame === FRAME.prohibition)?.cue ?? null,
      // Repeated patterns reinforce a signal, but with sharply diminishing value.
      points: rule.weight * (1 + Math.min(repeats - 1, 3) * 0.18) * multiplier,
      evidence: matches.slice(0, 4).map((m) => m.text),
      evidenceFrames: matches.slice(0, 4).map((m) => m.frame),
    }
  })

  for (const s of style) {
    indicators.push({
      ...s, critical: false, points: s.weight, evidence: [], evidenceFrames: [],
      frame: FRAME.demand, suppressed: false, suppressedBy: null,
    })
  }

  const suspiciousLinks = links.filter((l) => !l.safe && l.weight > 0)
  if (suspiciousLinks.length) {
    const linkPoints = suspiciousLinks.reduce((sum, l, i) => sum + l.weight * (i === 0 ? 1 : 0.4), 0)
    indicators.push({
      id: 'suspiciousLink',
      category: 'link',
      weight: Math.round(linkPoints),
      critical: suspiciousLinks.some((l) => l.reasons.includes('lookalike') || l.reasons.includes('rawIp')),
      frame: FRAME.demand,
      suppressed: false,
      suppressedBy: null,
      points: linkPoints,
      evidence: suspiciousLinks.map((l) => l.raw).slice(0, 4),
      evidenceFrames: [],
      links: suspiciousLinks,
    })
  }

  indicators.sort((a, b) => b.points - a.points)

  /* ---- score ------------------------------------------------------------- */

  const counted = indicators.filter((i) => !i.suppressed)
  const suppressed = indicators.filter((i) => i.suppressed)
  const framing = classifyMessage(
    text,
    [...hits.values()].flatMap((h) => h.frames),
  )

  const rawTotal = counted.reduce((sum, i) => sum + i.points, 0)
  let score = curve(rawTotal)
  const criticalHits = counted.filter((i) => i.critical)

  // Asking for an OTP, a PIN, remote access or a UPI approval is categorically
  // dangerous — those messages must never be presented as anything but High.
  if (criticalHits.length) score = Math.max(score, 72)

  // Combination rule: pressure + a money or credential ask is the classic scam shape.
  const cats = new Set(counted.map((i) => i.category))
  const comboTriggered =
    cats.has('pressure') && (cats.has('money') || cats.has('credentials') || cats.has('link'))
  if (comboTriggered) score = Math.min(100, score + 8)

  // A message with no link, no payment ask, no credential ask and no access request
  // cannot take anything from you by itself — it is a lure for a later step. Those
  // are capped at Medium so that High always means "acting on this loses you money".
  const actionable = ['credentials', 'money', 'link', 'access'].some((c) => cats.has(c))
  const capped = !actionable && !criticalHits.length && score > 55
  if (capped) score = 55

  const band = bandFor(score)

  return {
    empty: false,
    text,
    score,
    band,
    rawTotal: Math.round(rawTotal),
    indicators,
    suppressed,
    framing,
    links,
    categories: [...cats],
    criticalIds: criticalHits.map((i) => i.id),
    comboTriggered,
    capped,
    segments: buildSegments(text, mergeSpans(spans)),
    stats: {
      characters: text.length,
      words: trimmed.split(/\s+/).length,
      links: links.length,
      indicators: counted.length,
      suppressed: suppressed.length,
    },
    engine: 'rules',
    analysedAt: new Date().toISOString(),
  }
}

/* ------------------------------------------------- safe-action derivation */

/**
 * Picks the advice that actually applies to this message, in priority order.
 * Returns i18n keys; the UI resolves them in the active language.
 */
export function deriveActions(result) {
  if (!result || result.empty) return { avoid: [], doNow: [] }
  const ids = new Set(result.indicators.filter((i) => !i.suppressed).map((i) => i.id))
  const cats = new Set(result.categories)
  const avoid = []
  const doNow = []

  if (ids.has('otpRequest')) avoid.push('neverOtp')
  if (ids.has('credentials') || ids.has('kycUpdate')) avoid.push('neverCredentials')
  if (ids.has('upiCollect')) avoid.push('neverApprove')
  if (ids.has('paymentPressure') || ids.has('investment') || ids.has('jobOffer')) avoid.push('neverPay')
  if (cats.has('link')) avoid.push('neverClick')
  if (ids.has('remoteAccess') || ids.has('apkInstall')) avoid.push('neverInstall')
  if (ids.has('fakeSupportNumber')) avoid.push('neverCallBack')
  if (cats.has('pressure')) avoid.push('neverRush')
  if (avoid.length === 0) avoid.push('stayAlert')

  if (cats.has('identity') || cats.has('credentials')) doNow.push('verifyOfficial')
  if (cats.has('link')) doNow.push('typeUrl')
  if (result.band !== 'low') doNow.push('reportCyber')
  if (ids.has('otpRequest') || ids.has('upiCollect') || ids.has('credentials')) doNow.push('callBank')
  doNow.push('askSomeone')
  if (result.band === 'high') doNow.push('blockReport')
  if (result.band === 'low') doNow.push('stillVerify')

  return { avoid: [...new Set(avoid)].slice(0, 6), doNow: [...new Set(doNow)].slice(0, 6) }
}
