/**
 * The ClickWise local model.
 *
 * A supervised classifier that runs entirely in the browser: no API, no key,
 * no network, no cost. It produces a verdict in exactly the same shape as the
 * remote AI path, so the interface does not know or care which one answered.
 *
 * What it is: logistic regression over 38 structural features, fitted on a
 * labelled corpus of Indian scam and non-scam messages. The features encode
 * *what the message does* — who is instructed to do what, whether the request
 * is negated or quoted, whether the sender benefits — rather than which words
 * it contains. That is why it scores "Never share your OTP" and "Share your
 * OTP" at opposite ends despite identical vocabulary.
 *
 * What it is NOT: a language model. It cannot follow an argument, understand a
 * situation it has no feature for, or explain itself in its own words. Its
 * explanations are assembled from the features that fired. On a scam shaped
 * unlike anything in its corpus it will be wrong, and the interface says so by
 * reporting a low confidence rather than a confident verdict.
 *
 * Honest limits are in `limitations` on every verdict it produces.
 */
import { extractFeatures } from './features.js'
import { WEIGHTS, BIAS, TRAINED } from './weights.js'
import { analyseLinks } from '../detectionEngine.js'
import { resolveSpans } from '../aiHighlight.js'

export const MODEL_ID = `clickwise-local-${TRAINED.date}`

const sigmoid = (z) => 1 / (1 + Math.exp(-z))

/** @returns {number} probability that the message is an attempt to defraud */
export function probability(vector) {
  let z = BIAS
  for (let i = 0; i < WEIGHTS.length; i += 1) z += WEIGHTS[i] * (vector[i] ?? 0)
  return sigmoid(z)
}

/* ------------------------------------------------------------------ bands */

/**
 * Severity, and then confidence — in that order.
 *
 * The classifier answers ONE question: is this a fraud attempt? Using its
 * probability as the score conflates that with a different question — what
 * would acting cost? — and the two come apart constantly. An obvious
 * advance-fee job scam is easy to recognise (p ≈ 0.95) but costs the reader a
 * deliberate ₹2,000 payment; a terse "send the code" is harder to be sure
 * about yet hands over the account. Scoring by confidence would rank the first
 * above the second, which is exactly backwards.
 *
 * So severity is decided by WHAT THE MESSAGE WANTS, and the probability then
 * decides whether we believe it enough to say so, and where inside the band to
 * land.
 */
const TIER_RANGE = { low: [0, 24], medium: [25, 59], high: [60, 84], critical: [85, 100] }
const TIERS = ['low', 'medium', 'high', 'critical']

/** What would it cost the reader to comply? */
function severityTier(f, canTake) {
  // One action completes the theft: a credential, the device, or an instant
  // payment rail. There is no bank to call before it settles.
  if (f.demandsSensitive || f.instantRail) return 'critical'

  // A payment demanded under an explicit threat. The pressure is engineered to
  // remove the moment of deliberation that makes a transfer survivable.
  if (f.asksMoney && f.threat > 0) return 'critical'

  // A link that impersonates an institution, under pressure, IS a credential
  // harvest — the page does what the message did not have to ask for.
  if (f.unknownLink && f.linkRisk > 0.4 && (f.unsolicitedAuthority || f.brandClaim || f.kycPretext) &&
      (f.threat > 0 || f.urgency > 0)) return 'critical'

  // A familiar ask with no red flag is ordinary life, not a High-risk event.
  // Checked BEFORE the money tier, because most family money requests are
  // real and flagging them is how this tool would become unusable.
  if (f.familiarAskNoRedFlag && !f.unknownLink) return 'medium'

  // The same argument without a family term: a small sum, no pretext, no
  // pressure, no link. Shared bills and group collections look exactly like
  // this, and they are most of the money messages people actually receive.
  if (f.plainRequest && f.asksMoney && !f.largeAmount && !f.unknownLink && !f.demandsSensitive) {
    return 'medium'
  }

  // Real loss, but through a payment the reader chooses to make, or a page
  // built to harvest what they type.
  if (f.asksMoney || f.asksGiftCard || f.asksAccess) return 'high'
  if (f.unknownLink && f.linkRisk > 0.5) return 'high'
  // A credential wrapped in process language. High, not Critical: without an
  // explicit ask or a link there is real uncertainty, and the verdict should
  // carry it rather than assert the worst.
  if (f.credentialPretext) return 'high'
  // An alert that supplies its own helpline. The alarm and the number come
  // from the same sender; a real bank points you at the card in your hand.
  if (f.callbackFromAlert) return 'high'

  // Something to verify before acting.
  if (canTake || f.callbackFromAlert || f.threat > 0 || f.reward > 0 || f.numberChange) return 'medium'

  return 'low'
}

function toScore(p, f) {
  /**
   * Does this message name a way to take something from the reader?
   *
   * ONE definition, used both to pick the tier and to gate the floors that
   * lower a score. An earlier version had two that disagreed — this one
   * omitted `asksAccess` — so a message demanding remote control of the
   * device counted as harmless, and the notification floor crushed it to 9.
   * Fifteen corpus scams were being reported as Low because of it.
   */
  const canTake =
    f.demandsSensitive || f.instantRail || f.asksMoney || f.asksAccess || f.asksGiftCard ||
    f.asksLinkClick || f.unknownLink || f.asksContactSwitch || f.credentialPretext ||
    f.callbackFromAlert

  let tier = TIERS.indexOf(severityTier(f, canTake))

  // The classifier gates the severity it has not earned: a message that only
  // LOOKS like it asks for money — a bill reminder, a shared-expense note —
  // should not inherit a High tier because one feature fired.
  if (p < 0.3) tier -= 2
  else if (p < 0.45) tier -= 1
  // ...and a classifier that is certain can raise a tier it would otherwise
  // under-call, but never into Critical, which requires a named mechanism.
  else if (p > 0.9 && tier < 2) tier += 1

  // But a NAMED MECHANISM is evidence in its own right. When the message
  // actually asks for a credential, a device or a payment, the floor is
  // Medium however unsure the classifier is — "verify before acting" is the
  // least this can honestly say, and demoting it to Low is the one error that
  // costs somebody money. An earlier gate did exactly that to 16 corpus scams.
  // ...unless the message is plainly ordinary. A meeting link, a shared bill,
  // a trip collection all name a "mechanism" in the narrow sense, and floors
  // meant for scams must not drag everyday correspondence up to Medium.
  const benignContext =
    !f.demandsSensitive && !f.unknownLink && !f.instantRail &&
    (f.benignTargetOnly ||
      f.familiarAskNoRedFlag ||
      (f.plainRequest && !f.largeAmount) ||
      // An announcement that points at an organisation's OWN portal, with no
      // deadline threat and nothing sensitive asked. "Official portal" trips
      // the authority claim, which disqualifies every other benign guard — so
      // a real interview invitation read as Medium until this was added.
      (f.educationalTone && !f.asksMoney && f.urgency === 0))

  if (canTake && !benignContext) tier = Math.max(tier, 1)

  // ...and the same guard has to cap the tier, not only raise it. An interview
  // invitation says "join using the meeting link": a link, a verb and a
  // second-person address, with nothing sensitive, no pretext and no pressure
  // anywhere. Reading that as Medium is the kind of false alarm that teaches
  // people to ignore the tool.
  if (benignContext && !f.asksGiftCard && f.threat === 0 && f.reward === 0) {
    tier = Math.min(tier, f.asksMoney ? 1 : 0)
  }

  tier = Math.max(0, Math.min(TIERS.length - 1, tier))

  // Position inside the band by probability, so the number still carries
  // information rather than snapping to the floor every time.
  //
  // The probability range is read PER BAND. A message in the Low band has a
  // probability somewhere in 0-0.5, so measuring it against a global 0.2-0.9
  // window squeezed every Low verdict into 0-5 — the dial showed "1" for an
  // ordinary safe message and carried no information at all.
  const [lo, hi] = TIER_RANGE[TIERS[tier]]
  const [pLo, pHi] = tier === 0 ? [0.0, 0.5] : [0.3, 0.92]
  const pos = Math.min(1, Math.max(0, (p - pLo) / (pHi - pLo)))
  let score = Math.round(lo + (hi - lo) * pos)

  // Floors that LOWER the score. Each is a structural argument that the
  // message is not a request — but none may silently overrule a classifier
  // that is confident otherwise. A scam reported as Low is the only failure
  // here that can actually cost somebody money.
  // A threat or a lure is positive evidence in its own right. Neither belongs
  // in an advisory, a notification or a lesson, so their presence disqualifies
  // all three floors — otherwise a scam that merely SOUNDS informational
  // ("Final reminder: update your bank details or your pension stops") gets
  // crushed to single digits. Thirteen corpus scams were sitting there.
  const quiet = f.threat === 0 && f.reward === 0 && !f.numberChange

  if (p < 0.72 && quiet && f.advisoryTone && !f.demandsSensitive && !f.asksMoney) score = Math.min(score, 18)
  if (p < 0.72 && quiet && f.notificationTone && !canTake && !f.callbackFromAlert) score = Math.min(score, 15)
  if (p < 0.72 && quiet && f.educationalTone && !canTake) score = Math.min(score, 16)

  // A bare prohibition — "dont send me OTP" — carries no advisory vocabulary
  // but is still the opposite of a request. The case that started the whole
  // redesign; it must not drift back.
  if (p < 0.8 && f.prohibitionRatio >= 0.5 && !canTake) score = Math.min(score, 12)

  return Math.max(0, Math.min(100, score))
}

const bandOf = (score) => (score >= 85 ? 'critical' : score >= 60 ? 'high' : score >= 25 ? 'medium' : 'low')

/**
 * How much to trust this verdict.
 *
 * Low when the probability sits near the decision boundary, when the message
 * is too short to carry structure, or when almost no features fired — all
 * cases where the model is guessing and should say so.
 */
function confidenceOf(p, f, firedCount) {
  const decisiveness = Math.abs(p - 0.5) * 2
  if (f.shortMessage || firedCount <= 1) return 'low'
  if (decisiveness < 0.3) return 'low'
  if (decisiveness < 0.62) return 'medium'
  return 'high'
}

/* ----------------------------------------------------------- explanations */

/**
 * What each feature means, in the user's terms rather than the model's.
 * `quote` names the concept whose matched text should be shown as evidence.
 */
const EXPLANATIONS = {
  asksCredential: {
    title: 'Asks you for a code, PIN or password',
    detail: 'These authorise payments and logins. No bank, company or government office ever needs them from you — anyone asking is trying to act on your account.',
    severity: 'high', quote: 'credential', technique: 'credential-theft',
  },
  demandsSensitive: {
    title: 'Wants something only a thief needs',
    detail: 'The message asks for a credential, an identity document or control of your device. A genuine organisation already has what it needs, or asks you through its own app.',
    severity: 'high', quote: 'credential', technique: 'credential-theft',
  },
  asksAccess: {
    title: 'Wants to control your device',
    detail: 'Screen-sharing and remote-support apps let someone watch you type and operate your phone. Once installed, they can open your banking app themselves.',
    severity: 'high', quote: 'access', technique: 'remote-access',
  },
  asksMoney: {
    title: 'Asks you to pay or approve a payment',
    detail: 'Money that leaves by UPI, transfer or a scanned code is very hard to recover. Approving a request never brings money in — it sends it out.',
    severity: 'high', quote: 'money', technique: 'payment-redirection',
  },
  demandsMoneyWithPretext: {
    title: 'Asks for money behind a story',
    detail: 'A reason is supplied — a fee, a refund, an emergency, a changed account. The story exists to make the payment feel routine.',
    severity: 'high', quote: 'money', technique: 'advance-fee',
  },
  asksIdentityDoc: {
    title: 'Asks for your identity documents',
    detail: 'Aadhaar, PAN and bank statements are enough to open accounts and take loans in your name. Share them only through official channels you went to yourself.',
    severity: 'high', quote: 'identityDoc', technique: 'data-harvesting',
  },
  asksPersonalData: {
    title: 'Asks for personal details',
    detail: 'Date of birth, addresses and security answers are the pieces used to pass identity checks on your accounts.',
    severity: 'medium', quote: 'personalData', technique: 'data-harvesting',
  },
  instantRail: {
    title: 'Wants you to approve or scan a payment',
    detail: 'Approving a collect request, scanning a QR code or entering your UPI PIN SENDS money — none of them receives it. The moment you confirm, it is gone and there is no bank to call in time.',
    severity: 'high', quote: 'instantRail', technique: 'upi-collect-trap',
  },
  asksGiftCard: {
    title: 'Asks you to buy gift cards and send the codes',
    detail: 'A gift card code is untraceable cash. No employer, client or official body is ever paid this way — it is the defining instrument of impersonation fraud.',
    severity: 'high', quote: 'giftCard', technique: 'advance-fee',
  },
  credentialPretext: {
    title: 'Asks you to complete a "verification process"',
    detail: 'The message never names what it wants, which is the disguise. A process that revalidates your credentials is a process that collects them. Real security checks happen inside an app you opened yourself.',
    severity: 'medium', quote: 'credentialProcess', technique: 'phishing-link',
  },
  callbackFromAlert: {
    title: 'An alarm that supplies its own helpline',
    detail: 'The frightening alert and the number to ring come from the same sender. A genuine bank points you at the number printed on your card, because it does not need you to use theirs.',
    severity: 'high', quote: 'contactSwitch', technique: 'tech-support-scam',
  },
  unknownLink: {
    title: 'Contains a link to an unrecognised site',
    detail: 'The part just before the first single slash is who you are really talking to. A page can look exactly like the real one and still be a copy that records what you type.',
    severity: 'high', quote: null, technique: 'phishing-link',
  },
  linkRisk: {
    title: 'The link itself is suspicious',
    detail: 'Its address uses the patterns phishing sites rely on — a brand name outside its real domain, a cheap domain ending, or no secure connection.',
    severity: 'high', quote: null, technique: 'fake-website',
  },
  pressureAttachedToAsk: {
    title: 'A deadline attached to a request',
    detail: 'Urgency exists to stop you checking. A real organisation can wait while you call the number on your card or open its official app.',
    severity: 'medium', quote: 'urgency', technique: 'urgency-pressure',
  },
  threat: {
    title: 'Threatens you with loss or legal trouble',
    detail: 'Blocking, penalties, disconnection and police cases are used to frighten you into acting before you verify. No agency conducts a case over SMS or WhatsApp.',
    severity: 'medium', quote: 'threat', technique: 'extortion-threat',
  },
  rewardWithFee: {
    title: 'Offers a reward but wants money first',
    detail: 'Genuine prizes, refunds and subsidies never require a payment to release them. The fee is the scam.',
    severity: 'high', quote: 'reward', technique: 'advance-fee',
  },
  reward: {
    title: 'Offers something unexpectedly good',
    detail: 'Winnings, cashback and guaranteed returns you did not apply for are bait. They exist to make the next request feel worth it.',
    severity: 'medium', quote: 'reward', technique: 'lottery-prize-scam',
  },
  unsolicitedAuthority: {
    title: 'Claims to be an institution, and wants something',
    detail: 'A bank name in a message proves nothing — it is free to type. A real bank contacts you through its app and does not ask you for anything by message.',
    severity: 'medium', quote: 'authority', technique: 'bank-impersonation',
  },
  numberChange: {
    title: 'Says the number or account has changed',
    detail: 'This is how two different frauds begin: a relative on a new number, and a supplier whose bank details have suddenly been updated. Confirm on the old number or in person.',
    severity: 'high', quote: 'numberChange', technique: 'payment-redirection',
  },
  relationshipClaim: {
    title: 'Claims to be someone close to you',
    detail: 'Family terms create trust instantly. If the number is unfamiliar, call the person on the number you already have before doing anything.',
    severity: 'medium', quote: 'relationship', technique: 'person-impersonation',
  },
  secrecy: {
    title: 'Asks you to keep it quiet',
    detail: 'Secrecy removes the one thing that reliably stops fraud — a second opinion. No legitimate request needs you to hide it.',
    severity: 'high', quote: 'secrecy', technique: 'isolation-secrecy',
  },
  kycPretext: {
    title: 'Uses a KYC or verification pretext',
    detail: 'Fake KYC expiry is the most common opening in India. Real KYC is completed in a branch or inside the bank’s own app, never through a link.',
    severity: 'medium', quote: 'kyc', technique: 'kyc-fraud',
  },
  jobPretext: {
    title: 'Offers work that asks you to pay',
    detail: 'No real employer charges a registration, training or joining fee. Task-based earning schemes pay small amounts first to set up a larger loss.',
    severity: 'high', quote: 'job', technique: 'job-scam',
  },
  investPretext: {
    title: 'Promises investment returns',
    detail: 'Guaranteed or unusually high returns are the defining mark of an investment fraud. Regulated products never guarantee a return.',
    severity: 'high', quote: 'invest', technique: 'investment-scam',
  },
  parcelPretext: {
    title: 'Uses a delivery or customs pretext',
    detail: 'Courier companies collect charges at the door or in their own app, and customs does not text individuals for fees.',
    severity: 'medium', quote: 'parcel', technique: 'delivery-parcel-scam',
  },
  asksContactSwitch: {
    title: 'Pushes you onto another channel',
    detail: 'A number to call or a chat to move to takes you somewhere unrecorded, where a person can work on you directly.',
    severity: 'medium', quote: 'contactSwitch', technique: 'tech-support-scam',
  },
  genericGreeting: {
    title: 'Does not know who you are',
    detail: '"Dear Customer" means the sender does not have your name. Your own bank does.',
    severity: 'low', quote: 'greetingGeneric', technique: 'brand-impersonation',
  },
}

/** Features whose presence makes a message SAFER — reported, not hidden. */
const REASSURANCES = {
  advisoryTone: 'This message warns you against doing something rather than asking you to do it. Advice is the opposite of an attack.',
  prohibitionRatio: 'The risky phrases here appear inside a negative — the message is telling you NOT to do these things.',
  notificationTone: 'This reads as a notification about something that already happened, not a request for you to act.',
  reportRatio: 'The risky phrases are quoted or described rather than demanded — someone recounting a scam, not committing one.',
  benignTargetOnly: 'What is being asked for is an everyday thing, and nothing sensitive is mentioned anywhere.',
}

const first = (concepts, name) => (name && concepts.get(name)?.[0]?.text) || ''

/* ------------------------------------------------------------------ verdict */

/**
 * Analyse `message` locally and return a verdict in the AI contract shape.
 * @returns {object}
 */
export function analyseLocally(message) {
  const { links } = analyseLinks(message)
  const linkInfo = links.map((l) => ({ risk: l.weight, known: l.safe }))
  const { vector, named, evidence } = extractFeatures(message, { links: linkInfo })

  const p = probability(vector)
  const score = toScore(p, named)
  const band = bandOf(score)

  // Findings, ordered by how much each contributed to this verdict.
  const contributions = Object.entries(EXPLANATIONS)
    .filter(([key]) => (named[key] ?? 0) > 0.15)
    .map(([key, meta]) => ({ key, meta, weight: (named[key] ?? 0) * Math.abs(WEIGHTS[FEATURE_INDEX[key]] ?? 0.4) }))
    .sort((a, b) => b.weight - a.weight)

  const indicators = contributions.slice(0, 6).map(({ meta }) => ({
    title: meta.title,
    detail: meta.detail,
    quote: first(evidence.concepts, meta.quote) || (meta.quote === null ? links[0]?.raw ?? '' : ''),
    severity: meta.severity,
  }))

  const techniques = [...new Set(contributions.map(({ meta }) => meta.technique))]
    .slice(0, 4)
    .map((id) => ({ id, detail: contributions.find((c) => c.meta.technique === id).meta.detail }))

  const reassuring = Object.keys(REASSURANCES).filter((k) => (named[k] ?? 0) > 0.15)

  // Locate each finding's quote in the original text, exactly as the remote
  // path does, so the message is highlighted the same way whichever analyser
  // produced the verdict.
  const { spans, unlocated } = resolveSpans(message, indicators)

  return {
    score,
    band,
    confidence: confidenceOf(p, named, contributions.length),
    request: describeRequest(named, evidence),
    summary: summarise(band, named, reassuring, p),
    techniques: band === 'low' ? [] : techniques,
    indicators: (band === 'low' && !contributions.length ? [] : indicators).map((ind, i) => ({
      ...ind,
      located: !unlocated.includes(i),
    })),
    spans,
    consequences: consequencesFor(named, band),
    avoid: avoidFor(named, band),
    doNow: doNowFor(named, band),
    limitations: limitationsFor(named, p),
    model: MODEL_ID,
    local: true,
    probability: +p.toFixed(3),
    reassurances: reassuring.map((k) => REASSURANCES[k]),
  }
}

/** Feature name -> index, so a contribution can be weighted by what it learned. */
const FEATURE_INDEX = {}
import { FEATURE_NAMES } from './features.js'
FEATURE_NAMES.forEach((name, i) => { FEATURE_INDEX[name] = i })

function describeRequest(f, evidence) {
  const parts = []
  if (f.asksCredential) parts.push('send a code, PIN or password')
  if (f.asksAccess) parts.push('install an app that controls your device')
  if (f.asksMoney) parts.push('pay or approve a payment')
  if (f.asksIdentityDoc) parts.push('share identity documents')
  if (f.asksPersonalData) parts.push('give personal details')
  if (f.asksLinkClick || f.unknownLink) parts.push('open a link')
  if (f.asksContactSwitch) parts.push('call or message another number')
  if (!parts.length) {
    if (f.advisoryTone || f.prohibitionRatio >= 0.5) return 'Nothing. It is telling you NOT to do something, which is the opposite of a request.'
    if (f.notificationTone) return 'Nothing. It is telling you about something that already happened.'
    if (evidence.clauses.some((c) => c.text.includes('?'))) return 'It asks you a question but requests nothing.'
    return 'It asks for nothing that could cost you money or access.'
  }
  return `It wants you to ${parts.slice(0, 3).join(', then ')}.`
}

function summarise(band, f, reassuring, p) {
  if (band === 'low') {
    const why = reassuring.length
      ? REASSURANCES[reassuring[0]]
      : 'It makes no request that could cost you money, credentials or control of your device.'
    return `${why} The local model found nothing matching a known fraud shape, but new scams appear constantly — this is not a guarantee.`
  }
  const asks = describeRequest(f, { clauses: [] }).replace(/^It wants you to /, '')
  const pressure = f.pressureAttachedToAsk ? ' and attaches a deadline so you act before checking' : ''
  const who = f.unsolicitedAuthority
    ? 'It presents itself as an institution'
    : f.relationshipClaim
      ? 'It presents itself as someone you know'
      : 'The sender'
  // Deliberately no second number here. The dial already shows a 0-100 score,
  // and `p` is a different quantity on the same scale — how confident the
  // classifier is, not how costly the message is. Printing both read as one
  // figure contradicting itself ("84" on the dial, "rates this 94").
  const certainty = p >= 0.85 ? 'closely' : p >= 0.6 ? 'clearly' : 'partly'
  return `${who}${pressure}, and asks you to ${asks} It ${certainty} matches the fraud patterns the model was trained on.`
}

function consequencesFor(f, band) {
  if (band === 'low') return []
  const out = []
  if (f.asksCredential || f.demandsSensitive) out.push('Money can be taken from your account within seconds of you sending the code.')
  if (f.asksAccess) out.push('Whoever controls your screen can open your banking app and move money while you watch.')
  if (f.asksMoney || f.demandsMoneyWithPretext) out.push('Money sent by UPI or transfer is very difficult to recover once it leaves.')
  if (f.unknownLink) out.push('Anything you type on that page — passwords included — is recorded by whoever built it.')
  if (f.asksIdentityDoc) out.push('Your documents can be used to open accounts or take loans in your name.')
  return out.slice(0, 4)
}

function avoidFor(f, band) {
  if (band === 'low') return []
  const out = []
  if (f.asksCredential || f.demandsSensitive) out.push('Do not send any code, PIN or password, to anyone, for any reason.')
  if (f.asksAccess) out.push('Do not install any app this message points you to.')
  if (f.asksMoney) out.push('Do not pay, transfer or approve any request from this message.')
  if (f.unknownLink || f.asksLinkClick) out.push('Do not open the link.')
  if (f.asksContactSwitch) out.push('Do not call or message the number given here.')
  if (!out.length) out.push('Do not reply or act on anything in this message yet.')
  return out.slice(0, 5)
}

function doNowFor(f, band) {
  if (band === 'low') return []
  const out = []
  if (f.unsolicitedAuthority || f.kycPretext) out.push('Contact the organisation on a number you already have — the back of your card, or its official app.')
  if (f.relationshipClaim || f.numberChange) out.push('Call the person on the number you already had for them, not this one.')
  out.push('Report it on the national cybercrime helpline 1930, or at cybercrime.gov.in.')
  if (f.asksMoney) out.push('If you have already paid, call your bank now and ask them to freeze the transfer.')
  return out.slice(0, 5)
}

function limitationsFor(f, p) {
  const limits = [
    'This verdict comes from a small model trained on example messages, not from a system that understands your situation.',
  ]
  if (Math.abs(p - 0.5) < 0.18) limits.push('This message sits close to the model’s decision boundary, so treat the result as a prompt to verify rather than an answer.')
  if (f.shortMessage) limits.push('The message is very short, which leaves little structure to judge.')
  limits.push('It cannot check whether the sender is who they claim to be, whether a link goes where it says, or whether you were expecting this message. Only you can.')
  return limits.join(' ')
}
