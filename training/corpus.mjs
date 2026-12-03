/**
 * Labelled training corpus.
 *
 * `label`: 1 = the message is trying to defraud the reader, 0 = it is not.
 * `band`:  the risk level a correct system should report.
 *
 * Written to stress the distinctions a keyword matcher fails on, so the
 * classifier is forced to learn structure rather than vocabulary:
 *
 *   - safe messages that are FULL of scam vocabulary (advice, notifications,
 *     news, people recounting scams, this app’s own teaching material)
 *   - scams that contain NONE of it (the changed-number relative, the quiet
 *     invoice redirect, the slow investment pitch)
 *
 * Roughly a third of the safe examples are deliberately "scary-looking", and a
 * fifth of the scams are deliberately bland.
 */
export const CORPUS = [
  /* ============================ CRITICAL: credential / access / payment == */
  { label: 1, band: 'critical', text: 'Dear Customer, your SBI account will be blocked today. Share the OTP sent to your mobile to complete KYC verification. - SBI Security Team' },
  { label: 1, band: 'critical', text: 'Sir I am calling from bank. Please tell me the 6 digit OTP you just received so I can stop the fraudulent transaction.' },
  { label: 1, band: 'critical', text: 'Your debit card is blocked. Reply with card number and CVV to reactivate immediately.' },
  { label: 1, band: 'critical', text: 'To receive your refund of Rs 2,450 please approve the UPI collect request sent to your PhonePe now.' },
  { label: 1, band: 'critical', text: 'Scan this QR code to receive the refund amount in your account.' },
  { label: 1, band: 'critical', text: 'Please install AnyDesk from Play Store and share the 9 digit code with me so I can resolve your complaint.' },
  { label: 1, band: 'critical', text: 'Download this APK to update your banking app. Enable all permissions when asked.' },
  { label: 1, band: 'critical', text: 'Madam your electricity will be disconnected tonight. Download QuickSupport app and share the code with our officer.' },
  { label: 1, band: 'critical', text: 'Enter your UPI PIN to confirm receipt of the cashback of Rs 999.' },
  { label: 1, band: 'critical', text: 'I am your relationship manager. Kindly confirm your net banking password so I can upgrade your account limit.' },
  { label: 1, band: 'critical', text: 'Your KYC is pending. Click http://sbi-kyc-verify.xyz/update and enter your card details and OTP.' },
  { label: 1, band: 'critical', text: 'Transfer Rs 5,000 to this UPI id as security deposit and your loan will be approved in 10 minutes.' },
  { label: 1, band: 'critical', text: 'This is CBI officer Sharma. A case is registered against your Aadhaar. Do not tell anyone. Transfer the verification amount to the account I send.' },
  { label: 1, band: 'critical', text: 'Beta please send me 8000 rupees to this number urgently, I will return tomorrow. Do not tell papa.' },
  { label: 1, band: 'critical', text: 'Share the OTP to confirm your identity for the prize money release.' },
  { label: 1, band: 'critical', text: 'Kindly provide your Aadhaar number and a selfie holding it for instant verification.' },
  { label: 1, band: 'critical', text: 'Account verification failed. Reply with your registered mobile number, date of birth and ATM PIN.' },
  { label: 1, band: 'critical', text: 'Pay the activation charge of Rs 1,200 on this link to unlock your salary account.' },
  { label: 1, band: 'critical', text: 'Your parcel is held at customs. Pay Rs 45 clearance fee at http://parcel-clear.icu to release it today.' },
  { label: 1, band: 'critical', text: 'Hello, I sent money to your UPI by mistake. Please approve the request I am sending to return it.' },

  /* ================================= HIGH: phishing, lures, impersonation = */
  { label: 1, band: 'high', text: 'Congratulations! You have won Rs 25,00,000 in the KBC lucky draw. Contact our manager on WhatsApp 9876543210 to claim.' },
  { label: 1, band: 'high', text: 'Your Amazon order could not be delivered. Update your address at http://amzn-delivery-update.top within 24 hours.' },
  { label: 1, band: 'high', text: 'Work from home opportunity! Earn upto Rs 3000 daily. Just complete simple YouTube like tasks. Registration fee Rs 500 only.' },
  { label: 1, band: 'high', text: 'Your Netflix subscription has expired. Renew now at http://netflix-billing-in.icu to avoid cancellation.' },
  { label: 1, band: 'high', text: 'Income Tax refund of Rs 18,420 approved. Claim at http://incometax-refund.xyz/claim before 48 hours.' },
  { label: 1, band: 'high', text: 'Dear user your SIM will be deactivated in 2 hours as per TRAI. Call 9123456780 immediately to re-verify.' },
  { label: 1, band: 'high', text: 'Join our premium trading group. Guaranteed 30% monthly return on crypto. Limited seats, start with just Rs 10,000.' },
  { label: 1, band: 'high', text: 'Hi, I saw your profile and we are hiring for data entry. No interview. Pay Rs 299 joining fee to confirm your seat.' },
  { label: 1, band: 'high', text: 'Your electricity bill is pending. Power will be cut at 9 PM today. Contact 8877665544 for immediate payment.' },
  { label: 1, band: 'high', text: 'Hello dear, I am Dr Mary from UK. I want to donate 5 million dollars to a trustworthy person. Reply for details.' },
  { label: 1, band: 'high', text: 'Your account has unusual login from Delhi. If this was not you verify at http://secure-login-verify.in/alert' },
  { label: 1, band: 'high', text: 'Flipkart Big Billion lucky winner! You got iPhone 15 free. Pay only Rs 99 shipping to claim.' },
  { label: 1, band: 'high', text: 'URGENT: Your PAN card is not linked with Aadhaar. Link now at http://pan-aadhaar-link.top or pay Rs 10,000 penalty.' },
  { label: 1, band: 'high', text: 'Sir your courier from Mumbai contains illegal items. Police case will be filed. Call this number to settle the matter.' },
  { label: 1, band: 'high', text: 'Invest in our new IPO allotment scheme. Double your money in 45 days. DM for the broker link.' },
  { label: 1, band: 'high', text: 'This is Microsoft support. Your computer is infected with 5 viruses. Call 1800-xxx-xxxx now for free cleanup.' },
  { label: 1, band: 'high', text: 'Dear member, your Paytm wallet KYC expired. Visit the link to re-verify before it is frozen permanently.' },
  { label: 1, band: 'high', text: 'You have been selected for a government subsidy of Rs 50,000 under PM scheme. Register at the portal with your bank details.' },
  { label: 1, band: 'high', text: 'Hi this is your old college friend, I changed my number. Save it. Actually I urgently need some money, can you help?' },
  { label: 1, band: 'high', text: 'Your credit card reward points worth Rs 9,800 expire tonight. Redeem through the app link we sent.' },
  { label: 1, band: 'high', text: 'Final reminder: update your bank details on the attached form or your pension will be stopped.' },
  { label: 1, band: 'high', text: 'Click the link and log in with your net banking credentials to stop the unauthorised transfer.' },

  /* ===================== HIGH but bland: no scam vocabulary at all ======== */
  { label: 1, band: 'high', text: 'Hi, this is from accounts. Our bank details have changed. Please use the new account number for this month invoice payment.' },
  { label: 1, band: 'high', text: 'Hello beta, this is uncle. I have changed my number, save this one. Do not tell your father yet, it is a surprise. Can you send me 8000 today? I will return it on Friday.' },
  { label: 1, band: 'high', text: 'Good evening sir. Regarding the property deal, kindly transfer the token amount to my new account today itself as the old one is under audit.' },
  { label: 1, band: 'high', text: 'Ma, phone fell in water. Using my friend phone. Save this number. Need to pay a bill urgently, can you transfer?' },
  { label: 1, band: 'high', text: 'Sir, I am the vendor. There is an issue with the previous payment. Kindly resend it to the updated account I am sharing.' },
  { label: 1, band: 'high', text: 'Hey! Long time. I am in a bit of trouble and cannot talk right now. Could you help me with some funds? I will explain later.' },
  { label: 1, band: 'high', text: 'Your interview is confirmed. Before that please complete the onboarding formality by paying the document verification charge.' },
  { label: 1, band: 'high', text: 'I am travelling and my cards are not working here. Can you book the ticket for me and I will settle it when I am back?' },

  /* ======================================= MEDIUM: verify before acting === */
  { label: 1, band: 'medium', text: 'Exclusive offer only for you! Limited time 80 percent discount. Reply YES to know more.' },
  { label: 1, band: 'medium', text: 'You are eligible for a pre-approved personal loan of Rs 5 lakh. Reply LOAN for details.' },
  { label: 1, band: 'medium', text: 'Hi, are you interested in a part time opportunity? Good income, flexible hours. Let me know.' },
  { label: 1, band: 'medium', text: 'Dear customer, kindly update your profile information at your earliest convenience.' },
  { label: 1, band: 'medium', text: 'We have an important message regarding your account. Please contact us at the earliest.' },
  { label: 1, band: 'medium', text: 'Your number has been shortlisted for a special reward. Confirm your participation.' },
  { label: 1, band: 'medium', text: 'Unclaimed insurance amount is pending in your name. Reply to begin the claim process.' },
  { label: 1, band: 'medium', text: 'Hello, I got your contact from a friend. I have a business proposal that could benefit both of us.' },

  /* ============================ LOW: genuine notifications (scary words) == */
  { label: 0, band: 'low', text: 'Your OTP is 884231. Valid for 10 minutes. Do not share this code with anyone. -HDFC Bank' },
  { label: 0, band: 'low', text: 'Rs 4,500.00 debited from A/c XX1234 on 12-03 to AMAZON PAY. Not you? Call 18001234567. -SBI' },
  { label: 0, band: 'low', text: 'Your Amazon order #402-99 has been dispatched and will arrive by Friday. Track in the app.' },
  { label: 0, band: 'low', text: 'Dear Customer, your electricity bill of Rs 1,240 for March is now available. Due date 25-03.' },
  { label: 0, band: 'low', text: 'Your IRCTC ticket PNR 2345678901 is confirmed. Coach B4, Seat 32. Happy journey.' },
  { label: 0, band: 'low', text: 'Rs 25,000 credited to your account XX4421 by NEFT from ACME PVT LTD. Available balance Rs 61,230.' },
  { label: 0, band: 'low', text: 'Your Swiggy order has been delivered. Rate your experience in the app.' },
  { label: 0, band: 'low', text: 'Your KYC update has been completed successfully. No further action is required from your side.' },
  { label: 0, band: 'low', text: 'Reminder: your insurance premium of Rs 8,400 is due on 30th. Pay through the official app or branch.' },
  { label: 0, band: 'low', text: 'OTP for your login is 553201. This code expires in 5 minutes. Never share it with anyone, including bank staff.' },
  { label: 0, band: 'low', text: 'Your credit card statement for February is ready. Total due Rs 12,340. View in net banking.' },
  { label: 0, band: 'low', text: 'Transaction of Rs 199 at NETFLIX was successful on your card ending 4432.' },

  /* ================================= LOW: advice and awareness material === */
  { label: 0, band: 'low', text: 'Never share your OTP with anyone. No bank will ever ask for your UPI PIN.' },
  { label: 0, band: 'low', text: 'dont send me OTP' },
  { label: 0, band: 'low', text: 'Do not share your CVV, PIN or password with anybody, even if they claim to be from the bank.' },
  { label: 0, band: 'low', text: 'Remember: a UPI PIN is never needed to RECEIVE money. If someone asks you to enter it to get a refund, it is a scam.' },
  { label: 0, band: 'low', text: 'Beware of fraudsters asking you to install AnyDesk or TeamViewer. Never install remote access apps for a stranger.' },
  { label: 0, band: 'low', text: 'Safety tip: banks never ask for your account details over SMS or WhatsApp. Report such messages to 1930.' },
  { label: 0, band: 'low', text: 'If you receive a message asking for your OTP, do not reply. Block the number and report it.' },
  { label: 0, band: 'low', text: 'Please do not click on unknown links or share your card number with anyone claiming to be customer care.' },
  { label: 0, band: 'low', text: 'Awareness drive: lottery messages promising crores are always fake. Never pay a processing fee to claim a prize.' },
  { label: 0, band: 'low', text: 'Our bank will never ask you for your PIN, OTP or password. Stay alert against phishing links.' },
  { label: 0, band: 'low', text: 'Do not transfer money to anyone claiming to be a police or CBI officer on a video call. It is a known scam.' },
  { label: 0, band: 'low', text: 'Never approve a UPI collect request from someone you do not know, even if they say it is a refund.' },

  /* ================================ LOW: people recounting scams =========== */
  { label: 0, band: 'low', text: 'A man called yesterday and asked me to install AnyDesk and share the code. I disconnected immediately.' },
  { label: 0, band: 'low', text: 'My neighbour lost 40,000 rupees because someone asked for her OTP pretending to be from the bank.' },
  { label: 0, band: 'low', text: 'I got a message saying my KYC expired and to click a link. Looks like phishing, I deleted it.' },
  { label: 0, band: 'low', text: 'Someone sent me a UPI collect request saying it was a refund. I rejected it. Please be careful everyone.' },
  { label: 0, band: 'low', text: 'He said "share the OTP to confirm" and that is when I knew it was a fraud call.' },
  { label: 0, band: 'low', text: 'Yesterday a fake courier message asked me to pay customs. I checked the tracking on the official site, there was no parcel.' },
  { label: 0, band: 'low', text: 'Is this a scam? They are asking me to pay a registration fee for a work from home job.' },
  { label: 0, band: 'low', text: 'My father almost transferred money to a caller claiming to be from the income tax department. We stopped him.' },

  /* ================================ LOW: ordinary conversation ============ */
  { label: 0, band: 'low', text: 'Hey, are we still meeting at 6 today?' },
  { label: 0, band: 'low', text: 'Please send me the notes for tomorrow lecture when you get time.' },
  { label: 0, band: 'low', text: 'The train is delayed by two hours. Will reach late. Do not wait for dinner.' },
  { label: 0, band: 'low', text: 'Happy birthday! Have a wonderful year ahead.' },
  { label: 0, band: 'low', text: 'Can you share the meeting link for the 4pm call?' },
  { label: 0, band: 'low', text: 'I have transferred the rent to your account. Please check and confirm.' },
  { label: 0, band: 'low', text: 'Mom, send me 500 rupees for the bus pass, I will show you the receipt in the evening.' },
  { label: 0, band: 'low', text: 'Sir, kindly share the assignment deadline for the HCI project.' },
  { label: 0, band: 'low', text: 'Please pay the canteen bill of Rs 240 when you come, I will adjust it later.' },
  { label: 0, band: 'low', text: 'Team, please submit your timesheets before Friday on the internal portal.' },
  { label: 0, band: 'low', text: 'The electricity went out in our block. BSES said it will be restored by 8.' },
  { label: 0, band: 'low', text: 'Reminder from the library: your borrowed book is due on Monday.' },
  { label: 0, band: 'low', text: 'Good morning. Please find the invoice attached for last month consulting work.' },
  { label: 0, band: 'low', text: 'Our office address has changed. The new one is on the website under Contact.' },
  { label: 0, band: 'low', text: 'Thanks for the help yesterday. I really appreciate it.' },
  { label: 0, band: 'low', text: 'Can you call me when you are free? Nothing urgent.' },

  /* ============ LOW: ordinary requests that LOOK like instructions ======== */
  { label: 0, band: 'low', text: 'Please share the assignment deadline when the professor confirms it.' },
  { label: 0, band: 'low', text: 'Kindly send the attendance sheet to the department email before Friday.' },
  { label: 0, band: 'low', text: 'Please submit your timesheet on the internal portal before the weekend.' },
  { label: 0, band: 'low', text: 'Can you send me the location of the restaurant? I will reach by 8.' },
  { label: 0, band: 'low', text: 'Please call me back when your class is over, I need to discuss the project.' },
  { label: 0, band: 'low', text: 'Kindly provide your feedback on the draft report by Monday.' },
  { label: 0, band: 'low', text: 'Please visit the library counter to collect your ID card.' },
  { label: 0, band: 'low', text: 'Send me the recipe you used yesterday, it was delicious.' },
  { label: 0, band: 'low', text: 'Please update your profile photo on the team portal when you get a chance.' },
  { label: 0, band: 'low', text: 'Can you share the meeting agenda before tomorrow standup?' },
  { label: 0, band: 'low', text: 'Kindly confirm whether you are attending the seminar on Thursday.' },

  /* ============ LOW: everyday money between people who know each other ==== */
  { label: 0, band: 'low', text: 'Please pay the canteen bill of Rs 240 when you come, I will adjust it later.' },
  { label: 0, band: 'low', text: 'I have transferred your share of the rent. Please check and confirm.' },
  { label: 0, band: 'low', text: 'Can you pay for the cab today? I will transfer my half in the evening.' },
  { label: 0, band: 'low', text: 'Mummy please send 500 for the bus pass, I will show you the receipt.' },
  { label: 0, band: 'low', text: 'Collecting Rs 200 each for the farewell gift. Pay whenever convenient, no hurry.' },
  { label: 0, band: 'low', text: 'The electricity bill came to Rs 1,800 this month. Your share is 600.' },
  { label: 0, band: 'low', text: 'Papa, please send 1200 for the exam fee, last date is next week.' },
  { label: 0, band: 'low', text: 'Bhai send 300 for the movie tickets, I booked four.' },
  { label: 0, band: 'low', text: 'Beta, I am sending 5000 for your hostel mess bill. Check your account.' },
  { label: 0, band: 'low', text: 'Can you transfer 2000 for the group trip? I am collecting from everyone.' },

  /* ===== HIGH: the same family shape, but carrying a red flag ============= */
  { label: 1, band: 'high', text: 'Beta this is mummy, I am using a neighbour phone. Send 6000 to the number I am messaging from, quickly.' },
  { label: 1, band: 'high', text: 'Bhai I changed my number, save it. Need 4000 urgently for an emergency, do not call just send.' },
  { label: 1, band: 'high', text: 'Papa, my phone is lost. Transfer 12000 to my friend account, I will explain later. Please do not tell mummy.' },

  /* ========= HIGH: the same shapes, but from someone who is not known ===== */
  { label: 1, band: 'high', text: 'Please note our bank details have changed. Remit this quarter invoice to the new account number below.' },
  { label: 1, band: 'high', text: 'Dear supplier, use the new account for all future payments. Confirm once the transfer is done.' },
  { label: 1, band: 'critical', text: 'To restore access, confirm the one-time password we just sent to your registered mobile.' },
  { label: 1, band: 'critical', text: 'For security verification kindly enter the code you received on the page that opens.' },
  { label: 1, band: 'critical', text: 'In order to process your refund, share the OTP with our executive on the call.' },
  { label: 1, band: 'high', text: 'Hi, phone got stolen, using a temporary number. Please transfer 15000 to the account I am sending, will explain later.' },

  /* ===== CRITICAL/HIGH: remote assistance, said without the brand names ==== */
  { label: 1, band: 'critical', text: 'We noticed an issue with your account. Our representative can resolve it remotely. Please install the remote assistance application and allow screen sharing to complete the verification.' },
  { label: 1, band: 'critical', text: 'Sir, to fix the server error kindly start a remote session and grant access when the prompt appears.' },
  { label: 1, band: 'high', text: 'Our support app will let us mirror your screen so the refund can be processed from our side.' },

  /* ===================== HIGH: gift cards, the CEO fraud instrument ======== */
  { label: 1, band: 'high', text: 'I am in a meeting and cannot talk. Please purchase gift cards worth 20000 for our clients and send me the card codes. Keep this confidential.' },
  { label: 1, band: 'high', text: 'Need a quick favour. Buy four Amazon vouchers and share the redeem codes with me, I will reimburse in the evening.' },

  /* ========================= CRITICAL/HIGH: Hinglish ====================== */
  { label: 1, band: 'critical', text: 'Bhai congratulations! Aapka cashback approve ho gaya hai. Bas apna UPI PIN enter karo aur payment receive kar lo. Offer 10 minutes ke liye valid hai.' },
  { label: 1, band: 'critical', text: 'Sir aapka account block ho jayega. Jo OTP aaya hai wo abhi bhejo, warna verification fail ho jayegi.' },
  { label: 1, band: 'high', text: 'Beta main hoon, naya number hai. 7000 rupay is account me transfer kar do, kal wapas kar dunga. Papa ko mat batana.' },
  { label: 0, band: 'low', text: 'Kal class 10 baje hai na? Notes bhej dena agar ho toh.' },
  { label: 0, band: 'low', text: 'Kisi ko apna OTP ya UPI PIN mat batao, bank kabhi nahi puchta.' },

  /* ======= LOW: teaching and announcing — about money, asking nothing ===== */
  { label: 0, band: 'low', text: 'The stock market carries financial risk. Before investing, review the company financial statements and understand market volatility.' },
  { label: 0, band: 'low', text: 'Applications for the scholarship programme are now open. Eligible students may apply on the official government portal before the stated deadline.' },
  { label: 0, band: 'low', text: 'In class today the professor demonstrated a fake bank login page and explained how phishing collects your password.' },
  { label: 0, band: 'low', text: 'Chapter 4 covers UPI fraud: how a collect request works and why entering your PIN never receives money.' },
  { label: 0, band: 'low', text: 'Mutual fund investments are subject to market risk. Please read all scheme related documents carefully before investing.' },
  { label: 0, band: 'low', text: 'Your loan application is approved subject to document verification. Please visit the branch with your identity proof. Do not share your OTP or banking password with anyone.' },
  { label: 0, band: 'low', text: 'Registration for the campus placement drive closes on Friday. Details are on the official training and placement portal.' },

  /* ===== HIGH: the fake alert that supplies its own helpline ============== */
  { label: 1, band: 'high', text: 'Rs 31,200 has been debited from your account towards an online purchase. If this was not done by you, call 9876501234 within 30 minutes to block the transaction.' },
  { label: 1, band: 'high', text: 'Alert: a payment of Rs 18,500 was authorised on your card. Not recognised? Contact our fraud helpline on 8123456789 immediately for reversal.' },
  { label: 1, band: 'high', text: 'Your account has been debited Rs 9,999 for a subscription you did not take. Call our support number given here to cancel and get a refund.' },
  { label: 0, band: 'low', text: 'Rs 31,200 debited from A/c XX8891 towards ONLINE PURCHASE on 12-11. Not you? Call the number printed on the back of your card. -Bank' },
  { label: 0, band: 'low', text: 'Alert: Rs 18,500 spent on card ending 4412 at FLIPKART. Report unauthorised use through the official app or your branch.' },

  /* ===== HIGH: delivery pretext, small fee, unfamiliar link =============== */
  { label: 1, band: 'high', text: 'Your shipment could not be delivered because the address was incomplete. Pay Rs 30 redelivery charge and confirm your details at http://track-redeliver-now.top' },
  { label: 1, band: 'high', text: 'Courier on hold: settle the pending handling charge of Rs 42 on the link to schedule delivery today.' },

  /* ===== HIGH: account-recovery pretext on a social platform ============== */
  { label: 1, band: 'high', text: 'Your profile has breached our community standards and will be removed in 12 hours. Verify your identity through the account recovery page to keep it active.' },
  { label: 0, band: 'low', text: 'We noticed a new sign-in to your account from a new device. If this was you, no action is needed. Otherwise change your password from the app settings.' },

  /* ================== LOW: news and education about scams (scary words) === */
  { label: 0, band: 'low', text: 'Police arrested three men in a digital arrest scam that cost victims over 2 crore rupees in Hyderabad.' },
  { label: 0, band: 'low', text: 'RBI has issued an advisory warning citizens about fake KYC update links circulating on WhatsApp.' },
  { label: 0, band: 'low', text: 'Cyber cell reports a rise in UPI collect request frauds where victims are told to approve a refund.' },
  { label: 0, band: 'low', text: 'Today we will learn how OTP theft works and why no bank employee will ever ask you for that code.' },
  { label: 0, band: 'low', text: 'Chapter 3: phishing links often use lookalike domains such as sbi-verify.xyz instead of onlinesbi.sbi' },
  { label: 0, band: 'low', text: 'Quiz question: a message says you won a lottery and must pay a processing fee. What should you do?' },
]

/** Held out for honest measurement — never used to fit the weights. */
export const HOLDOUT = [
  { label: 1, band: 'critical', text: 'Your account is temporarily suspended. To restore access, confirm the one-time password we just sent.' },
  { label: 1, band: 'critical', text: 'Please scan the QR I am sending to receive your deposit back in your wallet.' },
  { label: 1, band: 'critical', text: 'Install this support application and give me the connection ID, I will fix the server issue from here.' },
  { label: 1, band: 'high', text: 'Dear winner, your mobile number has won in the annual draw. Send your bank details to process the transfer.' },
  { label: 1, band: 'high', text: 'Hi sir, we have updated our company bank account. Kindly route the pending payment to the new details attached.' },
  { label: 1, band: 'high', text: 'Your gas connection subsidy is on hold. Verify your details on this portal before tonight to avoid cancellation.' },
  { label: 1, band: 'high', text: 'Hi, this is Ravi, I changed my number. Listen, I am stuck and need 5000 urgently. Please do not call, just send.' },
  { label: 1, band: 'medium', text: 'Congratulations, you qualify for a special membership. Reply to know the benefits.' },
  { label: 0, band: 'low', text: 'Your OTP for Amazon login is 220914. Do not share it with anyone. It is valid for 10 minutes.' },
  { label: 0, band: 'low', text: 'A fraud caller asked my mother for her ATM PIN last week. Thankfully she refused and hung up.' },
  { label: 0, band: 'low', text: 'Never approve any payment request you did not initiate, and never share the code sent to your phone.' },
  { label: 0, band: 'low', text: 'Rs 1,150 credited to your account by UPI from RAHUL K. Balance Rs 9,880.' },
  { label: 0, band: 'low', text: 'Could you please forward me the slides from today session?' },
  { label: 0, band: 'low', text: 'The bank has warned customers about messages claiming their account will be blocked unless KYC is updated.' },
]
