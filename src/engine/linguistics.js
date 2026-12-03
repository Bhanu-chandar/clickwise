/**
 * Context analysis for the detection engine.
 *
 * The original engine asked "does this message CONTAIN a risky phrase?".
 * That is the wrong question, and it produced a genuine defect: "Never share
 * your OTP" — ClickWise's own safety advice — scored High risk, because the
 * matcher saw "share your OTP" and ignored the "Never".
 *
 * This module changes the question to:
 *
 *     "Is this message ASKING ME to do the risky thing,
 *      or is it talking ABOUT someone who might?"
 *
 * Every match is classified into a FRAME, and only a demand counts in full.
 * The frames are reported to the UI, so a suppressed match is shown and
 * explained rather than silently dropped — the user learns why "never share
 * your OTP" is safe and "share your OTP" is not.
 */

/* ---------------------------------------------------------------- frames */

export const FRAME = {
  /** Directed at the reader as something to do: "Share the OTP sent to you." */
  demand: 'demand',
  /** Told NOT to do it: "Never share your OTP." — the message is advice. */
  prohibition: 'prohibition',
  /** Describing what somebody else said: "He asked me to share the OTP." */
  report: 'report',
  /** Framed as a possibility: "If someone asks you to share your OTP…" */
  hypothetical: 'hypothetical',
}

/** How much of a rule's weight each frame contributes. */
export const FRAME_WEIGHT = {
  [FRAME.demand]: 1,
  // A prohibition is the opposite of the risk: it contributes nothing.
  [FRAME.prohibition]: 0,
  // Reported speech is usually someone describing a scam they received. It is
  // weak evidence that the reader is being targeted right now.
  [FRAME.report]: 0.25,
  [FRAME.hypothetical]: 0.35,
}

/* ------------------------------------------------------------------ cues */

/**
 * Negation that flips an instruction into a prohibition.
 * Includes the unapostrophised spellings people actually type.
 */
const NEGATION = [
  "do\\s*n[o']?t", 'dont', 'never', 'no\\s+one', 'nobody', 'none',
  'cannot', "can[' ]?t", "won[' ]?t", 'will\\s+never', 'would\\s+never',
  "should\\s*n[o']?t", "shouldnt", "must\\s*n[o']?t", "mustnt",
  "did\\s*n[o']?t", "does\\s*n[o']?t", "doesnt", "is\\s*n[o']?t", "are\\s*n[o']?t",
  'avoid', 'refrain\\s+from', 'stop', 'without', 'rather\\s+than',
  // A bare "no" before a noun: "no bank will ever ask…"
  'no',
  // Hindi / Telugu prohibitions that appear in mixed-language messages.
  'मत', 'नहीं', 'कभी\\s*नहीं', 'वद्दు', 'వద్దు', 'ఎప్పుడూ\\s*కాదు',
  // Romanised Hinglish, which is how these are actually typed on a phone:
  // "mat batao", "bank kabhi nahi puchta".
  'mat', 'nahi', 'nahin', 'kabhi\\s*nahi',
]

const NEGATION_RE = new RegExp(`(?:^|[^a-z\\u0900-\\u0C7F])(${NEGATION.join('|')})(?![a-z])`, 'i')

/** Somebody else is the one doing the asking. */
const REPORT_RE =
  /\b(?:said|says|saying|asked|asking|told|telling|claimed|claiming|pretend(?:ed|ing)?|demanded|wanted|insisted|message\s+(?:read|said)|call(?:er|ed)?\s+(?:said|asked)|they\s+(?:want|asked)|he\s+(?:want|asked)|she\s+(?:want|asked)|scammer|fraudster|caller)\b/i

/** Framed as a possibility rather than an instruction. */
const HYPOTHETICAL_RE =
  /\b(?:if|whenever|suppose|in\s+case|should\s+(?:anyone|someone|they)|anyone\s+who|someone\s+who|might|may\s+ask)\b/i

/**
 * Whole-message signals that this is guidance rather than an approach.
 * Used only to break ties — the per-span frames do the real work.
 */
const ADVICE_RE =
  /\b(?:remember|advice|tip|safety|aware(?:ness)?|beware|protect\s+yourself|learn|guide|rule|教|सलाह|सुरक्षा|జాగ్రత్త|సలహా)\b/i

/* ------------------------------------------------------------- utilities */

/** Characters that end a clause — a negation does not reach across them. */
const CLAUSE_BREAK = /[.!?;:,\n—–]|(?: - )/

/** How far back a negation can sit and still govern the match. */
const LOOKBACK_CHARS = 60

/**
 * The text immediately before `start`, cut at the nearest clause boundary.
 * "Don't delay, share the OTP" → the comma stops the lookback, so "share the
 * OTP" is correctly left as a demand.
 */
export function governingClause(text, start) {
  const window = text.slice(Math.max(0, start - LOOKBACK_CHARS), start)
  const parts = window.split(CLAUSE_BREAK)
  return parts[parts.length - 1] ?? ''
}

/** The sentence a character offset falls inside. */
export function sentenceAt(text, index) {
  let from = 0
  let to = text.length
  for (let i = index; i >= 0; i -= 1) {
    if (/[.!?\n]/.test(text[i]) && i !== index) {
      from = i + 1
      break
    }
  }
  for (let i = index; i < text.length; i += 1) {
    if (/[.!?\n]/.test(text[i])) {
      to = i + 1
      break
    }
  }
  return text.slice(from, to)
}

/** Is the offset inside a quotation? Quoted text is somebody else's words. */
function insideQuotes(text, start) {
  const before = text.slice(0, start)
  const straight = (before.match(/"/g) ?? []).length
  const curlyOpen = (before.match(/[“‘]/g) ?? []).length
  const curlyClose = (before.match(/[”’]/g) ?? []).length
  // An odd number of straight quotes, or more openers than closers.
  return straight % 2 === 1 || curlyOpen > curlyClose
}

/** Rightmost match of a non-global regex, scanned left to right. */
function lastMatch(haystack, regex) {
  let found = null
  for (let i = 0; i < haystack.length; i += 1) {
    const slice = haystack.slice(i)
    const m = slice.match(regex)
    if (!m) break
    found = { index: i + m.index, text: m[0], cue: m[1].trim() }
    i += m.index + m[0].length - 1
  }
  return found
}

/* ------------------------------------------------------------ classifier */

/**
 * Decides how one matched span is framed.
 *
 * @param {string} text  the whole message
 * @param {number} start offset where the match begins
 * @returns {{ frame: string, cue: string|null }}
 */
export function classifySpan(text, start) {
  const clause = governingClause(text, start)
  const negation = clause.match(NEGATION_RE)
  if (negation) {
    return { frame: FRAME.prohibition, cue: negation[1].trim() }
  }

  const sentence = sentenceAt(text, start)
  const anchor = text.slice(start, start + 12)
  const anchorAt = sentence.indexOf(anchor)
  const beforeInSentence = anchorAt > 0 ? sentence.slice(0, anchorAt) : ''

  // A negation earlier in the same sentence still governs the match, but only
  // if no clause boundary separates them. That distinction is what keeps
  //   "no bank will ever ask for your PIN"  →  prohibition
  //   "Don't delay, share the OTP"          →  demand   (the comma ends it)
  const lastNegation = lastMatch(beforeInSentence, NEGATION_RE)
  if (lastNegation) {
    const between = beforeInSentence.slice(lastNegation.index + lastNegation.text.length)
    if (!CLAUSE_BREAK.test(between)) {
      return { frame: FRAME.prohibition, cue: lastNegation.cue }
    }
  }

  if (insideQuotes(text, start)) {
    return { frame: FRAME.report, cue: 'quoted' }
  }

  const report = sentence.match(REPORT_RE)
  if (report) return { frame: FRAME.report, cue: report[0] }

  const hypothetical = sentence.match(HYPOTHETICAL_RE)
  if (hypothetical) return { frame: FRAME.hypothetical, cue: hypothetical[0] }

  return { frame: FRAME.demand, cue: null }
}

/**
 * Whole-message read, used for the honesty check in the engine: a message
 * whose risky phrases are *all* prohibitions is advice, not an attack.
 */
export function classifyMessage(text, spanFrames) {
  const demands = spanFrames.filter((f) => f === FRAME.demand).length
  const prohibitions = spanFrames.filter((f) => f === FRAME.prohibition).length
  const reports = spanFrames.filter((f) => f === FRAME.report).length

  return {
    demands,
    prohibitions,
    reports,
    hasAdviceWording: ADVICE_RE.test(text),
    /** Nothing is being asked of the reader. */
    isAdvisory: demands === 0 && prohibitions > 0,
    /** The reader is describing something that happened to them. */
    isRetelling: demands === 0 && reports > 0,
  }
}
