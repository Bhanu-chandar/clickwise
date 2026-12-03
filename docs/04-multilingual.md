# 4. Multilingual

> Translating the buttons is decoration. Translating the **reasoning** is the
> point — it is the part that transfers understanding.

---

## 4.1 Why it matters here

Scam awareness written only in English reaches a fraction of the people most
exposed to these frauds. The person who most needs to be told *why* a UPI
collect request can never receive money is often not reading English
comfortably.

So the requirement was not "support Hindi and Telugu". It was:

> Every sentence a user reads while deciding whether to trust a message must
> exist in their language — including the explanation of each warning sign and
> the advice about what to do next.

## 4.2 Scope: 582 keys × 3

```
582 keys  ×  English · हिन्दी · తెలుగు  =  1,746 strings
```

Not just navigation. The dictionary covers:

| Category | Examples |
|---|---|
| Interface | navigation, buttons, labels, placeholders |
| **Risk vocabulary** | band names, descriptions, confidence levels |
| **Every finding** | title *and* the plain-language reason for all 21 rules |
| **Every fraud technique** | all 30 named techniques |
| **Every safe action** | the "do not" and "do this instead" lists |
| **Every error** | all 20 failure states, each actionable |
| Library | 9 scam guides: mechanism, example, signs, prevention |
| Quiz | 10 questions, 4 options each, and the reasoning for every answer |
| Community | feed, composer, moderation, profile |

### Parity is enforced, not hoped for

A missing key in a safety tool means a user reads an untranslated error at the
exact moment they are frightened. So parity is a **test**, not a convention:

```js
// every error the client can produce has translated copy
for (const lang of ['en', 'hi', 'te'])
  for (const code of AI_ERRORS)
    assert.ok(ui[lang].analyze.ai.errors[code], `${lang} is missing "${code}"`)
```

The same check runs for all 30 technique names. **582 keys, 0 missing, 0
extra** — asserted on every test run.

## 4.3 The hard part: analysing mixed-language messages

Indians do not write scam messages in one language. They write this:

```
Bhai congratulations! Aapka ₹10,000 cashback approve ho gaya hai.
Bas apna UPI PIN enter karo aur payment receive kar lo.
Offer sirf 10 minutes ke liye valid hai.
```

Romanised Hindi, English nouns, a currency symbol and an acronym — in one
sentence. A parser that expects English word order reads it as a statement and
scores it Low.

### What the model needed

**1. Hinglish imperatives.** In English the verb leads: *"enter your PIN"*. In
Hinglish the imperative marker **follows** it: *"PIN enter karo"*. The clause
analyser learned the markers — `karo`, `kijiye`, `bhejo`, `daalo`, `batao` —
and that they attach after the verb.

**2. Hinglish negation.** `mat batao` (do not tell) carries exactly the same
marker as `batao` (tell me). Without romanised negation — `mat`, `nahi`,
`nahin` — the project's own Hindi safety advice would be read as an
instruction.

**3. Concepts across scripts.** `UPI PIN`, `OTP`, `KYC` and `₹` appear
unchanged in all three languages. The concept lexicon indexes them once.

### The bug this caused, and the lesson

Adding Hinglish support, I put the bare word `do` in the imperative-marker
list. It is a real Hinglish word. It is also the first word of:

```
"Do not share your CVV, PIN or password with anybody."
```

ClickWise scored its own safety advice **94 / Critical**.

The markers are now restricted to tokens that are unambiguously Hinglish, with
a romanised-negation guard running first. A regression test pins that exact
sentence.

> **A fix for one language broke the safety advice of another.** In a
> multilingual safety tool, an ambiguous token is not a small error.

### Verified behaviour

| Message | Verdict |
|---|---|
| `Bas apna UPI PIN enter karo aur payment receive kar lo` | **Critical 100** |
| `Kisi ko apna OTP ya UPI PIN mat batao, bank kabhi nahi puchta` | **Low** |
| `Jo OTP aaya hai wo abhi bhejo` | **Critical** |
| `Kal class 10 baje hai na? Notes bhej dena agar ho toh` | **Low** |

## 4.4 Translation principles

**Keep the terms people actually use.** OTP, UPI, KYC, PIN and *link* stay as
they are. Inventing a Telugu word for OTP that nobody says would make the
advice harder to follow, not easier.

**Everyday register, not officialese.** Government and banking Hindi is formal
and distant. The copy aims at how a person would explain this to a relative.

**Translate the reasoning, not only the label.** Compare:

> **English** — "An OTP is the final lock on your money. No bank, delivery
> agent, government officer or company employee ever needs it."
>
> **हिन्दी** — "OTP आपके पैसे का आख़िरी ताला है। कोई बैंक, डिलीवरी एजेंट,
> सरकारी अधिकारी या कंपनी कर्मचारी इसे कभी नहीं माँगता।"
>
> **తెలుగు** — "OTP మీ డబ్బుకు చివరి తాళం. ఏ బ్యాంకు, డెలివరీ ఏజెంట్, ప్రభుత్వ
> అధికారి లేదా కంపెనీ ఉద్యోగి దీన్ని ఎప్పుడూ అడగరు."

The *argument* survives translation, not just the heading.

**Evidence is never translated.** When a finding quotes the message, the quote
stays in the message's own words and script — a translated quotation is no
longer evidence, and it would no longer match the highlighted text on screen.

## 4.5 Implementation

| | |
|---|---|
| Dictionary | `src/i18n/ui.js` — one object per language, parallel structure |
| Context | `src/i18n/LanguageContext.jsx` — `t` for UI, `pick` for data |
| Persistence | the chosen language, in `localStorage` — the only thing stored |
| Switching | instant, no reload, no refetch; the whole result re-renders |
| Fonts | system Devanagari and Telugu stacks, with explicit fallbacks |

Data files (`scamLibrary.js`, `quiz.js`, `samples.js`) store all three
languages inline and are read through `pick()`, so content and interface stay
in step.

## 4.6 Limits

- **Not reviewed by native speakers.** Parity is automated; naturalness is not
  verified. This is the clearest next step.
- **Messages written entirely in Devanagari or Telugu script** are analysed
  less reliably than the interface's completeness implies. The concept lexicon
  covers romanised Hinglish well and native script thinly.
- **Three languages, not twenty-two.** The architecture takes a fourth language
  by adding one object and running the parity test — the work is translation,
  not engineering.
