/** Ten questions, fully translated. `answer` is the index of the correct option. */
export const QUIZ = [
  {
    id: 'q1',
    topic: 'otp',
    answer: 2,
    q: {
      en: 'A caller says they are from your bank and needs the OTP on your phone to reverse a wrong charge. What do you do?',
      hi: 'कॉल करने वाला कहता है कि वह आपके बैंक से है और ग़लत चार्ज वापस करने के लिए आपके फ़ोन का OTP चाहिए। आप क्या करेंगे?',
      te: 'కాలర్ తాను మీ బ్యాంకు నుంచి అని చెప్పి, తప్పు ఛార్జీ వెనక్కి తీసుకురావడానికి మీ ఫోన్‌లోని OTP కావాలంటాడు. మీరు ఏం చేస్తారు?',
    },
    options: {
      en: [
        'Share it — a reversal cannot be processed without it',
        'Share only the last three digits to stay safe',
        'Refuse, hang up, and call the number on your card',
        'Ask for their employee ID first, then share it',
      ],
      hi: [
        'बता दें — इसके बिना रिवर्सल नहीं हो सकता',
        'सुरक्षित रहने के लिए केवल आख़िरी तीन अंक बताएँ',
        'मना करें, कॉल काटें, और कार्ड पर छपे नंबर पर कॉल करें',
        'पहले उनकी कर्मचारी आईडी पूछें, फिर बता दें',
      ],
      te: [
        'చెప్పేయాలి — అది లేకుండా రివర్సల్ జరగదు',
        'సురక్షితంగా ఉండటానికి చివరి మూడు అంకెలు మాత్రమే చెప్పాలి',
        'నిరాకరించి, కాల్ కట్ చేసి, కార్డుపై ఉన్న నంబరుకు కాల్ చేయాలి',
        'ముందు వారి ఉద్యోగి ఐడీ అడిగి, తర్వాత చెప్పాలి',
      ],
    },
    why: {
      en: 'No bank process needs an OTP read out to a human. An employee ID proves nothing — it cannot be checked. Partial digits still help an attacker who has the rest. The only safe move is to end the call and dial the number printed on your own card.',
      hi: 'बैंक की किसी प्रक्रिया में OTP किसी व्यक्ति को बोलकर बताने की ज़रूरत नहीं होती। कर्मचारी आईडी कुछ साबित नहीं करती — उसे जाँचा नहीं जा सकता। कुछ अंक बताना भी उस हमलावर की मदद करता है जिसके पास बाकी अंक हैं। सुरक्षित तरीका यही है कि कॉल काटें और अपने कार्ड पर छपे नंबर पर कॉल करें।',
      te: 'OTP ను ఒక వ్యక్తికి చదివి చెప్పాల్సిన బ్యాంకు ప్రక్రియ ఏదీ లేదు. ఉద్యోగి ఐడీ ఏదీ రుజువు చేయదు — దానిని తనిఖీ చేయలేం. కొన్ని అంకెలు చెప్పినా, మిగిలినవి తెలిసిన దాడిదారుడికి అది సహాయమే. సురక్షితమైన మార్గం ఒక్కటే — కాల్ ముగించి, మీ కార్డుపై ముద్రించిన నంబరుకు కాల్ చేయడం.',
    },
  },
  {
    id: 'q2',
    topic: 'upi',
    answer: 1,
    q: {
      en: 'A buyer on a resale app says they have sent you an advance and asks you to enter your UPI PIN to receive it. What is actually happening?',
      hi: 'रीसेल ऐप पर एक खरीदार कहता है कि उसने एडवांस भेज दिया है और उसे पाने के लिए UPI PIN डालने को कहता है। असल में क्या हो रहा है?',
      te: 'రీసేల్ యాప్‌లో ఒక కొనుగోలుదారుడు అడ్వాన్స్ పంపానని చెప్పి, దాన్ని స్వీకరించడానికి UPI PIN వేయమంటాడు. నిజంగా ఏం జరుగుతోంది?',
    },
    options: {
      en: [
        'The PIN confirms your identity so the credit can land',
        'The PIN would authorise money leaving your account',
        'It is a bank requirement for amounts above Rs 5,000',
        'Nothing happens until you also scan a QR code',
      ],
      hi: [
        'PIN आपकी पहचान की पुष्टि करता है जिससे पैसा आ सके',
        'PIN आपके खाते से पैसे जाने की अनुमति देगा',
        'Rs 5,000 से ऊपर की रकम के लिए यह बैंक की शर्त है',
        'जब तक QR भी स्कैन न करें, कुछ नहीं होता',
      ],
      te: [
        'PIN మీ గుర్తింపును ధృవీకరిస్తుంది, అప్పుడే డబ్బు జమ అవుతుంది',
        'PIN మీ ఖాతా నుంచి డబ్బు వెళ్లడానికి అనుమతి ఇస్తుంది',
        'Rs 5,000 పైబడిన మొత్తాలకు ఇది బ్యాంకు నియమం',
        'QR కూడా స్కాన్ చేసేదాకా ఏదీ జరగదు',
      ],
    },
    why: {
      en: 'A UPI PIN only ever authorises an outgoing payment. Receiving money needs nothing from you at all. This is a collect request dressed up as a credit — approving it sends your money to the “buyer”.',
      hi: 'UPI PIN केवल पैसे भेजने की अनुमति देता है। पैसे लेने के लिए आपकी कोई कार्रवाई नहीं चाहिए। यह कलेक्ट अनुरोध है जिसे पैसे आने जैसा दिखाया गया है — स्वीकार करने पर आपका पैसा "खरीदार" को चला जाता है।',
      te: 'UPI PIN ఎప్పుడూ బయటకు వెళ్లే చెల్లింపునే ఆమోదిస్తుంది. డబ్బు స్వీకరించడానికి మీ నుంచి ఏదీ అవసరం లేదు. ఇది జమ లాగా ముస్తాబు చేసిన కలెక్ట్ అభ్యర్థన — ఆమోదిస్తే మీ డబ్బు "కొనుగోలుదారుడికి" వెళ్తుంది.',
    },
  },
  {
    id: 'q3',
    topic: 'phishing',
    answer: 3,
    q: {
      en: 'Which of these links actually belongs to the real State Bank of India?',
      hi: 'इनमें से कौन सा लिंक असल में भारतीय स्टेट बैंक का है?',
      te: 'వీటిలో ఏ లింక్ నిజంగా స్టేట్ బ్యాంక్ ఆఫ్ ఇండియాకు చెందినది?',
    },
    options: {
      en: ['sbi.online-kyc-verify.xyz', 'secure-sbi.login-update.in', 'www.sbi.account-verify.top', 'onlinesbi.sbi'],
      hi: ['sbi.online-kyc-verify.xyz', 'secure-sbi.login-update.in', 'www.sbi.account-verify.top', 'onlinesbi.sbi'],
      te: ['sbi.online-kyc-verify.xyz', 'secure-sbi.login-update.in', 'www.sbi.account-verify.top', 'onlinesbi.sbi'],
    },
    why: {
      en: 'Read the domain immediately before the first slash. In the first three, “sbi” is only a subdomain or a prefix — the site you would actually reach is online-kyc-verify.xyz, login-update.in and account-verify.top. Only the last one is a real SBI domain.',
      hi: 'पहली स्लैश से ठीक पहले का डोमेन पढ़ें। पहले तीन में "sbi" केवल सबडोमेन या उपसर्ग है — आप असल में online-kyc-verify.xyz, login-update.in और account-verify.top पर पहुँचेंगे। केवल आख़िरी वाला SBI का असली डोमेन है।',
      te: 'మొదటి స్లాష్‌కు ముందున్న డొమైన్ చదవండి. మొదటి మూడింటిలో "sbi" కేవలం సబ్‌డొమైన్ లేదా ఉపసర్గ మాత్రమే — మీరు నిజంగా చేరేది online-kyc-verify.xyz, login-update.in, account-verify.top. చివరిది మాత్రమే SBI అసలు డొమైన్.',
    },
  },
  {
    id: 'q4',
    topic: 'job',
    answer: 0,
    q: {
      en: 'An unsolicited WhatsApp message offers Rs 3,000 a day for rating hotels, after a Rs 499 refundable registration fee. What is the strongest warning sign?',
      hi: 'बिना मांगे आए WhatsApp संदेश में होटल रेटिंग के लिए रोज़ Rs 3,000 का प्रस्ताव है, पहले Rs 499 वापसी-योग्य रजिस्ट्रेशन शुल्क। सबसे मज़बूत चेतावनी संकेत क्या है?',
      te: 'అడగకుండా వచ్చిన WhatsApp సందేశం హోటళ్లకు రేటింగ్ ఇవ్వడానికి రోజుకు Rs 3,000 ఇస్తామంటుంది, ముందు Rs 499 తిరిగి ఇచ్చే రిజిస్ట్రేషన్ ఫీజు. బలమైన హెచ్చరిక సూచన ఏది?',
    },
    options: {
      en: [
        'You are asked to pay before you can start working',
        'The amount is quoted in rupees per day',
        'The message arrived on WhatsApp rather than email',
        'The work sounds repetitive and boring',
      ],
      hi: [
        'काम शुरू करने से पहले आपसे पैसे माँगे जा रहे हैं',
        'रकम रुपये प्रति दिन में बताई गई है',
        'संदेश ईमेल के बजाय WhatsApp पर आया',
        'काम दोहराव वाला और उबाऊ लगता है',
      ],
      te: [
        'పని మొదలుపెట్టే ముందే మీ నుంచి డబ్బు అడుగుతున్నారు',
        'మొత్తాన్ని రోజుకు రూపాయల్లో చెప్పారు',
        'సందేశం ఇమెయిల్‌కు బదులు WhatsApp లో వచ్చింది',
        'పని పునరావృతంగా, బోరుగా అనిపిస్తుంది',
      ],
    },
    why: {
      en: 'The fee is the scam. A genuine employer never charges you to be hired, and “refundable” is simply what makes the first payment feel safe. Everything else in the message is atmosphere.',
      hi: 'शुल्क ही ठगी है। असली नियोक्ता नौकरी देने के लिए पैसे नहीं लेता, और "वापसी-योग्य" शब्द केवल पहले भुगतान को सुरक्षित महसूस कराने के लिए है। संदेश की बाकी बातें माहौल बनाने के लिए हैं।',
      te: 'ఆ రుసుమే మోసం. నిజమైన యజమాని ఉద్యోగం ఇవ్వడానికి డబ్బు వసూలు చేయడు; "తిరిగి ఇస్తాం" అనే మాట మొదటి చెల్లింపును సురక్షితంగా అనిపించేలా చేయడానికే. సందేశంలోని మిగిలినవన్నీ వాతావరణం సృష్టించేవి.',
    },
  },
  {
    id: 'q5',
    topic: 'support',
    answer: 2,
    q: {
      en: 'A support agent asks you to install AnyDesk so they can fix your failed transaction. Why is this dangerous?',
      hi: 'एक सपोर्ट एजेंट कहता है कि असफल लेन-देन ठीक करने के लिए AnyDesk इंस्टॉल करें। यह ख़तरनाक क्यों है?',
      te: 'విఫలమైన లావాదేవీని సరిచేయడానికి AnyDesk ఇన్‌స్టాల్ చేయమని సపోర్టు ఏజెంట్ అడుగుతాడు. ఇది ఎందుకు ప్రమాదకరం?',
    },
    options: {
      en: [
        'It uses a lot of mobile data',
        'It is not available on the Play Store',
        'It lets them see your screen and every OTP that arrives',
        'It will slow your phone down permanently',
      ],
      hi: [
        'यह बहुत मोबाइल डेटा खर्च करता है',
        'यह Play Store पर उपलब्ध नहीं है',
        'यह उन्हें आपकी स्क्रीन और आने वाला हर OTP देखने देता है',
        'यह आपका फ़ोन हमेशा के लिए धीमा कर देगा',
      ],
      te: [
        'ఇది చాలా మొబైల్ డేటా వాడుతుంది',
        'ఇది Play Store లో అందుబాటులో లేదు',
        'ఇది మీ స్క్రీన్‌ను, వచ్చే ప్రతి OTP ను వారికి చూపిస్తుంది',
        'ఇది మీ ఫోన్‌ను శాశ్వతంగా నెమ్మదిగా చేస్తుంది',
      ],
    },
    why: {
      en: 'Remote-access tools are genuine software being misused. Once connected, the caller sees your banking app and reads your OTPs as they arrive — they no longer need to ask you for anything. No real support process requires screen sharing.',
      hi: 'रिमोट एक्सेस टूल असली सॉफ़्टवेयर हैं जिनका दुरुपयोग होता है। जुड़ने के बाद कॉल करने वाला आपका बैंकिंग ऐप देखता है और आने वाले OTP पढ़ लेता है — फिर उसे आपसे कुछ पूछने की ज़रूरत नहीं। किसी असली सपोर्ट प्रक्रिया में स्क्रीन शेयरिंग नहीं चाहिए।',
      te: 'రిమోట్ యాక్సెస్ సాధనాలు నిజమైన సాఫ్ట్‌వేరే, కానీ దుర్వినియోగమవుతాయి. కనెక్ట్ అయ్యాక కాలర్ మీ బ్యాంకింగ్ యాప్ చూస్తాడు, వచ్చే OTP లు చదువుతాడు — అప్పుడు మిమ్మల్ని ఏదీ అడగాల్సిన అవసరం ఉండదు. నిజమైన సపోర్టు ప్రక్రియకు స్క్రీన్ షేరింగ్ అవసరం లేదు.',
    },
  },
  {
    id: 'q6',
    topic: 'phishing',
    answer: 1,
    q: {
      en: 'An SMS says your electricity will be disconnected tonight unless you call a given number. What is the right first step?',
      hi: 'एक SMS कहता है कि दिए गए नंबर पर कॉल न करने पर आज रात बिजली कट जाएगी। पहला सही कदम क्या है?',
      te: 'ఇచ్చిన నంబరుకు కాల్ చేయకపోతే ఈ రాత్రి కరెంటు కట్ అవుతుందని ఒక SMS చెబుతుంది. సరైన మొదటి అడుగు ఏది?',
    },
    options: {
      en: [
        'Call the number immediately to avoid disconnection',
        'Ignore that number and check your bill in the official app or office',
        'Reply STOP to the message',
        'Forward the message to family so they are warned too',
      ],
      hi: [
        'कटौती से बचने के लिए तुरंत उस नंबर पर कॉल करें',
        'उस नंबर को छोड़ें और आधिकारिक ऐप या दफ़्तर में अपना बिल जाँचें',
        'संदेश का जवाब STOP लिखकर दें',
        'संदेश परिवार को फ़ॉरवर्ड करें ताकि वे भी सावधान हों',
      ],
      te: [
        'కట్ అవకుండా ఉండటానికి వెంటనే ఆ నంబరుకు కాల్ చేయాలి',
        'ఆ నంబరును పట్టించుకోకుండా అధికారిక యాప్ లేదా కార్యాలయంలో బిల్లు చూడాలి',
        'సందేశానికి STOP అని బదులివ్వాలి',
        'కుటుంబానికి ఫార్వర్డ్ చేయాలి, వారూ జాగ్రత్తపడతారు',
      ],
    },
    why: {
      en: 'The number in the message is the attack. Replying confirms your number is active, and forwarding spreads the scam. Your actual bill status is visible in the official app or at the board’s office — check there, on a number or app you found yourself.',
      hi: 'संदेश में दिया नंबर ही हमला है। जवाब देने से पता चलता है कि आपका नंबर चालू है, और फ़ॉरवर्ड करने से ठगी फैलती है। आपके बिल की असली स्थिति आधिकारिक ऐप या बोर्ड के दफ़्तर में दिखती है — वहीं जाँचें, उस ऐप या नंबर से जो आपने खुद खोजा।',
      te: 'సందేశంలోని నంబరే దాడి. బదులివ్వడం మీ నంబరు యాక్టివ్ అని నిర్ధారిస్తుంది, ఫార్వర్డ్ చేయడం మోసాన్ని వ్యాపిస్తుంది. మీ బిల్లు అసలు స్థితి అధికారిక యాప్‌లో లేదా బోర్డు కార్యాలయంలో కనిపిస్తుంది — మీరే వెతికిన యాప్ లేదా నంబరు ద్వారా అక్కడే చూడండి.',
    },
  },
  {
    id: 'q7',
    topic: 'investment',
    answer: 3,
    q: {
      en: 'A Telegram group promises a guaranteed 30% monthly return and shows daily profit screenshots. What does the guarantee tell you?',
      hi: 'एक Telegram ग्रुप हर महीने गारंटीड 30% रिटर्न का वादा करता है और रोज़ मुनाफ़े के स्क्रीनशॉट दिखाता है। यह गारंटी क्या बताती है?',
      te: 'ఒక Telegram గ్రూపు నెలకు హామీతో 30% రాబడి వాగ్దానం చేసి, రోజువారీ లాభాల స్క్రీన్‌షాట్లు చూపుతుంది. ఆ హామీ మీకు ఏం చెబుతుంది?',
    },
    options: {
      en: [
        'That the group has an experienced mentor',
        'That the returns are backed by the exchange',
        'That it is risky but potentially profitable',
        'That it is fraudulent — no lawful investment can guarantee returns',
      ],
      hi: [
        'कि ग्रुप में अनुभवी मेंटर है',
        'कि रिटर्न एक्सचेंज द्वारा समर्थित हैं',
        'कि यह जोखिम भरा है पर मुनाफ़ा हो सकता है',
        'कि यह ठगी है — कोई वैध निवेश रिटर्न की गारंटी नहीं दे सकता',
      ],
      te: [
        'ఆ గ్రూపులో అనుభవజ్ఞుడైన మెంటర్ ఉన్నాడని',
        'రాబడికి ఎక్స్ఛేంజ్ హామీ ఇస్తోందని',
        'ప్రమాదకరమైనా లాభం రావచ్చని',
        'ఇది మోసమని — చట్టబద్ధమైన ఏ పెట్టుబడీ రాబడికి హామీ ఇవ్వలేదు',
      ],
    },
    why: {
      en: 'Market returns cannot be guaranteed by anyone, which is why promising them is itself illegal. The screenshots cost nothing to fabricate, and the platform showing your rising balance is built by the same people taking your deposit.',
      hi: 'बाज़ार का रिटर्न कोई गारंटी नहीं कर सकता, इसीलिए ऐसा वादा करना ही अवैध है। स्क्रीनशॉट बनाना मुफ़्त है, और आपका बढ़ता बैलेंस दिखाने वाला प्लेटफ़ॉर्म उन्हीं लोगों का बनाया है जो आपकी जमा राशि ले रहे हैं।',
      te: 'మార్కెట్ రాబడికి ఎవరూ హామీ ఇవ్వలేరు, అందుకే అలా వాగ్దానం చేయడమే చట్టవిరుద్ధం. స్క్రీన్‌షాట్లు తయారు చేయడానికి ఏమీ ఖర్చు కాదు; మీ బ్యాలెన్స్ పెరుగుతున్నట్టు చూపే ప్లాట్‌ఫాం మీ డిపాజిట్ తీసుకుంటున్న వారే కట్టినది.',
    },
  },
  {
    id: 'q8',
    topic: 'social',
    answer: 0,
    q: {
      en: 'A video call from someone in uniform says a parcel in your name contains narcotics, that an FIR is being filed, and that you must not tell anyone. What is the correct response?',
      hi: 'वर्दी पहने व्यक्ति वीडियो कॉल पर कहता है कि आपके नाम के पार्सल में ड्रग्स हैं, FIR दर्ज हो रही है, और आप किसी को न बताएँ। सही प्रतिक्रिया क्या है?',
      te: 'యూనిఫాంలో ఉన్న ఒకరు వీడియో కాల్‌లో — మీ పేరుతో ఉన్న పార్సిల్‌లో డ్రగ్స్ ఉన్నాయని, FIR నమోదవుతోందని, ఎవరికీ చెప్పవద్దని అంటారు. సరైన స్పందన ఏది?',
    },
    options: {
      en: [
        'End the call, tell a family member, and report on 1930 — no Indian agency works this way',
        'Stay on the call and cooperate until the matter is cleared',
        'Pay the verification amount, then consult a lawyer',
        'Record the call and send the money as instructed',
      ],
      hi: [
        'कॉल काटें, परिवार के किसी सदस्य को बताएँ, और 1930 पर शिकायत करें — भारत की कोई एजेंसी ऐसे काम नहीं करती',
        'कॉल पर बने रहें और मामला सुलझने तक सहयोग करें',
        'सत्यापन राशि दें, फिर वकील से सलाह लें',
        'कॉल रिकॉर्ड करें और बताए अनुसार पैसे भेजें',
      ],
      te: [
        'కాల్ ముగించి, కుటుంబ సభ్యుడికి చెప్పి, 1930 లో నివేదించాలి — భారతదేశంలో ఏ సంస్థా ఇలా పనిచేయదు',
        'కాల్‌లోనే ఉండి, విషయం తేలేదాకా సహకరించాలి',
        'ధృవీకరణ మొత్తం చెల్లించి, తర్వాత లాయరును సంప్రదించాలి',
        'కాల్ రికార్డు చేసి, చెప్పినట్టు డబ్బు పంపాలి',
      ],
    },
    why: {
      en: 'This is the “digital arrest” scam. No Indian police force, customs office or agency conducts an investigation, issues a penalty or demands a transfer over a video call. The instruction not to tell anyone exists because one outside opinion would end it immediately.',
      hi: 'यह "डिजिटल अरेस्ट" ठगी है। भारत की कोई पुलिस, कस्टम या एजेंसी वीडियो कॉल पर जाँच नहीं करती, जुर्माना नहीं लगाती और पैसे नहीं माँगती। "किसी को न बताएँ" का निर्देश इसलिए है क्योंकि बाहर की एक राय इसे तुरंत ख़त्म कर देगी।',
      te: 'ఇది "డిజిటల్ అరెస్ట్" మోసం. భారతదేశంలో ఏ పోలీసు విభాగం, కస్టమ్స్ కార్యాలయం లేదా సంస్థా వీడియో కాల్‌లో విచారణ జరపదు, జరిమానా విధించదు, బదిలీ అడగదు. "ఎవరికీ చెప్పవద్దు" అనే ఆదేశం ఉన్నది ఎందుకంటే బయటి ఒక్క అభిప్రాయం దీన్ని వెంటనే ముగించేస్తుంది.',
    },
  },
  {
    id: 'q9',
    topic: 'phishing',
    answer: 2,
    q: {
      en: 'Which detail in a message tells you the least about whether it is genuine?',
      hi: 'संदेश की कौन सी बात उसके असली होने के बारे में सबसे कम बताती है?',
      te: 'ఒక సందేశం నిజమైనదా కాదా అనే విషయంలో ఏ వివరం అత్యల్పంగా చెబుతుంది?',
    },
    options: {
      en: [
        'The domain of the link it contains',
        'Whether it asks for a credential or a payment',
        'The company name and logo written in it',
        'Whether it addresses you by your actual name',
      ],
      hi: [
        'उसमें दिए लिंक का डोमेन',
        'वह गोपनीय जानकारी या भुगतान माँगता है या नहीं',
        'उसमें लिखा कंपनी का नाम और लोगो',
        'वह आपको आपके असली नाम से बुलाता है या नहीं',
      ],
      te: [
        'దానిలోని లింక్ డొమైన్',
        'రహస్య సమాచారం లేదా చెల్లింపు అడుగుతోందా లేదా',
        'దానిలో రాసిన కంపెనీ పేరు, లోగో',
        'మీ అసలు పేరుతో సంబోధిస్తోందా లేదా',
      ],
    },
    why: {
      en: 'A name and a logo are free to copy, so they carry almost no information. The domain, the nature of the request, and whether the sender knows who you are all tell you something real.',
      hi: 'नाम और लोगो कॉपी करना मुफ़्त है, इसलिए उनसे लगभग कोई जानकारी नहीं मिलती। डोमेन, मांग की प्रकृति, और भेजने वाला आपको जानता है या नहीं — ये तीनों कुछ असली बताते हैं।',
      te: 'పేరు, లోగో కాపీ చేయడం ఉచితం, కాబట్టి వాటి నుంచి దాదాపు ఏ సమాచారమూ రాదు. డొమైన్, కోరిక స్వభావం, పంపినవారికి మీరు ఎవరో తెలుసా అన్నవి — ఈ మూడూ నిజమైనదేదో చెబుతాయి.',
    },
  },
  {
    id: 'q10',
    topic: 'response',
    answer: 1,
    q: {
      en: 'You realise you shared an OTP with a scammer twenty minutes ago. What matters most right now?',
      hi: 'आपको एहसास होता है कि बीस मिनट पहले आपने ठग को OTP बता दिया। अभी सबसे ज़रूरी क्या है?',
      te: 'ఇరవై నిమిషాల క్రితం మోసగాడికి OTP చెప్పేశారని మీకు అర్థమైంది. ఇప్పుడు అత్యంత ముఖ్యమైనది ఏది?',
    },
    options: {
      en: [
        'Waiting to see whether money actually leaves the account',
        'Calling your bank to block the account and reporting on 1930 immediately',
        'Changing your email password first',
        'Messaging the scammer to say you have reported them',
      ],
      hi: [
        'यह देखने के लिए इंतज़ार करना कि पैसे असल में निकले या नहीं',
        'बैंक को कॉल करके खाता ब्लॉक कराना और तुरंत 1930 पर शिकायत करना',
        'पहले अपना ईमेल पासवर्ड बदलना',
        'ठग को संदेश भेजकर बताना कि आपने शिकायत कर दी है',
      ],
      te: [
        'డబ్బు నిజంగా పోతుందో లేదో చూడటానికి వేచి ఉండటం',
        'బ్యాంకుకు కాల్ చేసి ఖాతా బ్లాక్ చేయించి, వెంటనే 1930 లో నివేదించడం',
        'ముందు మీ ఇమెయిల్ పాస్‌వర్డ్ మార్చడం',
        'ఫిర్యాదు చేశానని మోసగాడికి సందేశం పంపడం',
      ],
    },
    why: {
      en: 'Speed is the only lever you still control. A report in the first hours, through your bank and the 1930 helpline, gives the best chance of freezing the transfer before it is withdrawn. Waiting removes that chance.',
      hi: 'अब आपके हाथ में केवल गति है। पहले कुछ घंटों में बैंक और 1930 हेल्पलाइन पर शिकायत करने से रकम निकलने से पहले रोकने की सबसे अच्छी संभावना बनती है। इंतज़ार करने से वह मौका चला जाता है।',
      te: 'ఇప్పుడు మీ చేతిలో ఉన్నది వేగం ఒక్కటే. మొదటి కొన్ని గంటల్లో బ్యాంకు ద్వారా, 1930 హెల్ప్‌లైన్ ద్వారా నివేదించడం — డబ్బు విత్‌డ్రా అయ్యేముందు ఆపే అవకాశాన్ని ఎక్కువగా ఇస్తుంది. వేచి ఉండటం ఆ అవకాశాన్ని పోగొడుతుంది.',
    },
  },
]
