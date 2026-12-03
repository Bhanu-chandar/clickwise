/**
 * Feature extraction.
 *
 * This is the part that makes the classifier more than a word counter. Nothing
 * here asks "does the message contain X". Every feature asks a structural
 * question:
 *
 *   - Is the reader being TOLD TO DO something, or told about something?
 *   - Is the thing wanted something that can be stolen?
 *   - Does the sender gain if the reader complies?
 *   - Is the request negated, quoted, or hypothetical?
 *
 * "Never share your OTP" and "Share your OTP" contain identical words. They
 * produce almost opposite feature vectors, because the frame differs — and the
 * frame is what the features are built on.
 */
import { conceptsIn } from './concepts.js'
import { classifySpan, FRAME } from '../linguistics.js'

/* ---------------------------------------------------------------- parsing */

/** Verbs that, in the imperative, hand something over to the sender. */
const TRANSFER_VERBS =
  /\b(send|share|give|forward|provide|submit|enter|type|tell|reveal|confirm|verify|pay|transfer|deposit|remit|route|wire|settle|release|scan|approve|accept|authorise|authorize|install|download|click|tap|open|visit|call|contact|reply|register|claim|update|complete|fill|use|quote|activate|renew|redeem|purchase|buy|load|recharge|invest|contribute|start|begin|launch|connect|grant|allow|permit|proceed|book|arrange|settle|clear|follow|join|subscribe|verify|validate)\b/i

/** The sender naming themselves as the recipient. The clearest benefit signal there is. */
const SENDER_BENEFIT =
  /\b(?:to|with|for)\s+(?:me|us|my|our|this)\b|\b(?:send|give|pay|transfer|share|forward)\s+(?:it\s+)?(?:to\s+)?(?:me|us)\b|\bmy\s+(?:account|number|upi|wallet|id)\b/i

/** Imperative-ish: starts with a bare verb, or a polite lead-in then a verb. */
const IMPERATIVE_LEAD = /^\s*(?:please\s+|kindly\s+|just\s+|now\s+|pls\s+|plz\s+)*([a-z']+)/i

/**
 * Hinglish imperatives. A scam written as "UPI PIN enter karo" is the same
 * attack as "enter your UPI PIN", and a parser that only knows English verb-
 * first word order scores it as a statement. `karo`/`kijiye`/`bhejo` and their
 * variants are the imperative marker, and they come AFTER the verb.
 */
const HINGLISH_IMPERATIVE =
  // Only markers that are unambiguously Hinglish. Bare "do" and "lo" were in
  // this list, and made the English sentence "Do not share your CVV" parse as
  // an imperative — turning the project's own safety advice into a Critical
  // verdict. An ambiguous token here is not a small error.
  /\b(?:karo|kardo|kar\s+do|kariye|kijiye|kijie|karein|karna|karlo|kar\s+lo|bhejo|bhej\s+do|bhejiye|bhej\s+dena|dijiye|daalo|dalo|daal\s+do|le\s+lo|batao|bataiye|likho|dekho|kholo|bhejna)\b/i

/** Hinglish verbs that move something to the sender. */
const HINGLISH_TRANSFER =
  /\b(?:bhej|bhejo|bheje|send|transfer|paisa|paise|rupay|enter|daal|dal|share|batao|bata|de|do|dena|karo)\b/i

const SECOND_PERSON = /\b(you|your|yours|u|ur|aap|aapka|aapki|tum|tera|tumhara)\b/gi
const FIRST_PERSON = /\b(i|me|my|we|us|our)\b/gi

/** Past-tense / completed-action markers: the grammar of a notification. */
const COMPLETED = /\b(?:has been|have been|was|were|is|are)\s+\w+(?:ed|en)\b|\b(?:credited|debited|received|dispatched|delivered|completed|processed|confirmed|generated|successful)\b/i

const QUESTION = /\?/

/**
 * "Send me 8000 today" names no currency, and is still a demand for money.
 * Indians write amounts bare constantly, so requiring ₹ or "Rs" would miss the
 * single most common shape of the relative-in-trouble scam.
 */
const BARE_AMOUNT =
  /\b(?:send|transfer|pay|give|deposit|remit|need|want|require|lend)\b[^.!?\n]{0,24}?\b(\d[\d,]{2,})\b|\b(\d[\d,]{2,})\b[^.!?\n]{0,16}?\b(?:rupees|rs|only|urgently|today|now)\b/i

/** Split into clauses, keeping each one's offset so frames can be read. */
export function clauses(text) {
  const out = []
  let start = 0
  // A colon introduces the instruction as often as a full stop does:
  // "Courier on hold: settle the charge" is a command whose verb follows it.
  const re = /[.!?;:\n]+|,\s+(?=(?:please|kindly|and|then|so)\b)/gi
  for (const m of text.matchAll(re)) {
    const end = m.index + m[0].length
    const body = text.slice(start, end).trim()
    if (body) out.push({ text: body, start })
    start = end
  }
  const tail = text.slice(start).trim()
  if (tail) out.push({ text: tail, start })
  return out
}

/**
 * Does this clause instruct the reader to do something?
 *
 * Looking only at the first word misses most real instructions: "To restore
 * access, confirm the password" and "Kindly route the payment to the new
 * account" are both commands whose verb is nowhere near the start.
 */
export function isImperative(clause) {
  const lead = clause.match(IMPERATIVE_LEAD)
  if (lead && TRANSFER_VERBS.test(lead[1])) return true

  // A transfer verb immediately after a polite or purposive lead-in.
  if (/\b(?:please|kindly|pls|plz|now|then|so|and|to|just)\s+(?:\w+\s+){0,2}/i.test(clause)) {
    const after = clause.replace(/^[^,]*,\s*/, '')
    if (IMPERATIVE_LEAD.test(after) && TRANSFER_VERBS.test(after.match(IMPERATIVE_LEAD)[1])) return true
  }

  // Instruction in declarative clothing.
  if (/\b(?:you\s+(?:must|should|need to|have to|are required to|are requested to))\b/i.test(clause) &&
      TRANSFER_VERBS.test(clause)) return true

  // A polite marker anywhere plus a transfer verb addressed to the reader.
  if (/\b(?:please|kindly|pls|plz)\b/i.test(clause) && TRANSFER_VERBS.test(clause)) return true

  // Purposive clause: "To <do X>, <verb> ..." — the verb after the comma commands.
  if (/^\s*(?:to|in order to|for)\b/i.test(clause) && /,/.test(clause)) {
    const after = clause.slice(clause.indexOf(',') + 1)
    if (IMPERATIVE_LEAD.test(after) && TRANSFER_VERBS.test(after.match(IMPERATIVE_LEAD)[1])) return true
  }

  // Hinglish: the imperative marker follows the verb rather than leading it.
  // Guarded by a romanised negation check first, because "mat batao" (do not
  // tell) carries exactly the same marker as "batao" (tell me).
  if (/\b(?:mat|nahi|nahin)\b/i.test(clause)) return false
  if (HINGLISH_IMPERATIVE.test(clause) && (HINGLISH_TRANSFER.test(clause) || TRANSFER_VERBS.test(clause))) {
    return true
  }
  return false
}

/* -------------------------------------------------------------- the vector */

/**
 * The ordered feature list. Order is the contract between this file and the
 * trained weights — never reorder, only append.
 */
export const FEATURE_NAMES = [
  'asksCredential',
  'asksMoney',
  'asksAccess',
  'asksIdentityDoc',
  'asksPersonalData',
  'asksLinkClick',
  'asksContactSwitch',
  'senderBenefits',
  'imperativeDensity',
  'urgency',
  'threat',
  'reward',
  'secrecy',
  'authorityClaim',
  'brandClaim',
  'genericGreeting',
  'relationshipClaim',
  'numberChange',
  'kycPretext',
  'jobPretext',
  'parcelPretext',
  'investPretext',
  'advisoryTone',
  'notificationTone',
  'isQuestion',
  'prohibitionRatio',
  'reportRatio',
  'linkRisk',
  'unknownLink',
  'moneyAmount',
  'secondPersonRatio',
  'shortMessage',
  // Interactions. A linear model cannot discover these on its own, and they
  // carry most of the real signal: asking is ordinary, asking for THAT is not.
  'demandsSensitive',
  'demandsMoneyWithPretext',
  'pressureAttachedToAsk',
  'benignTargetOnly',
  'rewardWithFee',
  'unsolicitedAuthority',
  'familiarAskWithRedFlag',
  'largeAmount',
  'familiarAskNoRedFlag',
  'plainRequest',
  'asksGiftCard',
  'educationalTone',
  'announcementTone',
  'instantRail',
  'callbackFromAlert',
  'credentialPretext',
]

const ratio = (n, d) => (d > 0 ? n / d : 0)
const cap = (v) => Math.max(0, Math.min(1, v))

/**
 * Does `concept` appear inside a clause that is instructing the reader, and in
 * a frame that means it (not negated, not quoted)?
 */
function demandedConcepts(text, concepts, clauseList) {
  const demanded = new Set()
  const frames = { demand: 0, prohibition: 0, report: 0, hypothetical: 0, total: 0 }

  for (const [concept, hits] of concepts) {
    for (const hit of hits) {
      const frame = classifySpan(text, hit.start).frame
      frames[frame] = (frames[frame] ?? 0) + 1
      frames.total += 1
      if (frame !== FRAME.demand) continue
      const owning = clauseList.find((c) => hit.start >= c.start && hit.start < c.start + c.text.length)
      if (owning && (isImperative(owning.text) || QUESTION.test(owning.text))) demanded.add(concept)
    }
  }
  return { demanded, frames }
}

/**
 * @param {string} text
 * @param {{ links?: Array<{ risk?: number, known?: boolean }> }} [extra]
 * @returns {{ vector: number[], named: Record<string, number>, evidence: object }}
 */
export function extractFeatures(text, extra = {}) {
  const concepts = conceptsIn(text)
  const clauseList = clauses(text)
  const { demanded, frames } = demandedConcepts(text, concepts, clauseList)

  const has = (c) => concepts.has(c)
  const asks = (c) => (demanded.has(c) ? 1 : 0)

  const imperatives = clauseList.filter((c) => isImperative(c.text)).length
  const words = text.trim().split(/\s+/).filter(Boolean).length
  const second = (text.match(SECOND_PERSON) ?? []).length
  const first = (text.match(FIRST_PERSON) ?? []).length

  const links = extra.links ?? []
  const worstLink = links.reduce((max, l) => Math.max(max, l.risk ?? 0), 0)

  // A bare amount in a transfer clause counts as a money request even when no
  // currency word appears anywhere.
  const bareAmountAsk = clauseList.some((c) => BARE_AMOUNT.test(c.text) && isImperative(c.text)) ||
    (BARE_AMOUNT.test(text) && SENDER_BENEFIT.test(text))

  const named = {
    asksCredential: asks('credential'),
    asksMoney: asks('money') || asks('giftCard') || bareAmountAsk ? 1 : 0,
    asksAccess: asks('access'),
    asksIdentityDoc: asks('identityDoc'),
    asksPersonalData: asks('personalData'),
    asksLinkClick: asks('link'),
    asksContactSwitch: has('contactSwitch') ? 1 : 0,

    // The question the whole model turns on: does the sender gain?
    senderBenefits: SENDER_BENEFIT.test(text) ? 1 : 0,

    imperativeDensity: cap(ratio(imperatives, Math.max(1, clauseList.length))),
    urgency: cap(ratio((concepts.get('urgency') ?? []).length, 2)),
    threat: cap(ratio((concepts.get('threat') ?? []).length, 2)),
    reward: cap(ratio((concepts.get('reward') ?? []).length, 2)),
    secrecy: has('secrecy') ? 1 : 0,
    authorityClaim: has('authority') ? 1 : 0,
    brandClaim: has('brand') ? 1 : 0,
    genericGreeting: has('greetingGeneric') ? 1 : 0,
    relationshipClaim: has('relationship') ? 1 : 0,
    numberChange: has('numberChange') ? 1 : 0,
    kycPretext: has('kyc') ? 1 : 0,
    jobPretext: has('job') ? 1 : 0,
    parcelPretext: has('parcel') ? 1 : 0,
    investPretext: has('invest') ? 1 : 0,

    // Safety signals.
    advisoryTone: has('advisory') ? 1 : 0,
    notificationTone: COMPLETED.test(text) && imperatives === 0 ? 1 : 0,
    isQuestion: QUESTION.test(text) && imperatives === 0 ? 1 : 0,
    prohibitionRatio: cap(ratio(frames.prohibition, frames.total)),
    reportRatio: cap(ratio(frames.report + frames.hypothetical, frames.total)),

    linkRisk: cap(worstLink / 100),
    unknownLink: links.some((l) => !l.known) ? 1 : 0,
    moneyAmount: /(?:₹|rs\.?|inr)\s*[\d,]+|\b\d{3,}\s*(?:rupees|rs)\b/i.test(text) || bareAmountAsk ? 1 : 0,
    secondPersonRatio: cap(ratio(second, Math.max(1, second + first))),
    shortMessage: words < 8 ? 1 : 0,
  }

  // --- interactions -------------------------------------------------------
  const asksAnything =
    named.asksCredential || named.asksMoney || named.asksAccess ||
    named.asksIdentityDoc || named.asksPersonalData || named.asksLinkClick
  const pretext =
    named.authorityClaim || named.brandClaim || named.numberChange ||
    named.reward || named.threat || named.kycPretext || named.parcelPretext ||
    named.jobPretext || named.investPretext

  // Things no ordinary contact needs from you.
  named.demandsSensitive =
    named.asksCredential || named.asksAccess || named.asksIdentityDoc || named.asksPersonalData ? 1 : 0

  // Money asked for under a story, rather than by someone you were expecting.
  named.demandsMoneyWithPretext = named.asksMoney && pretext ? 1 : 0

  // The classic scam shape: a deadline or a threat wrapped around a request.
  named.pressureAttachedToAsk = (named.urgency > 0 || named.threat > 0) && asksAnything ? 1 : 0

  // An instruction whose object is an everyday thing, with nothing sensitive
  // anywhere in the message. This is what ordinary conversation looks like.
  named.benignTargetOnly =
    has('benignObject') && !named.demandsSensitive && !named.asksMoney && !pretext ? 1 : 0

  named.rewardWithFee = named.reward > 0 && (named.asksMoney || named.moneyAmount) ? 1 : 0

  // A family member asking for money is ordinary. A family member asking for
  // money FROM A NEW NUMBER, in secret, or in a hurry is the single most common
  // scam in India. The difference is the red flag, not the request.
  named.familiarAskWithRedFlag =
    named.relationshipClaim && named.asksMoney &&
    (named.numberChange || named.secrecy || named.urgency > 0 || named.threat > 0) ? 1 : 0

  // Scale matters: a bus pass is not a wire transfer.
  const amounts = [...text.matchAll(/\b(\d[\d,]{2,})\b/g)].map((m) => Number(m[1].replace(/,/g, '')))
  // 2,000 was too low: a shared trip or a month of groceries costs that, and
  // treating it as a "large" unexpected request flagged ordinary life.
  named.largeAmount = amounts.some((n) => n >= 5000 && n < 10_000_000) ? 1 : 0

  // The counterpart of familiarAskWithRedFlag, and just as necessary: most
  // family money requests are real. Without an explicit feature for their
  // absence of red flags, the model can only learn that relatives asking for
  // money is suspicious — which would make the tool unusable for ordinary life.
  named.familiarAskNoRedFlag =
    named.relationshipClaim && named.asksMoney && !named.familiarAskWithRedFlag &&
    !named.largeAmount && !named.unknownLink && !named.demandsSensitive ? 1 : 0

  // One action on an instant rail completes the theft: there is no bank to
  // call before it settles. This is what separates Critical from High.
  named.instantRail = has('instantRail') && (named.imperativeDensity > 0 || named.asksMoney) ? 1 : 0

  // A transaction alert that also tells you which number to ring is the
  // fake-alert scam: the alarm and the "helpline" come from the same sender.
  // A real bank alert points you at the number on your own card.
  // Must NOT depend on notificationTone: that requires no imperative, and the
  // defining feature of this scam is an alert that also instructs you to call.
  named.callbackFromAlert =
    COMPLETED.test(text) && (has('contactSwitch') || /\b\d{10}\b/.test(text)) &&
    (named.threat > 0 || named.urgency > 0 || /\bnot (?:you\b|authoriz|authoris|recognis|recogniz)/i.test(text))
      ? 1 : 0

  // A credential named as a "process" rather than asked for outright. The
  // professional register is the disguise, so the usual demand detection —
  // which looks for an imperative with the credential as its object — misses it.
  named.credentialPretext =
    (has('credentialProcess') || (has('credential') && !named.demandsSensitive)) &&
    named.imperativeDensity > 0 &&
    (named.authorityClaim || named.brandClaim || named.genericGreeting || named.threat > 0)
      ? 1 : 0

  // Gift card codes are untraceable cash. Asking for them is never routine.
  named.asksGiftCard = has('giftCard') && (named.imperativeDensity > 0 || named.senderBenefits) ? 1 : 0

  // Teaching about fraud, and announcing a public process, both talk about
  // money and risk without asking for anything. Without these the model drifts
  // upward on any text whose SUBJECT is money.
  named.educationalTone = has('educational') && !named.demandsSensitive && !named.unknownLink ? 1 : 0
  named.announcementTone =
    has('educational') && has('notification') && !asksAnything && !named.urgency ? 1 : 0

  // An instruction with no pretext, no pressure, no link and nothing sensitive:
  // the shape of ordinary correspondence.
  // An ask with nothing behind it: no pretext, no pressure, no link, nothing
  // sensitive. Questions count as well as commands — "Can you transfer 2000
  // for the trip?" is the same everyday request as "Transfer 2000 for the
  // trip", and requiring an imperative missed every politely-phrased one.
  named.plainRequest =
    (named.imperativeDensity > 0 || QUESTION.test(text)) && !pretext && !named.demandsSensitive &&
    !named.unknownLink && named.urgency === 0 && named.threat === 0 ? 1 : 0

  // A claimed institution that is also making a request — a bank that texts
  // you is normal; a bank that asks you for something is not.
  named.unsolicitedAuthority = (named.authorityClaim || named.brandClaim) && asksAnything ? 1 : 0

  return {
    vector: FEATURE_NAMES.map((n) => named[n] ?? 0),
    named,
    evidence: { concepts, clauses: clauseList, demanded, frames },
  }
}
