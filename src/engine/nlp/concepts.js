/**
 * Concept lexicon.
 *
 * The thing that separates this from a keyword list: entries are grouped by
 * MEANING, matched by stem, and never scored on their own. A concept firing is
 * one feature among many; what the message *does* with the concept is decided
 * by the structural analysis in `features.js`.
 *
 * "otp" alone proves nothing. "otp" as the object of a request addressed to the
 * reader, in a clause with no negation, where the sender benefits — that is
 * evidence, and it is three layers above the word.
 *
 * Indian-English, Hinglish and common transliterations are included because
 * that is what the messages are actually written in.
 */

/**
 * Light suffix stripping. Not a real stemmer — enough to collapse inflections.
 * Leading and trailing dots are trimmed first: the tokenizer keeps dots so
 * "rs." and "o.t.p" survive, which otherwise leaves "blocked." unmatchable.
 */
export function stem(word) {
  let w = word.toLowerCase().replace(/^\.+|\.+$/g, '')
  if (!w) return ''
  if (w.length <= 3) return w
  // 'ies' -> 'y' first, then plain 's'. Stripping 'es' wholesale turned
  // "charges" into "charg" while "charge" stayed "charge", so the two never
  // matched — a silent miss on every fee-based scam.
  if (w.length > 4 && w.endsWith('ies')) return `${w.slice(0, -3)}y`
  for (const suffix of ['ingly', 'ing', 'edly', 'ied', 'ers', 'er', 'ed', 'ly', 's']) {
    if (w.length - suffix.length >= 3 && w.endsWith(suffix)) {
      w = w.slice(0, -suffix.length)
      break
    }
  }
  return w
}

/**
 * Each concept is a set of stems. Multi-word phrases are stored whole and
 * matched against the joined text separately.
 */
const RAW = {
  /* ------------------------------------------------------- what is wanted */
  credential: [
    'otp', 'o.t.p', 'pin', 'cvv', 'password', 'passcode', 'pwd', 'mpin', 'tpin', 'upipin',
    'onetime password', 'one time password', 'one-time password', 'verification code',
    'security code', 'auth code', 'authentication code', 'login code', 'access code',
    'secret code', 'otp code', 'card number', 'cvv number', 'atm pin', 'net banking password',
    'netbanking', 'credentials', 'login detail', 'account password',
    // Scammers mostly do NOT say "OTP". They describe it. A lexicon that only
    // knows the acronym misses the majority of real attempts.
    'digit code', 'digit number', 'digit pin', 'code on your phone', 'code you received',
    'code we sent', 'code sent to you', 'code from the sms', 'code from sms',
    'number you received', 'sms code', 'message code', 'the code', 'that code',
  ],
  /**
   * A credential named as a PROCESS rather than asked for outright. Kept apart
   * from `credential` deliberately: "complete the authentication process" is
   * weaker evidence than "send me the OTP", and folding them together made a
   * vague corporate-sounding message outrank an explicit theft.
   */
  credentialProcess: [
    'require revalidation', 'requires revalidation', 'revalidation', 'revalidate',
    're-authenticate', 'reauthenticate', 'authentication process', 'reconfirm your',
    'security compliance', 'compliance procedure', 'credential verification',
    'validate your credentials', 'confirm your credentials', 'secure authentication',
    'verify your identity', 'identity verification', 'account recovery', 'recovery portal',
    'verify your account', 'complete the verification', 'verification process',
    'restore access', 'reactivate your account', 'unlock your account',
  ],
  identityDoc: [
    'aadhaar', 'aadhar', 'adhar', 'pan card', 'pancard', 'voter id', 'passport number',
    'driving licence', 'driving license', 'selfie with', 'photo of your id', 'id proof',
    'bank statement', 'cancelled cheque', 'account number', 'ifsc',
  ],
  money: [
    'rs', 'rs.', 'inr', 'rupee', 'rupees', '₹', 'lakh', 'lakhs', 'crore', 'crores',
    'amount', 'payment', 'fee', 'charge', 'deposit', 'transfer', 'fund', 'cash',
    'balance', 'wallet', 'upi', 'paytm', 'gpay', 'phonepe', 'googlepay', 'bhim',
    'neft', 'imps', 'rtgs', 'bank transfer', 'qr code', 'scan the qr', 'collect request', 'approve the request', 'approve this request', 'accept the request',
    'approve the payment', 'payment request', 'approve my request', 'accept my request',
    'processing fee', 'registration fee', 'joining fee', 'activation charge', 'clearance fee',
    'security deposit', 'token amount', 'advance payment', 'shipping charge',
  ],
  access: [
    'anydesk', 'teamviewer', 'quicksupport', 'rustdesk', 'ultraviewer', 'airdroid',
    'screen share', 'screenshare', 'screen sharing', 'sharing your screen',
    'remote access', 'remote assistance', 'remote support', 'remote session',
    'remote desktop', 'assistance application', 'support application', 'support app',
    'connection id', 'give me the id', 'share the id', 'share your screen',
    'allow access', 'allow screen', 'grant access', 'accessibility service',
    'mirroring', 'co-browse', 'cobrowse',
    'remote desktop', 'mirror your screen', 'install the app', 'download the apk', 'apk',
    'install this', 'sideload', 'enable accessibility', 'grant permission',
  ],
  /**
   * Instant, irreversible payment rails. The distinction that separates
   * Critical from High: on these, ONE action by the reader completes the theft
   * — there is no bank to call before it settles.
   */
  instantRail: [
    'upi pin', 'upipin', 'enter your pin', 'enter the pin', 'enter upi',
    'qr code', 'scan the qr', 'scan this qr', 'scan and pay', 'scan to receive',
    'collect request', 'approve the request', 'approve this request', 'accept the request',
    'approve the payment', 'approve my request', 'payment request',
  ],
  link: ['link', 'url', 'click here', 'tap here', 'visit', 'website', 'portal', 'bit.ly', 'tinyurl'],
  contactSwitch: [
    'call this number', 'call on', 'whatsapp me', 'whatsapp on', 'message me on',
    'contact us at', 'contact our', 'contact us now', 'contact the officer',
    'helpline number', 'customer care number', 'reply to this', 'reach out to our',
    'dm me', 'text me on', 'reach me at',
  ],
  personalData: [
    'date of birth', 'dob', 'mother maiden', 'full name and address', 'your address',
    'registered mobile', 'email and password', 'security question',
  ],

  /* --------------------------------------------------------- how it presses */
  urgency: [
    'urgent', 'urgently', 'immediate', 'immediately', 'at once', 'right now', 'right away',
    'within', 'before', 'expire', 'expiry', 'expiring', 'deadline', 'last chance',
    'hurry', 'quickly', 'asap', 'today itself', 'in the next', 'limited time',
    'act now', 'final notice', 'last warning', 'time is running',
  ],
  threat: [
    'blocked', 'block', 'suspend', 'suspended', 'deactivate', 'deactivated', 'freeze',
    'frozen', 'terminate', 'disconnect', 'disconnected', 'penalty', 'fine', 'legal action',
    'police', 'arrest', 'arrested', 'court', 'fir', 'case', 'warrant', 'cbi', 'enforcement',
    'cancelled', 'cancel', 'seized', 'confiscate', 'lose access', 'permanently',
  ],
  /** Gift cards are untraceable cash. The defining instrument of CEO fraud. */
  giftCard: [
    'gift card', 'gift voucher', 'giftcard', 'card code', 'card codes', 'voucher code',
    'amazon voucher', 'google play card', 'itunes card', 'steam card', 'redeem code',
    'scratch the card', 'pin on the back',
  ],
  reward: [
    'won', 'winner', 'win', 'prize', 'lottery', 'lucky draw', 'jackpot', 'bumper',
    'cashback', 'reward', 'bonus', 'gift', 'free', 'offer', 'discount', 'refund',
    'claim your', 'congratulations', 'selected', 'eligible', 'guaranteed return',
    'double your', 'profit', 'investment opportunity', 'high return',
  ],
  secrecy: [
    'do not tell', 'dont tell', 'keep it secret', 'between us', 'confidential',
    'do not share with', 'nobody should know', 'without informing', 'surprise',
    'do not discuss', 'keep this private',
  ],
  authority: [
    'bank', 'sbi', 'hdfc', 'icici', 'axis', 'kotak', 'pnb', 'rbi', 'reserve bank',
    'income tax', 'gst', 'government', 'govt', 'ministry', 'department', 'officer',
    'official', 'authority', 'customs', 'police', 'cyber cell', 'trai', 'uidai',
    'epfo', 'security team', 'fraud department', 'verification department',
  ],
  brand: [
    'amazon', 'flipkart', 'myntra', 'swiggy', 'zomato', 'netflix', 'jio', 'airtel',
    'vodafone', 'vi ', 'bsnl', 'irctc', 'ola', 'uber', 'paytm', 'phonepe', 'google',
    'microsoft', 'whatsapp', 'instagram', 'facebook', 'dhl', 'fedex', 'bluedart',
    'india post', 'delhivery', 'ecom express',
  ],
  job: [
    'work from home', 'part time job', 'part-time', 'earn daily', 'earn upto', 'earn up to',
    'daily income', 'online job', 'data entry', 'typing job', 'internship offer',
    'hiring', 'vacancy', 'recruitment', 'placement', 'joining fee', 'registration fee',
    'task based', 'complete tasks', 'youtube like', 'review task',
  ],
  parcel: [
    'parcel', 'courier', 'shipment', 'consignment', 'delivery', 'package', 'tracking',
    'clearance', 'held at', 'undelivered', 'address incomplete', 'reschedule',
    // Phrases, not words: "customs" stems to "custom", which collides with
    // "customer" and made every "customer support" look like a parcel scam.
    'customs duty', 'customs clearance', 'held at customs', 'customs charge',
    'customs department', 'by customs',
  ],
  kyc: ['kyc', 'know your customer', 're-kyc', 'rekyc', 'update your detail', 'verify your account', 'account verification'],
  invest: [
    'investment manager', 'investment advisor', 'investment plan', 'investment scheme',
    'trading group', 'trading system', 'trading signal', 'guaranteed profit',
    'guaranteed return', 'zero risk', 'assured return', 'double your money',
    'trading', 'crypto', 'bitcoin', 'usdt', 'forex', 'stock tip', 'ipo allotment',
    'mutual fund', 'portfolio', 'broker', 'signal group', 'telegram group',
  ],

  /* ---------------------------------------------------- what makes it safe */
  educational: [
    'professor', 'lecture', 'class', 'course', 'chapter', 'syllabus', 'demonstrated',
    'explained', 'we learnt', 'we learned', 'training session', 'workshop', 'seminar',
    'case study', 'for example', 'understand how', 'how it works', 'carries risk',
    'carries financial risk', 'before investing', 'consider your', 'review the company',
    'read the terms', 'do your own research', 'official portal', 'official website',
    'official application', 'announced deadline', 'application window',
  ],
  advisory: [
    'never share', 'do not share', 'dont share', 'never give', 'beware', 'aware',
    'fraudster', 'scammer', 'phishing', 'fraud alert', 'stay safe', 'be careful',
    'report it', 'awareness', 'we never ask', 'bank never ask', 'nobody from',
  ],
  notification: [
    'is', 'has been', 'was', 'credited', 'debited', 'successful', 'successfully',
    'completed', 'received', 'dispatched', 'delivered', 'confirmed', 'your order',
    'statement', 'receipt', 'invoice', 'transaction of', 'available balance',
  ],
  greetingGeneric: ['dear customer', 'dear user', 'dear sir/madam', 'dear member', 'dear subscriber', 'valued customer'],
  relationship: [
    'beta', 'bro', 'bhai', 'uncle', 'aunty', 'papa', 'mummy', 'mom', 'dad', 'sir',
    'madam', 'friend', 'dear', 'this is your', 'i am your',
  ],
  /**
   * Everyday things people legitimately ask each other for. Their presence is
   * what separates "please send me the notes" from "please send me the OTP" —
   * without this the classifier learns that asking is itself suspicious, which
   * would make it useless on real conversation.
   */
  benignObject: [
    'notes', 'note', 'slides', 'slide', 'assignment', 'homework', 'syllabus', 'timetable',
    'book', 'file', 'document', 'photo', 'picture', 'recipe', 'menu', 'list',
    'meeting link', 'zoom link', 'meet link', 'invite', 'agenda', 'minutes',
    'timesheet', 'report', 'draft', 'feedback', 'deadline', 'date', 'time',
    'number plate', 'location', 'directions', 'recommendation', 'suggestion',
    'ticket', 'receipt', 'bill', 'groceries', 'lunch', 'dinner', 'tea',
  ],
  /**
   * "The details have changed." The hinge of two different frauds: the relative
   * on a new number, and the invoice redirect that costs businesses the most
   * money of any scam type. Both are bland by design — no urgency words, no
   * links, nothing a keyword list would catch.
   */
  numberChange: [
    'new number', 'changed my number', 'changed number', 'save this number',
    'this is my new', 'old number not working', 'using my friend phone',
    'new account number', 'new bank account', 'updated our bank', 'updated our account',
    'changed our account', 'changed our bank', 'account has changed', 'bank details have changed',
    'new bank details', 'updated bank detail', 'revised bank detail', 'new account detail',
    'use the new account', 'route the payment to', 'remit to the new',
  ],
}

/** stem -> [concept names] for single words; phrases kept separately. */
const WORD_INDEX = new Map()
const PHRASES = []

for (const [concept, entries] of Object.entries(RAW)) {
  for (const entry of entries) {
    if (entry.includes(' ') || entry.includes('.')) {
      PHRASES.push([entry.toLowerCase(), concept])
      continue
    }
    const key = stem(entry)
    if (!WORD_INDEX.has(key)) WORD_INDEX.set(key, new Set())
    WORD_INDEX.get(key).add(concept)
  }
}

export const CONCEPTS = Object.keys(RAW)

/**
 * Which concepts appear in a piece of text, and where.
 * @returns {Map<string, Array<{ start: number, end: number, text: string }>>}
 */
export function conceptsIn(text) {
  const found = new Map()
  const add = (concept, start, end) => {
    if (!found.has(concept)) found.set(concept, [])
    found.get(concept).push({ start, end, text: text.slice(start, end) })
  }

  const lower = text.toLowerCase()

  for (const [phrase, concept] of PHRASES) {
    let from = 0
    for (;;) {
      const at = lower.indexOf(phrase, from)
      if (at === -1) break
      add(concept, at, at + phrase.length)
      from = at + phrase.length
    }
  }

  // A currency sign fused to its amount ("₹25") must still register as money;
  // as one token it matched nothing at all.
  for (const match of text.matchAll(/[₹$]/gu)) add('money', match.index, match.index + 1)

  const word = /[\p{L}\p{N}.]+/gu
  for (const match of text.matchAll(word)) {
    const concepts = WORD_INDEX.get(stem(match[0]))
    if (!concepts) continue
    for (const concept of concepts) add(concept, match.index, match.index + match[0].length)
  }

  return found
}
