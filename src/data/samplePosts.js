/**
 * Seed posts for an empty local-mode feed.
 *
 * These exist so a fresh install is not a blank page. Every one is marked
 * `sample: true` and renders with a visible "Sample post" badge — they are
 * never passed off as real community reports, and they are removed the moment
 * you reset local data.
 */
export const SAMPLE_POSTS = [
  {
    handle: 'sample_heron',
    category: 'phishing',
    content:
      'Got an SMS saying my electricity would be cut tonight unless I paid on a link. The number was not the one printed on my bill, and the official app showed nothing pending. Always check the bill itself before paying anything.',
    ageMinutes: 34,
  },
  {
    handle: 'sample_otter',
    category: 'upi',
    content:
      'A buyer on a resale app said he had sent an advance and asked me to "approve the request and enter my UPI PIN to receive it". Receiving money never needs a PIN. That one line saved me 8,500 rupees.',
    ageMinutes: 190,
  },
  {
    handle: 'sample_lotus',
    category: 'job',
    content:
      'Unsolicited WhatsApp offering 3,000 a day for rating hotels, after a 499 "refundable registration fee". No real employer charges you to be hired. The word refundable is what makes the first payment feel safe.',
    ageMinutes: 420,
  },
  {
    handle: 'sample_falcon',
    category: 'arrest',
    content:
      'Video call from someone in uniform claiming a parcel in my name held drugs, and that I must not tell anyone. No Indian agency investigates over a video call. The instruction to stay silent is the tell.',
    ageMinutes: 1500,
  },
]
