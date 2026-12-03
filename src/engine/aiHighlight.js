/**
 * Locating the AI's quotes inside the original message.
 *
 * The model is asked to quote the message character for character, and mostly
 * does. "Mostly" is not good enough to build highlighting on: a model may
 * normalise a curly quote, collapse a line break, or change case at the start
 * of a fragment. An exact `indexOf` would silently drop those findings from the
 * highlighted view, and the user would see an explanation pointing at text that
 * is not marked.
 *
 * So the search widens in three stages, stopping at the first that lands:
 *   1. exact
 *   2. case- and punctuation-insensitive, whitespace-collapsed
 *   3. the longest run of words from the quote that still matches uniquely
 *
 * A quote that matches nothing is reported as unlocated rather than guessed at.
 * A wrong highlight is worse than a missing one: it would teach the user that
 * the wrong words were the dangerous ones.
 */

/** Characters a model is most likely to "tidy" when echoing text back. */
const EQUIVALENT = {
  '‘': "'", '’': "'", '‚': "'", '′': "'",
  '“': '"', '”': '"', '„': '"', '″': '"',
  '–': '-', '—': '-', '−': '-', '‐': '-',
  ' ': ' ', '​': '', '﻿': '',
}

/**
 * Produce a comparable form of `text`, plus a map from each position in that
 * form back to its position in the original string.
 */
function fold(text) {
  let out = ''
  const map = []
  let pendingSpace = false

  for (let i = 0; i < text.length; i += 1) {
    const ch = EQUIVALENT[text[i]] ?? text[i]
    if (ch === '') continue
    if (/\s/.test(ch)) {
      pendingSpace = out.length > 0
      continue
    }
    if (pendingSpace) {
      out += ' '
      map.push(i)
      pendingSpace = false
    }
    out += ch.toLowerCase()
    map.push(i)
  }
  return { folded: out, map }
}

/** Where does folded index `i` end, in original coordinates? */
const endOf = (map, foldedEnd, original) => (foldedEnd < map.length ? map[foldedEnd] : original.length)

function findFolded(haystack, needle, original) {
  const h = fold(haystack)
  const n = fold(needle)
  if (!n.folded) return null
  const at = h.folded.indexOf(n.folded)
  if (at === -1) return null
  return { start: h.map[at], end: endOf(h.map, at + n.folded.length, original) }
}

/**
 * Last resort: drop words from the end of the quote until what remains is
 * found. Requires at least three words and twelve characters, so a quote that
 * shares only "your account" with the message is not treated as a hit.
 */
function findPartial(text, quote) {
  const words = quote.trim().split(/\s+/)
  for (let take = words.length - 1; take >= 3; take -= 1) {
    const candidate = words.slice(0, take).join(' ')
    if (candidate.length < 12) break
    const hit = findFolded(text, candidate, text)
    if (hit) return { ...hit, partial: true }
  }
  return null
}

/**
 * @returns {{ start: number, end: number, partial?: boolean } | null}
 */
export function locateQuote(text, quote) {
  if (typeof text !== 'string' || typeof quote !== 'string') return null
  const trimmed = quote.trim()
  if (trimmed.length < 3) return null

  const exact = text.indexOf(trimmed)
  if (exact !== -1) return { start: exact, end: exact + trimmed.length }

  return findFolded(text, trimmed, text) ?? findPartial(text, trimmed)
}

const SEVERITY_RANK = { high: 3, medium: 2, low: 1 }

/**
 * Turn the AI's indicators into non-overlapping spans over `text`.
 *
 * Where two findings overlap, the more severe one owns the overlap — the user
 * should see the worst reading of a phrase, not an arbitrary one.
 *
 * @returns {{ spans: Array, located: number, unlocated: Array<number> }}
 */
export function resolveSpans(text, indicators) {
  const found = []
  const unlocated = []

  indicators.forEach((indicator, index) => {
    if (!indicator?.quote) return
    const hit = locateQuote(text, indicator.quote)
    if (!hit) {
      unlocated.push(index)
      return
    }
    found.push({ ...hit, index, severity: indicator.severity ?? 'medium' })
  })

  found.sort(
    (a, b) =>
      (SEVERITY_RANK[b.severity] ?? 0) - (SEVERITY_RANK[a.severity] ?? 0) ||
      b.end - b.start - (a.end - a.start) ||
      a.start - b.start,
  )

  const claimed = []
  for (const span of found) {
    if (claimed.some((c) => span.start < c.end && c.start < span.end)) continue
    claimed.push(span)
  }
  claimed.sort((a, b) => a.start - b.start)

  return { spans: claimed, located: claimed.length, unlocated }
}

/**
 * Split `text` into rendered segments. Every character appears exactly once, in
 * order, so the message is reproduced faithfully whatever the spans say.
 */
export function segmentMessage(text, spans) {
  const segments = []
  let cursor = 0
  for (const span of spans) {
    if (span.start > cursor) segments.push({ text: text.slice(cursor, span.start), marked: false })
    segments.push({
      text: text.slice(span.start, span.end),
      marked: true,
      severity: span.severity,
      index: span.index,
      partial: Boolean(span.partial),
    })
    cursor = span.end
  }
  if (cursor < text.length) segments.push({ text: text.slice(cursor), marked: false })
  return segments
}
