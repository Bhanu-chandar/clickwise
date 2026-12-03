/**
 * The contract between the AI model, the proxy and the browser.
 *
 * Kept in one file, imported by both sides, so the schema the model is held to
 * and the shape the UI validates can never drift apart.
 */

/** Risk bands, weakest first. The UI and the scorer both rely on this order. */
export const BANDS = ['low', 'medium', 'high', 'critical']

export const CONFIDENCE = ['low', 'medium', 'high']

/**
 * The fraud techniques the model may name. A closed list, not free text, so
 * every technique can be translated, explained and counted. `other` exists so
 * a novel scam is still reportable rather than forced into a wrong label.
 */
export const TECHNIQUES = [
  'phishing-link',
  'fake-website',
  'bank-impersonation',
  'government-impersonation',
  'brand-impersonation',
  'person-impersonation',
  'otp-theft',
  'credential-theft',
  'kyc-fraud',
  'upi-collect-trap',
  'qr-code-scam',
  'payment-redirection',
  'advance-fee',
  'job-scam',
  'investment-scam',
  'crypto-scam',
  'lottery-prize-scam',
  'delivery-parcel-scam',
  'tech-support-scam',
  'remote-access',
  'malware-apk',
  'romance-scam',
  'extortion-threat',
  'digital-arrest',
  'urgency-pressure',
  'authority-pressure',
  'emotional-manipulation',
  'isolation-secrecy',
  'data-harvesting',
  'other',
]

/** Bands are a judgement, not a lookup — but they must stay consistent with the score. */
export const bandFromScore = (score) =>
  score >= 85 ? 'critical' : score >= 60 ? 'high' : score >= 25 ? 'medium' : 'low'

/** The JSON schema the model's response is constrained to. */
export const VERDICT_SCHEMA = {
  type: 'object',
  properties: {
    score: {
      type: 'integer',
      minimum: 0,
      maximum: 100,
      description: 'Fraud risk 0-100, justified by the evidence you list. Must agree with band.',
    },
    band: { type: 'string', enum: BANDS },
    confidence: {
      type: 'string',
      enum: CONFIDENCE,
      description: 'How sure you are. Low when the message is short, ambiguous, or needs context you do not have.',
    },
    request: {
      type: 'string',
      maxLength: 200,
      description:
        'What the message asks the reader to DO, in one short sentence. Say "It asks for nothing." when it makes no request.',
    },
    summary: {
      type: 'string',
      maxLength: 600,
      description:
        'Why THIS message is or is not dangerous. Refer to its actual content. Never write a generic sentence that would fit any message.',
    },
    techniques: {
      type: 'array',
      maxItems: 6,
      items: {
        type: 'object',
        properties: {
          id: { type: 'string', enum: TECHNIQUES },
          detail: {
            type: 'string',
            maxLength: 300,
            description: 'How this specific message uses the technique.',
          },
        },
        required: ['id', 'detail'],
        additionalProperties: false,
      },
    },
    indicators: {
      type: 'array',
      maxItems: 8,
      description: 'Warning signs, strongest first. Empty when the message is genuinely unremarkable.',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', maxLength: 90, description: 'The warning sign, in plain words.' },
          quote: {
            type: 'string',
            maxLength: 240,
            description:
              'The EXACT text from the message that shows this, copied character for character so it can be highlighted. Empty string only if the sign is an absence rather than a phrase.',
          },
          detail: { type: 'string', maxLength: 400, description: 'Why this matters to the reader.' },
          severity: { type: 'string', enum: ['low', 'medium', 'high'] },
        },
        required: ['title', 'quote', 'detail', 'severity'],
        additionalProperties: false,
      },
    },
    consequences: {
      type: 'array',
      maxItems: 4,
      description: 'What concretely happens to the reader if they do what the message asks. Empty when nothing is asked.',
      items: { type: 'string', maxLength: 200 },
    },
    avoid: {
      type: 'array',
      maxItems: 5,
      description: 'Things the reader must NOT do. Specific to this message.',
      items: { type: 'string', maxLength: 200 },
    },
    doNow: {
      type: 'array',
      maxItems: 5,
      description: 'Safe steps the reader can take instead.',
      items: { type: 'string', maxLength: 200 },
    },
    limitations: {
      type: 'string',
      maxLength: 400,
      description:
        'What you could not determine, and what would change your answer. Always say something real — never "none".',
    },
  },
  required: [
    'score',
    'band',
    'confidence',
    'request',
    'summary',
    'techniques',
    'indicators',
    'consequences',
    'avoid',
    'doNow',
    'limitations',
  ],
  additionalProperties: false,
}
