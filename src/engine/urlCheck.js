/**
 * Link checker.
 *
 * The message analyser looks at links as one signal among many. This looks at
 * a single URL on its own, and its real job is not the verdict — it is the
 * **anatomy**. Most people who fall for a phishing link do so because they
 * read the wrong part of it:
 *
 *     https://sbi.secure-login.verify-kyc.xyz/account/update
 *            └── looks right ──┘              └── actually who you are talking to
 *
 * So the checker splits a URL into its parts, names the one that decides where
 * you are really going, and explains each finding against it. A verdict the
 * user cannot check teaches nothing.
 *
 * Nothing here opens, fetches or resolves anything. The link is never made
 * clickable and never contacted — the analysis is entirely structural, and the
 * result says so, because a URL that looks fine can still host a fake page.
 */
import { RISKY_TLDS, SHORTENERS, SPOOFED_BRANDS, TRUSTED_HOSTS } from './rules.js'

/** Multi-part public suffixes that need two labels to reach the registrable name. */
const TWO_PART_SUFFIXES = [
  'co.in', 'net.in', 'org.in', 'gov.in', 'ac.in', 'edu.in', 'res.in', 'nic.in',
  'co.uk', 'org.uk', 'ac.uk', 'gov.uk', 'com.au', 'co.nz', 'com.br', 'co.za',
  'com.sg', 'co.jp', 'com.my', 'co.id', 'com.pk', 'com.bd', 'com.np',
]

/** Characters that look like ASCII letters but are not. */
const HOMOGLYPHS = {
  а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x', і: 'i', ѕ: 's', ԁ: 'd',
  ɑ: 'a', ο: 'o', ρ: 'p', ι: 'i', ν: 'v', κ: 'k', '０': '0', '１': '1',
}

const HOMOGLYPH_RE = new RegExp(`[${Object.keys(HOMOGLYPHS).join('')}]`, 'u')

/** Words a phishing host uses to borrow authority it does not have. */
const PHISHY_WORDS = [
  'secure', 'verify', 'verification', 'login', 'signin', 'account', 'update',
  'confirm', 'kyc', 'alert', 'service', 'support', 'help', 'recovery', 'unlock',
  'billing', 'payment', 'refund', 'offer', 'reward', 'claim', 'official', 'auth',
]

/** File extensions that download something executable rather than show a page. */
const RISKY_FILES = /\.(apk|exe|msi|dmg|scr|bat|cmd|jar|vbs|ps1|zip|rar|7z)(?:$|[?#])/i

/* ------------------------------------------------------------------ parse */

/**
 * Split a URL into the parts a person needs to read it.
 * Deliberately tolerant: people paste links with no scheme, stray spaces, and
 * trailing punctuation from the message they copied it out of.
 */
export function parseUrl(input) {
  const cleaned = String(input ?? '').trim().replace(/[\s​-‍﻿]+/g, '')
  if (!cleaned) return { ok: false, reason: 'empty' }

  const hadScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(cleaned)
  const withScheme = hadScheme ? cleaned : `http://${cleaned}`

  let url
  try {
    url = new URL(withScheme)
  } catch {
    return { ok: false, reason: 'unparseable' }
  }

  const scheme = hadScheme ? url.protocol.replace(':', '').toLowerCase() : null
  const host = url.hostname.toLowerCase()
  if (!host || !/[a-z0-9]/i.test(host)) return { ok: false, reason: 'unparseable' }
  // A bare word is not a host. Require a dot, or an address, or localhost.
  const looksLikeHost =
    host.includes('.') || host === 'localhost' || /^\[?[0-9a-f:]+\]?$/i.test(host)
  if (!looksLikeHost) return { ok: false, reason: 'unparseable' }

  const isIp = /^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)
  const labels = host.split('.')
  const suffix = TWO_PART_SUFFIXES.find((s) => host.endsWith(`.${s}`))
  const registrable = isIp
    ? host
    : suffix
      ? labels.slice(-(suffix.split('.').length + 1)).join('.')
      : labels.slice(-2).join('.')
  const subdomain = isIp ? '' : host.slice(0, Math.max(0, host.length - registrable.length - 1))

  return {
    ok: true,
    raw: cleaned,
    scheme,
    hadScheme,
    userinfo: url.username ? `${url.username}${url.password ? ':…' : ''}` : '',
    host,
    subdomain,
    registrable,
    tld: isIp ? '' : labels[labels.length - 1],
    port: url.port,
    path: url.pathname === '/' && !cleaned.includes('/', withScheme.indexOf(host)) ? '' : url.pathname,
    query: url.search,
    hash: url.hash,
    isIp,
  }
}

/* --------------------------------------------------------------- findings */

const strip = (host) => host.replace(/[^a-z0-9]/g, '')
const isTrusted = (host) =>
  TRUSTED_HOSTS.some((t) => host === t || host.endsWith(`.${t}`))

/**
 * Inspect a parsed URL. Each finding carries an i18n key, a severity, and the
 * piece of the URL it refers to, so the interface can point at the evidence
 * instead of describing it.
 *
 * @returns {{ id: string, severity: 'high'|'medium'|'low'|'good', part: string, detail?: string }[]}
 */
export function findingsFor(u) {
  const out = []
  const push = (id, severity, part, detail) => out.push({ id, severity, part, detail })

  // The registrable domain is the whole question, so it is checked first.
  if (u.isIp) push('rawIp', 'high', u.host)

  const brand = SPOOFED_BRANDS.find((b) => strip(u.host).includes(b))
  const trusted = isTrusted(u.host)

  if (brand && !trusted) {
    // A brand in the subdomain is the classic trick: everything before the
    // registrable domain is chosen freely by whoever owns that domain.
    const inSubdomain = strip(u.subdomain).includes(brand)
    // Point at the part the finding is actually about: the subdomain when the
    // brand was planted there, the registered domain when it is baked into it.
    push(
      inSubdomain ? 'brandInSubdomain' : 'lookalike',
      'high',
      inSubdomain ? `${u.subdomain}.` : u.registrable,
      brand,
    )
  }

  if (HOMOGLYPH_RE.test(u.host)) push('homoglyph', 'high', u.host)
  if (u.host.includes('xn--')) push('punycode', 'high', u.host)
  if (u.userinfo) push('userinfo', 'high', u.userinfo)
  if (SHORTENERS.includes(u.registrable)) push('shortener', 'medium', u.registrable)
  if (RISKY_TLDS.includes(u.tld)) push('riskyTld', 'medium', `.${u.tld}`)
  if (u.hadScheme && u.scheme === 'http') push('insecure', 'medium', 'http')
  if (!u.hadScheme) push('noScheme', 'low', u.raw)

  const depth = u.subdomain ? u.subdomain.split('.').length : 0
  if (depth >= 3) push('deepSubdomain', 'medium', u.subdomain)

  const phishy = PHISHY_WORDS.filter((w) => u.host.includes(w))
  if (phishy.length && !trusted) push('phishyWords', 'medium', phishy.join(', '))

  if (RISKY_FILES.test(u.path + u.query)) {
    push('downloadsFile', 'high', (u.path + u.query).match(RISKY_FILES)[0])
  }
  if (/[?&](?:token|auth|session|pwd|password|otp|pin)=/i.test(u.query)) {
    push('credentialsInUrl', 'high', u.query)
  }
  if (u.port && !['80', '443'].includes(u.port)) push('unusualPort', 'medium', u.port)
  if (u.host.length > 40) push('longHost', 'low', u.host)

  if (trusted) push('recognised', 'good', u.registrable)

  return out
}

/* ---------------------------------------------------------------- verdict */

const WEIGHT = { high: 34, medium: 18, low: 6, good: 0 }

/**
 * @returns {{ ok: false, reason: string } | { ok: true, url, findings, score, band }}
 */
export function checkUrl(input) {
  const url = parseUrl(input)
  if (!url.ok) return url

  const findings = findingsFor(url)
  const trusted = findings.some((f) => f.id === 'recognised')
  const raw = findings.reduce((sum, f) => sum + WEIGHT[f.severity], 0)

  // The same saturating curve the message engine uses: the first two or three
  // findings move the score sharply, the tenth cannot push it past 100.
  let score = Math.round(100 * (1 - Math.exp(-raw / 52)))

  // A recognised institution with nothing else against it is as clear as this
  // check gets — which is still not a promise, only an absence of findings.
  if (trusted && findings.length === 1) score = 0

  // One high-severity finding is enough. A brand in someone else's domain, a
  // raw IP, or a credential in the query string is not a matter of degree.
  if (findings.some((f) => f.severity === 'high')) score = Math.max(score, 72)

  // A shortener on its own sits just under the threshold on the curve, and
  // "nothing found" is the wrong thing to say about an address that has
  // deliberately hidden the one part the reader could have checked. Caution
  // is the honest floor: look before you open it.
  if (findings.some((f) => f.id === 'shortener')) score = Math.max(score, 32)

  const band = score >= 72 ? 'dangerous' : score >= 30 ? 'caution' : 'nothingFound'
  return { ok: true, url, findings, score, band }
}
