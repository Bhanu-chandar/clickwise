/**
 * The awareness library. Each entry is fully translated; `example` stays in the
 * language such messages actually arrive in so it can be run through the analyzer.
 */
export const SCAM_TOPICS = [
  {
    id: 'phishing',
    icon: 'Fish',
    tone: 'danger',
    title: { en: 'Phishing attacks', hi: 'फ़िशिंग हमले', te: 'ఫిషింగ్ దాడులు' },
    summary: {
      en: 'A message that imitates an organisation you trust and sends you to a fake login page.',
      hi: 'एक संदेश जो आपकी भरोसेमंद संस्था की नकल करता है और नकली लॉगिन पेज पर भेजता है।',
      te: 'మీరు నమ్మే సంస్థను అనుకరించి నకిలీ లాగిన్ పేజీకి పంపే సందేశం.',
    },
    how: {
      en: 'The attacker copies a bank or brand page pixel for pixel and hosts it on a domain that reads almost right — sbi-kyc-verify.xyz instead of onlinesbi.sbi. The message supplies a reason to hurry: a pending KYC, a blocked account, an expiring reward. Whatever you type into that page is captured instantly, and many fake pages also ask for the OTP so the attacker can complete a transfer while you are still on the screen.',
      hi: 'हमलावर बैंक या ब्रांड का पेज हूबहू कॉपी करके उसे ऐसे डोमेन पर रखता है जो लगभग सही लगे — onlinesbi.sbi की जगह sbi-kyc-verify.xyz। संदेश जल्दी करने का कारण देता है: बाकी KYC, ब्लॉक खाता, या खत्म होने वाला इनाम। उस पेज पर आप जो भी टाइप करते हैं वह तुरंत चोरी हो जाता है, और कई नकली पेज OTP भी माँगते हैं जिससे हमलावर आपके स्क्रीन पर रहते ही पैसे भेज सके।',
      te: 'దాడి చేసేవాడు బ్యాంకు లేదా బ్రాండు పేజీని అచ్చుగుద్దినట్టు కాపీ చేసి, దాదాపు సరైనదిగా కనిపించే డొమైన్‌లో ఉంచుతాడు — onlinesbi.sbi కి బదులు sbi-kyc-verify.xyz. సందేశం తొందరపడటానికి ఒక కారణం ఇస్తుంది: పెండింగ్ KYC, బ్లాక్ అయిన ఖాతా, ముగిసిపోతున్న రివార్డు. ఆ పేజీలో మీరు టైప్ చేసినవన్నీ తక్షణమే దొంగిలించబడతాయి; చాలా నకిలీ పేజీలు OTP కూడా అడుగుతాయి, మీరు స్క్రీన్‌పై ఉన్నప్పుడే బదిలీ పూర్తి చేయడానికి.',
    },
    signs: {
      en: [
        'The link domain is not the organisation’s real website',
        '“Dear Customer” instead of your name',
        'A deadline measured in hours',
        'The page asks for your PIN, password and OTP together',
      ],
      hi: [
        'लिंक का डोमेन संस्था की असली वेबसाइट नहीं है',
        'आपके नाम की जगह "प्रिय ग्राहक"',
        'घंटों में तय की गई समय-सीमा',
        'पेज एक साथ आपका PIN, पासवर्ड और OTP माँगता है',
      ],
      te: [
        'లింక్ డొమైన్ సంస్థ అసలు వెబ్‌సైట్ కాదు',
        'మీ పేరుకు బదులు "ప్రియమైన కస్టమర్"',
        'గంటల్లో నిర్ణయించిన గడువు',
        'పేజీ మీ PIN, పాస్‌వర్డ్, OTP ఒకేసారి అడుగుతుంది',
      ],
    },
    prevent: {
      en: [
        'Never reach a bank through a link — open the app you installed yourself',
        'Read the domain immediately before the first slash; ignore the rest',
        'Treat any page that wants a PIN and an OTP together as fraudulent',
        'If you entered details, change the password and call the bank at once',
      ],
      hi: [
        'बैंक तक लिंक से कभी न पहुँचें — खुद इंस्टॉल किया ऐप खोलें',
        'पहली स्लैश से ठीक पहले का डोमेन पढ़ें; बाकी को अनदेखा करें',
        'जो पेज PIN और OTP एक साथ माँगे, उसे ठगी मानें',
        'जानकारी दे दी हो तो पासवर्ड बदलें और तुरंत बैंक को कॉल करें',
      ],
      te: [
        'బ్యాంకును లింక్ ద్వారా ఎప్పుడూ చేరకండి — మీరే ఇన్‌స్టాల్ చేసిన యాప్ తెరవండి',
        'మొదటి స్లాష్‌కు ముందున్న డొమైన్ చదవండి; మిగిలినది పట్టించుకోవద్దు',
        'PIN, OTP ఒకేసారి అడిగే పేజీని మోసంగా భావించండి',
        'వివరాలు ఇచ్చి ఉంటే పాస్‌వర్డ్ మార్చి వెంటనే బ్యాంకుకు కాల్ చేయండి',
      ],
    },
    example:
      'Dear Customer, your account access is suspended due to incomplete KYC. Verify now at http://hdfc-secure-verify.top/login to restore your netbanking within 24 hours.',
  },
  {
    id: 'upi',
    icon: 'QrCode',
    tone: 'danger',
    title: { en: 'UPI payment scams', hi: 'UPI भुगतान ठगी', te: 'UPI చెల్లింపు మోసాలు' },
    summary: {
      en: 'The one rule that stops almost all of them: receiving money never needs your PIN.',
      hi: 'एक नियम जो इनमें से लगभग सब रोक देता है: पैसे लेने के लिए PIN की ज़रूरत कभी नहीं होती।',
      te: 'వీటిలో దాదాపు అన్నింటినీ ఆపే ఒకే నియమం: డబ్బు స్వీకరించడానికి PIN ఎప్పుడూ అవసరం లేదు.',
    },
    how: {
      en: 'UPI has a “collect request” feature: anyone can ask your app for money, and the notification looks almost identical to a credit. The scammer poses as a buyer on a resale app, says they have already sent an advance, and tells you to approve the request and enter your PIN “to receive” it. The moment you do, money leaves your account. The QR variant works the same way — scanning a code can only authorise a payment out, never a credit in.',
      hi: 'UPI में "कलेक्ट रिक्वेस्ट" सुविधा है: कोई भी आपके ऐप से पैसे माँग सकता है, और सूचना लगभग पैसे आने जैसी दिखती है। ठग खुद को रीसेल ऐप पर खरीदार बताता है, कहता है कि एडवांस भेज दिया है, और कहता है कि अनुरोध स्वीकार करें और "पैसे लेने के लिए" PIN डालें। जैसे ही आप करते हैं, पैसे खाते से निकल जाते हैं। QR वाला तरीका भी वैसा ही है — कोड स्कैन करना केवल भुगतान भेजने की अनुमति देता है, पैसे लेने की कभी नहीं।',
      te: 'UPI లో "కలెక్ట్ రిక్వెస్ట్" సౌకర్యం ఉంది: ఎవరైనా మీ యాప్‌ను డబ్బు అడగవచ్చు, ఆ నోటిఫికేషన్ డబ్బు జమ అయినట్టే కనిపిస్తుంది. మోసగాడు రీసేల్ యాప్‌లో కొనుగోలుదారుడిగా నటించి, అడ్వాన్స్ పంపానని చెప్పి, "డబ్బు స్వీకరించడానికి" అభ్యర్థన ఆమోదించి PIN వేయమంటాడు. మీరు అలా చేసిన క్షణం డబ్బు మీ ఖాతా నుంచి వెళ్లిపోతుంది. QR పద్ధతీ అదే — కోడ్ స్కాన్ చేయడం డబ్బు పంపడానికే అనుమతిస్తుంది, జమ చేయడానికి ఎప్పటికీ కాదు.',
    },
    signs: {
      en: [
        'You are asked to enter your UPI PIN to “receive” money',
        'A buyer sends a collect request instead of a payment',
        'You are told to scan a QR code to get a refund',
        'The buyer is in a rush and will not meet in person',
      ],
      hi: [
        'पैसे "पाने" के लिए UPI PIN डालने को कहा जाता है',
        'खरीदार भुगतान के बजाय कलेक्ट अनुरोध भेजता है',
        'रिफ़ंड पाने के लिए QR स्कैन करने को कहा जाता है',
        'खरीदार जल्दी में है और आमने-सामने मिलने से बचता है',
      ],
      te: [
        'డబ్బు "స్వీకరించడానికి" UPI PIN వేయమని అడుగుతారు',
        'కొనుగోలుదారుడు చెల్లింపుకు బదులు కలెక్ట్ అభ్యర్థన పంపుతాడు',
        'రీఫండ్ పొందడానికి QR స్కాన్ చేయమని చెబుతారు',
        'కొనుగోలుదారుడు తొందరలో ఉంటాడు, ముఖాముఖి కలవడు',
      ],
    },
    prevent: {
      en: [
        'Enter your UPI PIN only when you intend to send money',
        'Check your bank balance, not the chat, to confirm a credit',
        'Reject every collect request you did not initiate',
        'Prefer cash or in-person payment for resale deals',
      ],
      hi: [
        'UPI PIN केवल तब डालें जब आप पैसे भेजना चाहते हैं',
        'पैसे आने की पुष्टि चैट से नहीं, बैंक बैलेंस से करें',
        'जो कलेक्ट अनुरोध आपने शुरू नहीं किया, उसे अस्वीकार करें',
        'रीसेल सौदों में नकद या आमने-सामने भुगतान चुनें',
      ],
      te: [
        'డబ్బు పంపాలనుకున్నప్పుడే UPI PIN వేయండి',
        'జమ అయిందో లేదో చాట్‌లో కాదు, బ్యాంకు బ్యాలెన్స్‌లో చూడండి',
        'మీరు మొదలుపెట్టని ప్రతి కలెక్ట్ అభ్యర్థనను తిరస్కరించండి',
        'రీసేల్ లావాదేవీలకు నగదు లేదా ముఖాముఖి చెల్లింపు ఎంచుకోండి',
      ],
    },
    example:
      'Sir I have sent Rs 8,500 advance for the sofa on GPay. Please approve the request and enter your UPI PIN to receive the money, or scan this QR code to confirm. I am travelling in one hour.',
  },
  {
    id: 'otp',
    icon: 'KeyRound',
    tone: 'danger',
    title: { en: 'OTP fraud', hi: 'OTP ठगी', te: 'OTP మోసం' },
    summary: {
      en: 'The OTP is the last lock on your money. Nobody legitimate ever needs it.',
      hi: 'OTP आपके पैसे का आख़िरी ताला है। किसी भी वैध व्यक्ति को यह कभी नहीं चाहिए।',
      te: 'OTP మీ డబ్బుపై చివరి తాళం. చట్టబద్ధమైన ఎవరికీ అది ఎప్పుడూ అవసరం లేదు.',
    },
    how: {
      en: 'The attacker already has your card or account number — often from a leak, a form you filled, or an earlier phishing page. The only missing piece is the OTP. So they call with a story that makes sharing it sound routine: a refund to process, a delivery to confirm, a reward to release, a bank officer verifying your identity. Some read out the first digits of your own card to prove they are genuine. The OTP text itself warns you not to share it; the call is designed to talk over that warning.',
      hi: 'हमलावर के पास आपका कार्ड या खाता नंबर पहले से होता है — किसी लीक, भरे गए फ़ॉर्म या पहले की फ़िशिंग से। बस OTP बाकी होता है। इसलिए वे ऐसी कहानी के साथ कॉल करते हैं जिससे OTP बताना सामान्य लगे: रिफ़ंड करना है, डिलीवरी पुष्टि करनी है, इनाम जारी करना है, या बैंक अधिकारी पहचान जाँच रहा है। कुछ लोग आपके कार्ड के शुरुआती अंक बताकर असली होने का भरोसा दिलाते हैं। OTP संदेश खुद चेतावनी देता है कि साझा न करें; कॉल उसी चेतावनी को दबाने के लिए बनाई जाती है।',
      te: 'దాడి చేసేవాడి దగ్గర మీ కార్డు లేదా ఖాతా నంబరు ఇప్పటికే ఉంటుంది — ఏదో లీక్, మీరు నింపిన ఫారం లేదా ముందటి ఫిషింగ్ పేజీ నుంచి. మిగిలింది OTP ఒక్కటే. అందుకే OTP పంచుకోవడం సాధారణంగా అనిపించే కథతో కాల్ చేస్తారు: రీఫండ్ ప్రాసెస్ చేయాలి, డెలివరీ ధృవీకరించాలి, బహుమతి విడుదల చేయాలి, లేదా బ్యాంకు అధికారి గుర్తింపు తనిఖీ చేస్తున్నాడు. కొందరు మీ కార్డు మొదటి అంకెలు చెప్పి నిజమైనవారని నమ్మిస్తారు. OTP సందేశమే పంచుకోవద్దని హెచ్చరిస్తుంది; ఆ హెచ్చరికను కప్పిపుచ్చడానికే కాల్ రూపొందించబడుతుంది.',
    },
    signs: {
      en: [
        'Anyone at all asking you to read out an OTP',
        'A caller who already knows part of your card number',
        'An OTP arriving for a transaction you did not start',
        'Pressure not to disconnect the call',
      ],
      hi: [
        'कोई भी व्यक्ति जो OTP बोलकर बताने को कहे',
        'कॉल करने वाला जो आपके कार्ड के कुछ अंक पहले से जानता है',
        'ऐसा OTP आना जिस लेन-देन को आपने शुरू नहीं किया',
        'कॉल न काटने का दबाव',
      ],
      te: [
        'OTP చదివి చెప్పమని అడిగే ఎవరైనా',
        'మీ కార్డు నంబరులో కొంత భాగం ఇప్పటికే తెలిసిన కాలర్',
        'మీరు మొదలుపెట్టని లావాదేవీకి OTP రావడం',
        'కాల్ కట్ చేయవద్దన్న ఒత్తిడి',
      ],
    },
    prevent: {
      en: [
        'Decide once, permanently: you never say an OTP out loud to anyone',
        'Read what the OTP message is actually authorising before you use it',
        'Hang up and call the number printed on your own card',
        'If an unexpected OTP arrives, block the card immediately',
      ],
      hi: [
        'एक बार हमेशा के लिए तय करें: OTP कभी किसी को बोलकर नहीं बताएँगे',
        'OTP का उपयोग करने से पहले पढ़ें कि वह किस चीज़ की अनुमति दे रहा है',
        'कॉल काटें और अपने कार्ड पर छपे नंबर पर कॉल करें',
        'अनपेक्षित OTP आए तो कार्ड तुरंत ब्लॉक कराएँ',
      ],
      te: [
        'ఒకేసారి శాశ్వతంగా నిర్ణయించుకోండి: OTP ను ఎవరికీ నోటితో చెప్పను',
        'OTP వాడే ముందు అది ఏమి ఆమోదిస్తోందో చదవండి',
        'కాల్ కట్ చేసి మీ కార్డుపై ముద్రించిన నంబరుకు కాల్ చేయండి',
        'ఊహించని OTP వస్తే కార్డును వెంటనే బ్లాక్ చేయించండి',
      ],
    },
    example:
      'Madam I am calling from the bank verification department. Your debit card ending 4412 is being upgraded. Please confirm the 6 digit code sent to your mobile and do not disconnect the call.',
  },
  {
    id: 'job',
    icon: 'Briefcase',
    tone: 'caution',
    title: { en: 'Fake job offers', hi: 'नकली नौकरी प्रस्ताव', te: 'నకిలీ ఉద్యోగ ఆఫర్‌లు' },
    summary: {
      en: 'An unsolicited job that pays well, needs no interview, and charges a fee.',
      hi: 'बिना मांगे आया प्रस्ताव जो अच्छी कमाई देता है, इंटरव्यू नहीं माँगता, पर शुल्क माँगता है।',
      te: 'అడగకుండానే వచ్చిన ఉద్యోగం — మంచి జీతం, ఇంటర్వ్యూ లేదు, కానీ రుసుము అడుగుతుంది.',
    },
    how: {
      en: 'The offer arrives on WhatsApp or Telegram with no application behind it. First comes a registration, training or security fee. In the task variant you are paid small amounts for rating hotels or liking videos — real money, deliberately — until you trust the system enough to put in a large “investment task”. That deposit is where the scam collects, and the account freezes the moment you try to withdraw.',
      hi: 'प्रस्ताव WhatsApp या Telegram पर आता है, जबकि आपने कहीं आवेदन ही नहीं किया। पहले रजिस्ट्रेशन, ट्रेनिंग या सिक्योरिटी शुल्क माँगा जाता है। टास्क वाले रूप में आपको होटल रेटिंग या वीडियो लाइक करने के छोटे भुगतान मिलते हैं — जान-बूझकर असली पैसे — जब तक आप भरोसा करके बड़ा "निवेश टास्क" न भर दें। ठगी वहीं कमाई करती है, और निकासी की कोशिश पर खाता फ़्रीज़ हो जाता है।',
      te: 'మీరు దరఖాస్తు చేయకపోయినా ఆఫర్ WhatsApp లేదా Telegram లో వస్తుంది. మొదట రిజిస్ట్రేషన్, శిక్షణ లేదా సెక్యూరిటీ రుసుము అడుగుతారు. టాస్క్ రూపంలో హోటళ్లకు రేటింగ్ ఇవ్వడం, వీడియోలు లైక్ చేయడం కోసం చిన్న మొత్తాలు చెల్లిస్తారు — ఉద్దేశపూర్వకంగా నిజమైన డబ్బు — మీరు నమ్మి పెద్ద "పెట్టుబడి టాస్క్" పెట్టేదాకా. ఆ డిపాజిట్ వద్దే మోసం వసూలు చేస్తుంది, విత్‌డ్రా చేయబోతే ఖాతా స్తంభిస్తుంది.',
    },
    signs: {
      en: [
        'You never applied for the role',
        'A fee is required before you can start',
        'Daily earnings are quoted in the first message',
        'Everything happens in a Telegram or WhatsApp group',
      ],
      hi: [
        'आपने इस पद के लिए आवेदन ही नहीं किया',
        'शुरू करने से पहले शुल्क माँगा जाता है',
        'पहले ही संदेश में रोज़ की कमाई बताई जाती है',
        'सब कुछ Telegram या WhatsApp ग्रुप में होता है',
      ],
      te: [
        'ఆ ఉద్యోగానికి మీరు ఎప్పుడూ దరఖాస్తు చేయలేదు',
        'ప్రారంభించే ముందే రుసుము అడుగుతారు',
        'మొదటి సందేశంలోనే రోజువారీ సంపాదన చెబుతారు',
        'అంతా Telegram లేదా WhatsApp గ్రూపులోనే జరుగుతుంది',
      ],
    },
    prevent: {
      en: [
        'No genuine employer charges you to be hired',
        'Verify the company on its own careers page and call its listed number',
        'Treat small early payouts as bait, not proof',
        'Never deposit your own money into a “task” account',
      ],
      hi: [
        'कोई असली नियोक्ता नौकरी देने के लिए पैसे नहीं लेता',
        'कंपनी को उसके करियर पेज पर जाँचें और वहाँ दिए नंबर पर कॉल करें',
        'शुरुआती छोटे भुगतान को सबूत न मानें, वह लालच है',
        'किसी "टास्क" खाते में अपना पैसा कभी न जमा करें',
      ],
      te: [
        'నిజమైన యజమాని ఉద్యోగం ఇవ్వడానికి డబ్బు వసూలు చేయడు',
        'కంపెనీని దాని కెరీర్స్ పేజీలో ధృవీకరించి, అక్కడ ఇచ్చిన నంబరుకు కాల్ చేయండి',
        'ప్రారంభ చిన్న చెల్లింపులను రుజువుగా కాదు, ఎరగా చూడండి',
        '"టాస్క్" ఖాతాలో మీ సొంత డబ్బు ఎప్పుడూ జమ చేయవద్దు',
      ],
    },
    example:
      'Congratulations, you are shortlisted for a part time work from home job. Earn Rs 3000 per day, no interview, direct joining. Pay Rs 499 refundable registration fee and join our telegram group to receive your offer letter.',
  },
  {
    id: 'lottery',
    icon: 'Gift',
    tone: 'caution',
    title: { en: 'Lottery and prize scams', hi: 'लॉटरी और इनाम ठगी', te: 'లాటరీ, బహుమతి మోసాలు' },
    summary: {
      en: 'You cannot win a draw you never entered — and no real prize charges a release fee.',
      hi: 'जिस ड्रॉ में आपने भाग नहीं लिया उसे आप जीत नहीं सकते — और असली इनाम कोई शुल्क नहीं माँगता।',
      te: 'మీరు పాల్గొననే డ్రాను గెలవలేరు — నిజమైన బహుమతి విడుదల రుసుము అడగదు.',
    },
    how: {
      en: 'A message announces a large win in a draw with a familiar name — a TV show, a telecom operator, a shopping festival. To release the prize you must pay a processing fee, a GST amount or a courier charge, and send identity documents “for verification”. Each payment is followed by one more requirement. The documents are reused later to open accounts or apply for loans in your name.',
      hi: 'संदेश किसी जाने-पहचाने नाम के ड्रॉ में बड़ी जीत की घोषणा करता है — कोई टीवी शो, टेलीकॉम कंपनी या शॉपिंग फ़ेस्टिवल। इनाम जारी कराने के लिए प्रोसेसिंग शुल्क, GST या कूरियर चार्ज देना होता है और "सत्यापन के लिए" पहचान दस्तावेज़ भेजने होते हैं। हर भुगतान के बाद एक और शर्त आ जाती है। दस्तावेज़ों का उपयोग बाद में आपके नाम से खाते खोलने या ऋण लेने में होता है।',
      te: 'తెలిసిన పేరున్న డ్రాలో పెద్ద మొత్తం గెలిచారని సందేశం ప్రకటిస్తుంది — ఏదో టీవీ షో, టెలికాం సంస్థ లేదా షాపింగ్ ఫెస్టివల్. బహుమతి విడుదల కోసం ప్రాసెసింగ్ ఫీజు, GST లేదా కొరియర్ ఛార్జీ చెల్లించాలి, "ధృవీకరణ కోసం" గుర్తింపు పత్రాలు పంపాలి. ప్రతి చెల్లింపు తర్వాత మరో షరతు వస్తుంది. ఆ పత్రాలు తర్వాత మీ పేరుతో ఖాతాలు తెరవడానికి లేదా రుణాలు తీసుకోవడానికి వాడతారు.',
    },
    signs: {
      en: [
        'A prize from a competition you never entered',
        'A fee, tax or charge demanded before the payout',
        'A request for Aadhaar, PAN or bank details',
        'A mobile number rather than an official helpline',
      ],
      hi: [
        'ऐसी प्रतियोगिता का इनाम जिसमें आपने भाग नहीं लिया',
        'भुगतान से पहले शुल्क, टैक्स या चार्ज की मांग',
        'आधार, PAN या बैंक जानकारी की मांग',
        'आधिकारिक हेल्पलाइन के बजाय एक मोबाइल नंबर',
      ],
      te: [
        'మీరు పాల్గొనని పోటీ నుంచి బహుమతి',
        'చెల్లింపు ముందు రుసుము, పన్ను లేదా ఛార్జీ డిమాండ్',
        'ఆధార్, PAN లేదా బ్యాంకు వివరాల కోరిక',
        'అధికారిక హెల్ప్‌లైన్‌కు బదులు ఒక మొబైల్ నంబరు',
      ],
    },
    prevent: {
      en: [
        'Accept as a rule that unentered draws cannot be won',
        'Never pay to receive money',
        'Do not send identity documents to an unverified number',
        'Report and delete; do not negotiate out of curiosity',
      ],
      hi: [
        'नियम मान लें: जिस ड्रॉ में भाग नहीं लिया, वह जीता नहीं जा सकता',
        'पैसे पाने के लिए कभी पैसे न दें',
        'अपुष्ट नंबर पर पहचान दस्तावेज़ न भेजें',
        'रिपोर्ट करें और मिटाएँ; जिज्ञासा में बातचीत न करें',
      ],
      te: [
        'పాల్గొనని డ్రాలు గెలవలేమని నియమంగా అంగీకరించండి',
        'డబ్బు పొందడానికి డబ్బు ఎప్పుడూ చెల్లించవద్దు',
        'ధృవీకరించని నంబరుకు గుర్తింపు పత్రాలు పంపవద్దు',
        'నివేదించి తొలగించండి; ఉత్సుకతతో సంభాషించవద్దు',
      ],
    },
    example:
      'Dear Winner, your number has won Rs 25,00,000 in the KBC Lucky Draw. Pay a processing fee of Rs 4,999 and send your Aadhaar number and bank account details to claim within 24 hours. Call 9876543210.',
  },
  {
    id: 'bank',
    icon: 'Landmark',
    tone: 'danger',
    title: { en: 'Banking impersonation', hi: 'बैंक की नकल', te: 'బ్యాంకు పేరుతో నటన' },
    summary: {
      en: 'Someone claiming to be your bank, borrowing an authority they do not have.',
      hi: 'कोई आपके बैंक का होने का दावा करता है और ऐसा अधिकार दिखाता है जो उसके पास नहीं है।',
      te: 'మీ బ్యాంకు నుంచి అని చెప్పుకుంటూ, తమకు లేని అధికారాన్ని అరువు తెచ్చుకునే వ్యక్తి.',
    },
    how: {
      en: 'The call or message carries everything that reads as official: a bank name, an employee ID, a reference number, sometimes a spoofed caller ID that matches a real helpline. The request is always one of a short list — confirm your card number, re-do your KYC, approve a reversal, install a “secure banking” app. Real banks initiate none of these over a call, and none of their staff can ask for a credential.',
      hi: 'कॉल या संदेश में आधिकारिक लगने वाली हर चीज़ होती है: बैंक का नाम, कर्मचारी आईडी, रेफरेंस नंबर, और कभी-कभी असली हेल्पलाइन जैसा दिखने वाला नकली कॉलर आईडी। मांग हमेशा कुछ गिनी-चुनी बातों में से होती है — कार्ड नंबर पुष्टि करें, KYC दोबारा करें, रिवर्सल मंज़ूर करें, या "सुरक्षित बैंकिंग" ऐप इंस्टॉल करें। असली बैंक इनमें से कुछ भी कॉल पर शुरू नहीं करता, और उसका कोई कर्मचारी गोपनीय जानकारी नहीं माँग सकता।',
      te: 'ఆ కాల్ లేదా సందేశంలో అధికారికంగా అనిపించే అన్నీ ఉంటాయి: బ్యాంకు పేరు, ఉద్యోగి ఐడీ, రిఫరెన్స్ నంబరు, కొన్నిసార్లు నిజమైన హెల్ప్‌లైన్‌లా కనిపించే నకిలీ కాలర్ ఐడీ. కోరిక ఎప్పుడూ కొన్నింటిలో ఒకటే — కార్డు నంబరు ధృవీకరించండి, KYC మళ్లీ చేయండి, రివర్సల్ ఆమోదించండి, లేదా "సురక్షిత బ్యాంకింగ్" యాప్ ఇన్‌స్టాల్ చేయండి. నిజమైన బ్యాంకు వీటిలో ఏదీ కాల్ ద్వారా మొదలుపెట్టదు, దాని ఉద్యోగి ఎవరూ రహస్య సమాచారం అడగలేరు.',
    },
    signs: {
      en: [
        'An inbound call asking you to confirm card or account details',
        'An employee ID offered as proof of identity',
        'Instruction to install an app so support can “help”',
        'Warnings that your account closes if you hang up',
      ],
      hi: [
        'आई हुई कॉल जो कार्ड या खाता जानकारी की पुष्टि माँगे',
        'पहचान के सबूत के तौर पर कर्मचारी आईडी बताना',
        'सपोर्ट "मदद" कर सके, इसके लिए ऐप इंस्टॉल कराना',
        'कॉल काटने पर खाता बंद होने की चेतावनी',
      ],
      te: [
        'కార్డు లేదా ఖాతా వివరాలు ధృవీకరించమని వచ్చే కాల్',
        'గుర్తింపు రుజువుగా ఉద్యోగి ఐడీ చెప్పడం',
        'సపోర్టు "సహాయం" చేయడానికి యాప్ ఇన్‌స్టాల్ చేయించడం',
        'కాల్ కట్ చేస్తే ఖాతా మూసివేయబడుతుందన్న హెచ్చరికలు',
      ],
    },
    prevent: {
      en: [
        'End the call and dial the number on the back of your card',
        'Remember that a bank already has your account details',
        'Never install an app on someone else’s instruction',
        'Enable transaction alerts and read them',
      ],
      hi: [
        'कॉल काटें और कार्ड के पीछे छपे नंबर पर कॉल करें',
        'याद रखें कि बैंक के पास आपके खाते की जानकारी पहले से है',
        'किसी के कहने पर कोई ऐप कभी इंस्टॉल न करें',
        'लेन-देन अलर्ट चालू रखें और उन्हें पढ़ें',
      ],
      te: [
        'కాల్ ముగించి, కార్డు వెనుక ఉన్న నంబరుకు డయల్ చేయండి',
        'బ్యాంకు దగ్గర మీ ఖాతా వివరాలు ఇప్పటికే ఉన్నాయని గుర్తుంచుకోండి',
        'ఇతరుల సూచనపై ఏ యాప్ ఎప్పుడూ ఇన్‌స్టాల్ చేయవద్దు',
        'లావాదేవీ అలర్ట్‌లు ఆన్ చేసి వాటిని చదవండి',
      ],
    },
    example:
      'This is an important message from your bank security team. Your debit card has been temporarily restricted. Confirm your 16 digit card number and CVV to reactivate, or your account will be suspended today.',
  },
  {
    id: 'support',
    icon: 'Headset',
    tone: 'danger',
    title: { en: 'Fake customer care numbers', hi: 'नकली कस्टमर केयर नंबर', te: 'నకిలీ కస్టమర్ కేర్ నంబర్లు' },
    summary: {
      en: 'You call them. That is what makes this one so effective.',
      hi: 'कॉल आप करते हैं। इसीलिए यह ठगी इतनी कारगर है।',
      te: 'కాల్ మీరే చేస్తారు. అదే ఈ మోసాన్ని అంత ప్రభావవంతం చేస్తుంది.',
    },
    how: {
      en: 'Fraudsters plant numbers where a worried person will look: search results, map listings, app-store reviews, replies under a company’s social media post. Because you dialled, your guard is down. The “executive” then walks you through installing a remote-access app so they can “check the issue”, and from there they watch your screen, read your OTPs and operate your banking app while you hold the phone.',
      hi: 'ठग नंबर वहाँ डालते हैं जहाँ परेशान व्यक्ति देखेगा: सर्च नतीजे, मैप लिस्टिंग, ऐप स्टोर रिव्यू, कंपनी की सोशल मीडिया पोस्ट के नीचे जवाब। चूँकि कॉल आपने की है, आपका बचाव ढीला हो जाता है। फिर "एग्ज़ीक्यूटिव" आपसे रिमोट एक्सेस ऐप इंस्टॉल कराता है ताकि "समस्या देख सके", और वहीं से वह आपकी स्क्रीन देखता है, OTP पढ़ता है और आपके फ़ोन पर ही बैंकिंग ऐप चलाता है।',
      te: 'ఆందోళనలో ఉన్న వ్యక్తి ఎక్కడ చూస్తాడో అక్కడే మోసగాళ్లు నంబర్లు నాటుతారు: సెర్చ్ ఫలితాలు, మ్యాప్ లిస్టింగులు, యాప్ స్టోర్ రివ్యూలు, కంపెనీ సోషల్ మీడియా పోస్టు కింద రిప్లైలు. మీరే కాల్ చేశారు కాబట్టి మీ అప్రమత్తత తగ్గుతుంది. తర్వాత "ఎగ్జిక్యూటివ్" "సమస్య చూడటానికి" రిమోట్ యాక్సెస్ యాప్ ఇన్‌స్టాల్ చేయిస్తాడు; అక్కడి నుంచి మీ స్క్రీన్ చూస్తూ, మీ OTP లు చదువుతూ, మీ ఫోన్‌లోనే బ్యాంకింగ్ యాప్ నడిపిస్తాడు.',
    },
    signs: {
      en: [
        'The number came from a search result, not the official app',
        'You are asked to install AnyDesk, TeamViewer or similar',
        'A small “verification” payment is requested',
        'The agent insists you stay on the line throughout',
      ],
      hi: [
        'नंबर आधिकारिक ऐप से नहीं, सर्च नतीजे से मिला',
        'AnyDesk, TeamViewer या वैसा ऐप इंस्टॉल कराने को कहा जाता है',
        'छोटा "सत्यापन" भुगतान माँगा जाता है',
        'एजेंट पूरे समय कॉल पर बने रहने की ज़िद करता है',
      ],
      te: [
        'నంబరు అధికారిక యాప్ నుంచి కాదు, సెర్చ్ ఫలితం నుంచి వచ్చింది',
        'AnyDesk, TeamViewer లేదా అలాంటి యాప్ ఇన్‌స్టాల్ చేయమని అడుగుతారు',
        'చిన్న "ధృవీకరణ" చెల్లింపు కోరుతారు',
        'మొత్తం సమయం లైన్‌లోనే ఉండాలని ఏజెంట్ పట్టుబడతాడు',
      ],
    },
    prevent: {
      en: [
        'Get support numbers only from inside the official app or your card',
        'Never install a screen-sharing app for a support call',
        'No genuine support asks for a payment to process a refund',
        'If a screen-share happened, disconnect the internet and call your bank',
      ],
      hi: [
        'सपोर्ट नंबर केवल आधिकारिक ऐप या कार्ड से लें',
        'सपोर्ट कॉल के लिए स्क्रीन शेयरिंग ऐप कभी इंस्टॉल न करें',
        'असली सपोर्ट रिफ़ंड के लिए भुगतान नहीं माँगता',
        'स्क्रीन शेयर हो गया हो तो इंटरनेट बंद करें और बैंक को कॉल करें',
      ],
      te: [
        'సపోర్టు నంబర్లను అధికారిక యాప్ లోపల నుంచి లేదా మీ కార్డు నుంచే తీసుకోండి',
        'సపోర్టు కాల్ కోసం స్క్రీన్ షేరింగ్ యాప్ ఎప్పుడూ ఇన్‌స్టాల్ చేయవద్దు',
        'నిజమైన సపోర్టు రీఫండ్ ప్రాసెస్ చేయడానికి చెల్లింపు అడగదు',
        'స్క్రీన్ షేర్ జరిగితే ఇంటర్నెట్ ఆఫ్ చేసి బ్యాంకుకు కాల్ చేయండి',
      ],
    },
    example:
      'Hello, Paytm customer care here regarding your failed refund of Rs 1,890. Please install AnyDesk and share the 9 digit code, then enter your UPI PIN when I tell you. Do not disconnect the call.',
  },
  {
    id: 'investment',
    icon: 'TrendingUp',
    tone: 'caution',
    title: { en: 'Investment scams', hi: 'निवेश ठगी', te: 'పెట్టుబడి మోసాలు' },
    summary: {
      en: 'Guaranteed returns do not exist. The guarantee is the warning sign.',
      hi: 'गारंटीड रिटर्न जैसा कुछ नहीं होता। गारंटी ही चेतावनी है।',
      te: 'హామీతో కూడిన రాబడి అనేది ఉండదు. ఆ హామీయే హెచ్చరిక.',
    },
    how: {
      en: 'You are added to a group where members post screenshots of profits all day. A “mentor” gives free tips that appear to work, because the group controls the numbers it shows. The platform is an app or website built by the scammers: your dashboard rises convincingly, small withdrawals are honoured to prove it is real, and then a large deposit is encouraged. Withdrawal after that requires a tax, a fee, an upgrade — each one a further payment.',
      hi: 'आपको ऐसे ग्रुप में जोड़ा जाता है जहाँ लोग दिन भर मुनाफ़े के स्क्रीनशॉट डालते हैं। एक "मेंटर" मुफ़्त टिप्स देता है जो काम करती दिखती हैं, क्योंकि जो आँकड़े दिखते हैं उन्हीं पर ग्रुप का नियंत्रण है। प्लेटफ़ॉर्म ठगों का बनाया ऐप या वेबसाइट होता है: आपका डैशबोर्ड भरोसेमंद ढंग से बढ़ता है, छोटी निकासी मंज़ूर कर दी जाती है ताकि असली लगे, और फिर बड़ी रकम जमा कराई जाती है। उसके बाद निकासी के लिए टैक्स, शुल्क, अपग्रेड — हर बार एक और भुगतान।',
      te: 'సభ్యులు రోజంతా లాభాల స్క్రీన్‌షాట్లు పోస్ట్ చేసే గ్రూపులో మిమ్మల్ని చేరుస్తారు. ఒక "మెంటర్" ఉచిత టిప్స్ ఇస్తాడు, అవి పనిచేస్తున్నట్టే కనిపిస్తాయి — ఎందుకంటే కనిపించే సంఖ్యలపై నియంత్రణ ఆ గ్రూపుదే. ప్లాట్‌ఫాం మోసగాళ్లు కట్టిన యాప్ లేదా వెబ్‌సైట్: మీ డాష్‌బోర్డు నమ్మదగినట్టుగా పెరుగుతుంది, నిజమని నిరూపించడానికి చిన్న విత్‌డ్రాలు ఇస్తారు, తర్వాత పెద్ద డిపాజిట్‌కు ప్రోత్సహిస్తారు. ఆ తర్వాత విత్‌డ్రా కోసం పన్ను, రుసుము, అప్‌గ్రేడ్ — ప్రతిదీ మరో చెల్లింపు.',
    },
    signs: {
      en: [
        'Fixed or guaranteed percentage returns',
        'Profit screenshots as the main evidence',
        'A trading app you downloaded from a link, not a store',
        'Withdrawals that require a payment first',
      ],
      hi: [
        'निश्चित या गारंटीड प्रतिशत रिटर्न',
        'मुख्य सबूत के तौर पर मुनाफ़े के स्क्रीनशॉट',
        'स्टोर से नहीं, लिंक से डाउनलोड किया ट्रेडिंग ऐप',
        'निकासी के लिए पहले भुगतान की शर्त',
      ],
      te: [
        'స్థిర లేదా హామీతో కూడిన శాతం రాబడి',
        'ప్రధాన ఆధారంగా లాభాల స్క్రీన్‌షాట్లు',
        'స్టోర్ నుంచి కాదు, లింక్ నుంచి డౌన్‌లోడ్ చేసిన ట్రేడింగ్ యాప్',
        'విత్‌డ్రా కోసం ముందుగా చెల్లింపు షరతు',
      ],
    },
    prevent: {
      en: [
        'Check the intermediary on the SEBI register before paying anything',
        'Invest only through an app you found in an official app store',
        'Leave groups that add you without asking',
        'Accept that a withdrawal fee means the money is already gone',
      ],
      hi: [
        'कोई भुगतान करने से पहले मध्यस्थ को SEBI रजिस्टर में जाँचें',
        'निवेश केवल आधिकारिक ऐप स्टोर से मिले ऐप से करें',
        'बिना पूछे जोड़ने वाले ग्रुप छोड़ दें',
        'मान लें कि निकासी शुल्क का मतलब पैसा जा चुका है',
      ],
      te: [
        'ఏదైనా చెల్లించే ముందు మధ్యవర్తిని SEBI రిజిస్టర్‌లో తనిఖీ చేయండి',
        'అధికారిక యాప్ స్టోర్‌లో దొరికిన యాప్ ద్వారానే పెట్టుబడి పెట్టండి',
        'అడగకుండా చేర్చిన గ్రూపులను వదిలేయండి',
        'విత్‌డ్రా రుసుము అంటే డబ్బు ఇప్పటికే పోయిందని అంగీకరించండి',
      ],
    },
    example:
      'Join our VIP trading group for guaranteed 30% monthly returns, risk free. Double your money in 60 days. Limited seats, deposit minimum Rs 10,000 today to activate your plan.',
  },
  {
    id: 'social',
    icon: 'Users',
    tone: 'caution',
    title: { en: 'Social engineering', hi: 'सोशल इंजीनियरिंग', te: 'సోషల్ ఇంజినీరింగ్' },
    summary: {
      en: 'The technique behind all of the above: managing your emotions, not your device.',
      hi: 'ऊपर दी हर ठगी के पीछे की तकनीक: आपके डिवाइस को नहीं, आपकी भावनाओं को नियंत्रित करना।',
      te: 'పైవన్నింటి వెనుక ఉన్న పద్ధతి: మీ పరికరాన్ని కాదు, మీ భావోద్వేగాలను నియంత్రించడం.',
    },
    how: {
      en: 'Social engineering works on four levers: authority (a police officer, a bank official), urgency (a deadline), fear (an FIR, a blocked account) and familiarity (a relative’s hacked account asking for money). The “digital arrest” scam stacks all four — a video call, a uniform, an accusation, and instructions to stay on the line and transfer money to clear your name. None of it requires technical skill, which is why it works on careful people too.',
      hi: 'सोशल इंजीनियरिंग चार लीवर पर चलती है: अधिकार (पुलिस अधिकारी, बैंक अधिकारी), जल्दबाज़ी (समय-सीमा), डर (FIR, ब्लॉक खाता) और परिचय (हैक हुए रिश्तेदार के खाते से पैसे की मांग)। "डिजिटल अरेस्ट" ठगी चारों को एक साथ लगाती है — वीडियो कॉल, वर्दी, आरोप, और कॉल पर बने रहकर नाम साफ़ कराने के लिए पैसे भेजने के निर्देश। इसमें कोई तकनीकी कौशल नहीं चाहिए, इसीलिए यह सतर्क लोगों पर भी काम कर जाती है।',
      te: 'సోషల్ ఇంజినీరింగ్ నాలుగు మీటలపై పనిచేస్తుంది: అధికారం (పోలీసు అధికారి, బ్యాంకు అధికారి), తొందర (గడువు), భయం (FIR, బ్లాక్ అయిన ఖాతా), పరిచయం (హ్యాక్ అయిన బంధువు ఖాతా నుంచి డబ్బు అడగడం). "డిజిటల్ అరెస్ట్" మోసం ఈ నాలుగింటినీ కలిపి వాడుతుంది — వీడియో కాల్, యూనిఫాం, ఆరోపణ, లైన్‌లోనే ఉండి పేరు క్లియర్ చేసుకోవడానికి డబ్బు పంపాలన్న ఆదేశాలు. దీనికి సాంకేతిక నైపుణ్యం అవసరం లేదు, అందుకే జాగ్రత్తగా ఉండేవారిపైనా పనిచేస్తుంది.',
    },
    signs: {
      en: [
        'You are told not to discuss this with anyone',
        'An official accusation delivered over a video or WhatsApp call',
        'A known contact asking for money in unusual language',
        'Any instruction that must be followed right now',
      ],
      hi: [
        'कहा जाता है कि इस बारे में किसी से बात न करें',
        'वीडियो या WhatsApp कॉल पर आधिकारिक आरोप',
        'जाना-पहचाना संपर्क असामान्य भाषा में पैसे माँगे',
        'कोई भी निर्देश जिसे अभी ही मानना ज़रूरी बताया जाए',
      ],
      te: [
        'ఈ విషయం ఎవరితోనూ చర్చించవద్దని చెబుతారు',
        'వీడియో లేదా WhatsApp కాల్‌లో అధికారిక ఆరోపణ',
        'తెలిసిన వ్యక్తి అసాధారణ భాషలో డబ్బు అడగడం',
        'ఇప్పుడే పాటించాలని చెప్పే ఏ ఆదేశమైనా',
      ],
    },
    prevent: {
      en: [
        'Break the isolation — tell one person before you act',
        'No Indian agency arrests, fines or investigates over a video call',
        'Call a relative back on their saved number before sending money',
        'Make “I will call you back” your default answer to pressure',
      ],
      hi: [
        'अकेलापन तोड़ें — कुछ करने से पहले एक व्यक्ति को बताएँ',
        'भारत की कोई एजेंसी वीडियो कॉल पर गिरफ़्तारी, जुर्माना या जाँच नहीं करती',
        'पैसे भेजने से पहले रिश्तेदार को उनके सेव नंबर पर कॉल करें',
        'दबाव का आपका डिफ़ॉल्ट जवाब हो: "मैं वापस कॉल करता हूँ"',
      ],
      te: [
        'ఒంటరితనాన్ని బ్రేక్ చేయండి — చర్య తీసుకునే ముందు ఒకరికి చెప్పండి',
        'భారతదేశంలో ఏ సంస్థా వీడియో కాల్‌లో అరెస్టు, జరిమానా లేదా విచారణ చేయదు',
        'డబ్బు పంపే ముందు బంధువుకు వారి సేవ్ చేసిన నంబరుకు కాల్ చేయండి',
        'ఒత్తిడికి మీ డిఫాల్ట్ జవాబు "నేను తిరిగి కాల్ చేస్తాను" అయి ఉండాలి',
      ],
    },
    example:
      'This is an urgent notice from the Cyber Crime Cell. A parcel in your name contains narcotics and an FIR is being filed. Do not inform anyone. Stay on this video call and transfer the verification amount immediately to avoid arrest.',
  },
]
