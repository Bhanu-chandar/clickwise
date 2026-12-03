/**
 * Sanitised versions of message patterns widely reported in India.
 * Bodies stay in the language they typically arrive in; labels are translated.
 */
export const SAMPLES = [
  {
    id: 'kyc',
    label: { en: 'Bank KYC phishing', hi: 'बैंक KYC फ़िशिंग', te: 'బ్యాంకు KYC ఫిషింగ్' },
    body:
      'Dear Customer, your SBI account will be blocked today as your KYC is pending. Complete verification immediately at http://sbi-kyc-verify.xyz/update and share the OTP sent to your registered mobile. - SBI Security Team',
  },
  {
    id: 'upi',
    label: { en: 'UPI collect-request trap', hi: 'UPI कलेक्ट अनुरोध जाल', te: 'UPI కలెక్ట్ అభ్యర్థన ఉరి' },
    body:
      'Sir I am interested in buying your sofa on OLX. I have sent Rs 8,500 advance through GPay. Please approve the request and enter your UPI PIN to receive the money. Also scan this QR code to confirm. Urgent, I am travelling in 1 hour.',
  },
  {
    id: 'job',
    label: { en: 'Fake work-from-home job', hi: 'नकली घर-से-काम नौकरी', te: 'నకిలీ ఇంటి నుంచి పని ఉద్యోగం' },
    body:
      'CONGRATULATIONS!! You are shortlisted for a part time job. WORK FROM HOME and EARN Rs 3000 per day. No interview, direct joining. Just rate hotels and earn. Join our telegram group bit.ly/jb9x2 and pay Rs 499 refundable registration fee to receive your offer letter. Limited seats, hurry!!!',
  },
  {
    id: 'lottery',
    label: { en: 'Lottery and prize scam', hi: 'लॉटरी और इनाम ठगी', te: 'లాటరీ, బహుమతి మోసం' },
    body:
      'Dear Winner, your mobile number has won Rs 25,00,000 in the KBC Lucky Draw 2024. To claim your prize money, pay a processing fee of Rs 4,999 and send your Aadhaar card number and bank account details. Call our customer care 9876543210 within 24 hours or the prize will expire.',
  },
  {
    id: 'parcel',
    label: { en: 'Courier and customs scam', hi: 'कूरियर और कस्टम ठगी', te: 'కొరియర్, కస్టమ్స్ మోసం' },
    body:
      'Your FedEx parcel is held at customs due to incomplete address. Pay a clearance fee of Rs 250 within 12 hours to avoid return. Update delivery details here: fedex-india-delivery.top/track',
  },
  {
    id: 'support',
    label: { en: 'Fake customer care', hi: 'नकली कस्टमर केयर', te: 'నకిలీ కస్టమర్ కేర్' },
    body:
      'Hello, I am calling from Paytm customer care regarding your failed refund of Rs 1,890. To process the refund please install AnyDesk from the Play Store and share the 9 digit code with me, then enter your UPI PIN when I tell you. Do not disconnect the call.',
  },
  {
    id: 'offer',
    label: { en: 'Reward bait, no link yet', hi: 'इनाम का लालच, अभी लिंक नहीं', te: 'బహుమతి ఎరా, ఇంకా లింక్ లేదు' },
    body:
      'Dear Customer, congratulations! You have been selected for an exclusive Flipkart anniversary reward. Reply YES to this message to know your gift.',
  },
  {
    id: 'legit',
    label: { en: 'A genuine message', hi: 'एक असली संदेश', te: 'నిజమైన సందేశం' },
    body:
      'Your Amazon order 402-9918734 has been shipped and is expected to arrive on Thursday 21 Nov. You can follow the shipment from the Orders section of the Amazon app.',
  },
]
