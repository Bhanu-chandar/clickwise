/**
 * ClickWise rule catalogue.
 *
 * Every rule is a transparent, inspectable pattern — nothing here is a black box.
 * Human-readable titles and explanations live in src/i18n/translations.js keyed by
 * rule id, so the same finding can be explained in English, Hindi or Telugu.
 *
 * weight    contribution to the raw risk total (see engine/detectionEngine.js)
 * critical  a single match is enough to make the message High Risk
 * category  used to group findings and to pick safe-action advice
 */

export const CATEGORIES = {
  pressure: { id: 'pressure', accent: 'caution' },
  credentials: { id: 'credentials', accent: 'danger' },
  money: { id: 'money', accent: 'danger' },
  link: { id: 'link', accent: 'caution' },
  identity: { id: 'identity', accent: 'caution' },
  bait: { id: 'bait', accent: 'caution' },
  access: { id: 'access', accent: 'danger' },
  style: { id: 'style', accent: 'caution' },
}

/** Shorthand for a case-insensitive global pattern. */
const p = (source) => new RegExp(source, 'gi')

export const RULES = [
  /* ----------------------------------------------------------- credentials */
  {
    id: 'otpRequest',
    category: 'credentials',
    weight: 55,
    critical: true,
    patterns: [
      p('\\bshare\\s+(?:the\\s+|your\\s+|me\\s+)?(?:otp|o\\.t\\.p|code|pin)\\b'),
      p('\\b(?:tell|send|give|forward|provide|confirm|verify)\\s+(?:me\\s+)?(?:the\\s+|your\\s+)?(?:otp|one[\\s-]?time\\s+password|verification\\s+code|security\\s+code)\\b'),
      p('\\botp\\s*(?:is|:|-)?\\s*(?:required|needed|awaited|पर|$)'),
      p('\\b(?:otp|one[\\s-]?time\\s+password)\\b(?=[^.?!]{0,60}\\b(?:share|send|tell|give|provide|confirm)\\b)'),
      p('\\b6\\s*digit\\s+(?:code|otp|number)\\b'),
    ],
  },
  {
    id: 'credentials',
    category: 'credentials',
    weight: 52,
    critical: true,
    patterns: [
      p('\\b(?:atm\\s+pin|upi\\s+pin|mpin|m-pin|card\\s+pin|debit\\s+card\\s+number|credit\\s+card\\s+number|cvv|card\\s+expiry)\\b'),
      p('\\b(?:net\\s?banking|internet\\s+banking|account)\\s+(?:user\\s?id|username|password|credentials|login)\\b'),
      p('\\b(?:enter|confirm|update|verify|submit)\\s+(?:your\\s+)?(?:16\\s*digit\\s+)?(?:card|account|debit|credit)\\s+(?:number|details|detail)\\b'),
      p('\\b(?:full\\s+)?(?:aadhaar|aadhar|adhaar)\\s*(?:card\\s*)?(?:number|no\\.?|details)?\\b'),
      p('\\bpan\\s+card\\s+(?:number|details|no\\.?)\\b'),
    ],
  },
  {
    id: 'kycUpdate',
    category: 'credentials',
    weight: 34,
    patterns: [
      p('\\bkyc\\b(?:[^.?!]{0,40}\\b(?:update|updat\\w+|pending|expire\\w*|incomplete|verify|verification|re-?submit)\\b)?'),
      p('\\b(?:re-?)?verify\\s+your\\s+(?:account|identity|profile|bank\\s+account)\\b'),
      p('\\bvideo\\s+kyc\\b'),
    ],
  },

  /* ---------------------------------------------------------------- access */
  {
    id: 'remoteAccess',
    category: 'access',
    weight: 50,
    critical: true,
    patterns: [
      p('\\b(?:any\\s?desk|team\\s?viewer|quick\\s?support|screen\\s?connect|rust\\s?desk|ammyy)\\b'),
      p('\\b(?:share|mirror|cast)\\s+your\\s+screen\\b'),
      p('\\bscreen\\s+shar(?:e|ing)\\b'),
      p('\\bgive\\s+(?:me\\s+)?(?:remote\\s+)?access\\s+to\\s+your\\s+(?:phone|mobile|device|laptop|computer)\\b'),
    ],
  },
  {
    id: 'apkInstall',
    category: 'access',
    weight: 44,
    patterns: [
      p('\\b(?:install|download|sideload)\\s+(?:this\\s+|the\\s+|our\\s+)?(?:apk|app|application|file)\\b'),
      p('\\.apk\\b'),
      p('\\benable\\s+(?:unknown\\s+sources|install\\s+from\\s+unknown)\\b'),
      p('\\b(?:allow|grant)\\s+(?:all\\s+)?permissions\\b'),
    ],
  },

  /* ----------------------------------------------------------------- money */
  {
    id: 'upiCollect',
    category: 'money',
    weight: 46,
    critical: true,
    patterns: [
      p('\\b(?:approve|accept|authorise|authorize|complete)\\s+(?:the\\s+|this\\s+|my\\s+)?(?:upi\\s+)?(?:collect\\s+)?request\\b'),
      p('\\b(?:scan|open)\\s+(?:this\\s+|the\\s+|attached\\s+)?qr(?:\\s*code)?\\b'),
      p('\\benter\\s+(?:your\\s+)?upi\\s+pin\\b'),
      p('\\b(?:gpay|google\\s?pay|phone\\s?pe|paytm|bhim|upi)\\b(?=[^.?!]{0,60}\\b(?:request|pin|approve|scan|receive|refund)\\b)'),
      p('\\bpayment\\s+request\\s+(?:of|for)\\s*(?:rs\\.?|₹|inr)'),
    ],
  },
  {
    id: 'paymentPressure',
    category: 'money',
    weight: 38,
    patterns: [
      p('\\b(?:pay|transfer|deposit|remit|send)\\s+(?:\\w+\\s+){0,2}?(?:rs\\.?|₹|inr)\\s?[\\d,]+'),
      p('\\b(?:minimum|initial)\\s+(?:deposit|investment|amount|payment)\\b'),
      p('\\b(?:pay|transfer|deposit|remit)\\s+(?:the\\s+|a\\s+)?(?:verification|security|clearance|processing|activation|refundable)\\s+(?:amount|fee|fees|charge|charges|deposit)\\b'),
      p('\\b(?:registration|processing|security|activation|delivery|customs|clearance|handling|convenience|gst|service)\\s+(?:fee|fees|charge|charges|amount|deposit)\\b'),
      p('\\brefundable\\s+(?:deposit|amount|fee)\\b'),
      p('\\b(?:pay|paid)\\s+(?:now|immediately|within)\\b'),
      p('\\b(?:small|nominal|token)\\s+(?:amount|fee|payment)\\b'),
    ],
  },
  {
    id: 'refundBait',
    category: 'money',
    weight: 30,
    patterns: [
      p('\\b(?:eligible|approved|selected)\\s+for\\s+(?:a\\s+)?(?:refund|cashback|reimbursement|tax\\s+refund)\\b'),
      p('\\b(?:income\\s+tax|it)\\s+refund\\b'),
      p('\\brefund\\s+(?:of|amount|credited|pending|failed)\\b'),
      p('\\bclaim\\s+your\\s+(?:refund|cashback|money|amount)\\b'),
    ],
  },
  {
    id: 'investment',
    category: 'money',
    weight: 36,
    patterns: [
      p('\\b(?:guaranteed|assured|fixed|risk[\\s-]?free)\\s+(?:returns?|profits?|income|daily\\s+profit)\\b'),
      p('\\bdouble\\s+your\\s+(?:money|investment|capital)\\b'),
      p('\\b\\d{2,4}\\s?%\\s*(?:returns?|profit|monthly|daily|guaranteed)\\b'),
      p('\\b(?:join|add(?:ed)?\\s+to)\\s+(?:our\\s+|this\\s+|the\\s+)?(?:vip\\s+|premium\\s+)?(?:telegram|whatsapp)\\s+(?:group|channel)\\b'),
      p('\\b(?:crypto|bitcoin|forex|trading)\\s+(?:plan|scheme|tips|signals|opportunity)\\b'),
    ],
  },

  /* ------------------------------------------------------------- pressure */
  {
    id: 'urgency',
    category: 'pressure',
    weight: 26,
    patterns: [
      p('\\b(?:urgent|urgently|immediately|right\\s+now|at\\s+once|asap|without\\s+delay)\\b'),
      p('\\bwithin\\s+\\d+\\s*(?:minutes?|mins?|hours?|hrs?|days?)\\b'),
      p('\\b(?:last|final)\\s+(?:chance|warning|reminder|notice|opportunity)\\b'),
      p('\\b(?:expire|expires|expiring|expired|valid\\s+(?:only\\s+)?(?:till|until|for))\\b'),
      p('\\b(?:today\\s+only|hurry|act\\s+fast|don\'?t\\s+delay)\\b'),
      p('\\blimited\\s+(?:time|seats|slots|offer|period|stock)\\b'),
    ],
  },
  {
    id: 'threat',
    category: 'pressure',
    weight: 40,
    patterns: [
      p('\\b(?:will\\s+be|has\\s+been|is)\\s+(?:blocked|block|suspended|deactivated|frozen|closed|terminated|disconnected)\\b'),
      p('\\b(?:legal\\s+action|court\\s+notice|arrest\\s+warrant|fir|police\\s+(?:case|complaint)|non[\\s-]?bailable)\\b'),
      p('\\b(?:parcel|courier|consignment|package)\\s+(?:is\\s+)?(?:seized|detained|held|contains?\\s+(?:drugs|narcotics|illegal))\\b'),
      p('\\b(?:electricity|power)\\s+(?:will\\s+be\\s+)?(?:disconnect\\w*|cut)\\b'),
      p('\\byour\\s+(?:account|sim|card|number)\\s+will\\s+be\\b'),
      p('\\b(?:digital\\s+arrest|cbi|narcotics|customs)\\s+(?:officer|department|case)\\b'),
    ],
  },
  {
    id: 'isolation',
    category: 'pressure',
    weight: 38,
    patterns: [
      p('\\b(?:do\\s*n[o\\u2019\']?t|never|dont)\\s+(?:inform|tell|discuss|share\\s+this\\s+with|involve)\\s+(?:anyone|anybody|family|police|your\\s+family)\\b'),
      p('\\b(?:keep|treat)\\s+this\\s+(?:strictly\\s+)?confidential\\b'),
      p('\\b(?:stay|remain)\\s+on\\s+(?:this\\s+|the\\s+)?(?:video\\s+)?(?:call|line)\\b'),
      p('\\bdo\\s*n[o\\u2019\']?t\\s+(?:disconnect|cut|end|hang\\s+up)\\b'),
    ],
  },

  /* ----------------------------------------------------------------- bait */
  {
    id: 'fakeReward',
    category: 'bait',
    weight: 34,
    patterns: [
      p('\\b(?:you\\s+(?:have\\s+)?(?:won|win|are\\s+the\\s+winner)|congratulations?)\\b'),
      p('\\b(?:lottery|lucky\\s+(?:draw|winner|customer)|jackpot|bumper\\s+prize|mega\\s+offer)\\b'),
      p('\\b(?:free|complimentary)\\s+(?:gift|iphone|recharge|data|laptop|car|voucher|coupon)\\b'),
      p('\\b(?:rs\\.?|₹|inr)\\s?[\\d,.]+\\s*(?:lakh|lakhs|crore|crores)\\b'),
      p('\\b(?:prize|reward|bonus)\\s+(?:money|amount|of)\\b'),
      p('\\byou\\s+(?:have\\s+been\\s+)?(?:selected|shortlisted|chosen)\\b'),
    ],
  },
  {
    id: 'jobOffer',
    category: 'bait',
    weight: 30,
    patterns: [
      p('\\b(?:work|job)\\s+from\\s+home\\b'),
      p('\\b(?:earn|income\\s+of)\\s+(?:up\\s+to\\s+)?(?:rs\\.?|₹|inr)?\\s?[\\d,]+\\s*(?:\\/\\-)?\\s*(?:per\\s+)?(?:day|daily|week|month|hour)\\b'),
      p('\\b(?:part[\\s-]?time|daily\\s+payout)\\s+(?:job|work|task|opportunity)\\b'),
      p('\\b(?:no\\s+interview|no\\s+experience|direct\\s+joining|instant\\s+joining)\\b'),
      p('\\b(?:like|rate|review)\\s+(?:these\\s+|our\\s+)?(?:videos?|products?|hotels?)\\s+(?:and|to)\\s+earn\\b'),
      p('\\boffer\\s+letter\\b'),
    ],
  },
  {
    id: 'clickBait',
    category: 'bait',
    weight: 18,
    patterns: [
      p('\\bclick\\s+(?:here|this|below|the\\s+link|on\\s+(?:this|the)\\s+link)\\b'),
      p('\\b(?:open|visit|tap)\\s+(?:this|the\\s+below|below)\\s+link\\b'),
      p('\\bto\\s+(?:claim|activate|unblock|continue|proceed),?\\s+(?:click|visit|open|login)\\b'),
    ],
  },

  /* ------------------------------------------------------------- identity */
  {
    id: 'impersonationBank',
    category: 'identity',
    weight: 28,
    patterns: [
      p('\\b(?:sbi|state\\s+bank|hdfc|icici|axis\\s+bank|kotak|punjab\\s+national|pnb|bank\\s+of\\s+baroda|canara|yes\\s+bank|idfc|rbi|reserve\\s+bank)\\b'),
      p('\\b(?:bank|banking)\\s+(?:security|verification|support|helpdesk)\\s+(?:team|department|desk)\\b'),
      p('\\bcalling\\s+from\\s+(?:your\\s+)?bank\\b'),
    ],
  },
  {
    id: 'impersonationGov',
    category: 'identity',
    weight: 30,
    patterns: [
      p('\\b(?:income\\s+tax\\s+department|it\\s+department|gst\\s+department|epfo|uidai|traffic\\s+police|e-?challan|regional\\s+transport)\\b'),
      p('\\b(?:govt|government)\\s+(?:of\\s+india\\s+)?(?:scheme|subsidy|yojana|portal)\\b'),
      p('\\b(?:pm|pradhan\\s+mantri)\\s+\\w+\\s+yojana\\b'),
    ],
  },
  {
    id: 'impersonationBrand',
    category: 'identity',
    weight: 24,
    patterns: [
      p('\\b(?:amazon|flipkart|myntra|meesho|jio|airtel|vodafone|vi|bsnl|netflix|whatsapp|instagram|facebook|google|microsoft|apple)\\b(?=[^.?!]{0,70}\\b(?:verify|suspend\\w*|block\\w*|expire\\w*|prize|offer|reward|kyc|update|won)\\b)'),
      p('\\b(?:blue\\s+tick|verified\\s+badge)\\s+(?:application|request|approval)\\b'),
    ],
  },
  {
    id: 'fakeSupportNumber',
    category: 'identity',
    weight: 26,
    patterns: [
      p('\\b(?:call|contact|whatsapp|dial)\\s+(?:us\\s+(?:on|at)\\s+|(?:on|at)\\s+)?(?:\\+?91[\\s-]?)?[6-9]\\d{9}\\b'),
      p('\\b(?:customer\\s+care|helpline|toll\\s*free|support)\\s+(?:number|no\\.?|:)?\\s*(?:\\+?91[\\s-]?)?[6-9]\\d{9}\\b'),
      p('\\b(?:call|contact)\\s+(?:our\\s+)?(?:customer\\s+care|helpline|executive|officer)\\b'),
    ],
  },
  {
    id: 'genericGreeting',
    category: 'identity',
    weight: 12,
    patterns: [
      p('\\b(?:dear\\s+(?:customer|user|sir\\s*\\/?\\s*madam|member|subscriber|account\\s+holder|beneficiary|candidate|winner))\\b'),
      p('\\bdear\\s+(?:valued\\s+)?client\\b'),
    ],
  },
  {
    id: 'parcel',
    category: 'identity',
    weight: 22,
    patterns: [
      p('\\b(?:parcel|package|shipment|consignment|courier|delivery)\\b(?=[^.?!]{0,70}\\b(?:pending|hold|held|address|reschedul\\w*|fee|customs|confirm|failed|attempt)\\b)'),
      p('\\b(?:fedex|dhl|blue\\s?dart|india\\s+post|dtdc|delhivery)\\b'),
      p('\\bdelivery\\s+(?:attempt\\s+)?fail\\w*\\b'),
    ],
  },
]

/* --------------------------------------------------------------------------
 * Link analysis — URLs get their own pass so each one can be explained.
 * ------------------------------------------------------------------------ */

export const URL_PATTERN =
  /\b(?:https?:\/\/|www\.)[^\s<>"'()]+|\b(?:bit\.ly|t\.co|is\.gd|v\.gd|rb\.gy|cutt\.ly|ow\.ly|t\.ly|goo\.gl|tiny\.cc|surl\.li|clck\.ru|wa\.link|linktr\.ee|shorturl\.at|rebrand\.ly)(?:\/[^\s<>"'()]*)?|\b[a-z0-9][a-z0-9-]{0,62}(?:\.[a-z0-9-]{1,63})+\.(?:com|net|org|in|co|io|xyz|top|info|online|site|link|club|shop|live|icu|buzz|rest|cfd|app|me|ru|tk|ml|ga|cf|gq|biz|pro|vip|win|work|website|store|digital|page|fun|cc|su|sbs|bond|monster|quest)\b(?:\/[^\s<>"'()]*)?/gi

export const SHORTENERS = [
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'is.gd', 'cutt.ly', 'rb.gy', 'rebrand.ly',
  'shorturl.at', 'tiny.cc', 'ow.ly', 'bl.ink', 'short.io', 'urlis.net', 'v.gd', 't.ly',
  'linktr.ee', 'bitly.com', 'surl.li', 'clck.ru', 'wa.link',
]

/** TLDs that are cheap, heavily abused, and rare for genuine Indian institutions. */
export const RISKY_TLDS = [
  'xyz', 'top', 'icu', 'buzz', 'cfd', 'rest', 'club', 'online', 'site', 'link', 'live',
  'tk', 'ml', 'ga', 'cf', 'gq', 'ru', 'su', 'win', 'vip', 'sbs', 'bond', 'monster', 'quest',
  'work', 'fun', 'cc', 'shop',
]

/** Brands and institutions commonly spoofed in Indian scam messages. */
export const SPOOFED_BRANDS = [
  'sbi', 'statebank', 'hdfc', 'icici', 'axis', 'kotak', 'pnb', 'bob', 'canara', 'rbi',
  'paytm', 'phonepe', 'gpay', 'googlepay', 'bhim', 'npci', 'upi',
  'amazon', 'flipkart', 'myntra', 'meesho', 'jio', 'airtel', 'netflix', 'irctc',
  'incometax', 'epfo', 'uidai', 'aadhaar', 'cowin', 'digilocker', 'nsdl',
  'whatsapp', 'instagram', 'facebook', 'google', 'microsoft', 'apple', 'paypal',
]

/** Hosts we accept as genuine so a legitimate message is not punished. */
export const TRUSTED_HOSTS = [
  'onlinesbi.sbi', 'sbi.co.in', 'hdfcbank.com', 'icicibank.com', 'axisbank.com',
  'kotak.com', 'pnbindia.in', 'bankofbaroda.in', 'canarabank.com', 'rbi.org.in',
  'npci.org.in', 'paytm.com', 'phonepe.com', 'pay.google.com', 'bhimupi.org.in',
  'amazon.in', 'amazon.com', 'flipkart.com', 'myntra.com', 'irctc.co.in',
  'incometax.gov.in', 'epfindia.gov.in', 'uidai.gov.in', 'digilocker.gov.in',
  'india.gov.in', 'cybercrime.gov.in', 'whatsapp.com', 'google.com', 'apple.com',
  'microsoft.com', 'netflix.com', 'jio.com', 'airtel.in',
]
