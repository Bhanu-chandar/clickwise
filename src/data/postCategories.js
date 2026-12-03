/**
 * Categories a community post can carry. Nine, matching the shape of the
 * scams the awareness library already covers, plus a general bucket.
 */
export const POST_CATEGORIES = [
  { id: 'upi', color: '#F2555A', label: { en: 'UPI Fraud', hi: 'UPI ठगी', te: 'UPI మోసం' } },
  { id: 'otp', color: '#FF7A45', label: { en: 'OTP Scams', hi: 'OTP ठगी', te: 'OTP మోసాలు' } },
  { id: 'phishing', color: '#F5A524', label: { en: 'Phishing', hi: 'फ़िशिंग', te: 'ఫిషింగ్' } },
  { id: 'banking', color: '#2DCB97', label: { en: 'Banking Fraud', hi: 'बैंकिंग ठगी', te: 'బ్యాంకింగ్ మోసం' } },
  { id: 'job', color: '#E8C547', label: { en: 'Fake Jobs', hi: 'नकली नौकरी', te: 'నకిలీ ఉద్యోగాలు' } },
  { id: 'investment', color: '#4CC9F0', label: { en: 'Investment Scams', hi: 'निवेश ठगी', te: 'పెట్టుబడి మోసాలు' } },
  { id: 'arrest', color: '#F472B6', label: { en: 'Digital Arrest', hi: 'डिजिटल अरेस्ट', te: 'డిజిటల్ అరెస్ట్' } },
  { id: 'shopping', color: '#FB7185', label: { en: 'Online Shopping Fraud', hi: 'ऑनलाइन शॉपिंग ठगी', te: 'ఆన్‌లైన్ షాపింగ్ మోసం' } },
  { id: 'general', color: '#94A3B8', label: { en: 'General Discussion', hi: 'सामान्य चर्चा', te: 'సాధారణ చర్చ' } },
]

export const CATEGORY_IDS = POST_CATEGORIES.map((c) => c.id)

const BY_ID = Object.fromEntries(POST_CATEGORIES.map((c) => [c.id, c]))

export const categoryById = (id) => BY_ID[id] ?? BY_ID.general

/** Maps an awareness-library topic onto the category a post would use. */
export const TOPIC_TO_CATEGORY = {
  phishing: 'phishing',
  upi: 'upi',
  otp: 'otp',
  job: 'job',
  bank: 'banking',
  investment: 'investment',
  social: 'general',
  lottery: 'general',
  support: 'general',
}
