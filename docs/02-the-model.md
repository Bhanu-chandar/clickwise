# 2. The ClickWise Model

> An AI of our own. 48 structural features, 168 labelled messages, running
> entirely in the browser. No API, no key, no account, no cost.

---

## 2.1 What it is, precisely

**Logistic regression over 48 structural features**, fitted on a labelled
corpus of Indian scam and non-scam messages.

It is machine learning. It is **not** a language model — it cannot follow an
argument or reason about a situation it has no feature for, and its
explanations are assembled from the features that fired rather than written.
Every verdict says so in its own limits section, and an uncertain message
reports low confidence instead of a confident answer.

Nothing is trained, downloaded or fetched at runtime. `npm run train` fits the
weights offline and writes them to `src/engine/nlp/weights.js` as constants —
about 2 KB of numbers. **The app ships the conclusion, not the machinery.**

```
training/corpus.mjs ──▶ npm run train ──▶ src/engine/nlp/weights.js
   168 labelled            offline            48 numbers + bias
   messages                                        │
                                                   ▼
                              browser: concepts → features → p → severity
```

## 2.2 Why it is not a keyword matcher

A bag-of-words classifier would learn that "OTP" means danger and be wrong
about half the messages containing it. **Three layers sit between a word and
the score.**

### Layer 1 — Concepts, not keywords

`nlp/concepts.js` holds **27 semantic fields** matched by stem, so *blocked*,
*blocking* and *block* are one thing; so are *Rs*, *₹*, *UPI* and *transfer*.

A concept firing contributes **nothing on its own**.

### Layer 2 — Structure

`nlp/features.js` asks what the message *does*, never what it contains:

- **Is this clause instructing the reader?** Detected anywhere in the clause,
  not just at its start — *"To restore access, confirm the password"* and
  *"Kindly route the payment to the new account"* are both commands whose verb
  is nowhere near the beginning.
- **What frame is the concept in** — demand, prohibition, reported speech or
  hypothetical?
- **Does the sender benefit** if the reader complies?

### Layer 3 — Interactions

A linear model cannot discover these for itself, and they carry most of the
signal:

| Feature | What it captures |
|---|---|
| `demandsSensitive` | asked for something only a thief needs |
| `instantRail` | a UPI PIN, QR or collect request — one tap and it is done |
| `demandsMoneyWithPretext` | money asked for behind a story |
| `familiarAskWithRedFlag` | a "relative" on a new number, in secret, in a hurry |
| `familiarAskNoRedFlag` | …and the far more common innocent version |
| `benignTargetOnly` | an instruction whose object is notes, slides, a receipt |
| `callbackFromAlert` | an alarm that supplies its own helpline |
| `credentialPretext` | a credential named as a "verification process" |

**The guards matter as much as the detectors.** Without an explicit feature for
the *absence* of red flags, the model can only learn that asking is itself
suspicious — and it flagged *"Please send me the notes"* until those were
added.

### The result

```
"Share your OTP"          → asksCredential=1  imperativeDensity=1
"Never share your OTP"    → advisoryTone=1    prohibitionRatio=0.5
```

Identical words. Near-opposite feature vectors.

## 2.3 Severity is not confidence

The classifier answers **one** question: *is this a fraud attempt?*

Using its probability as the risk score conflates that with a different
question — *what would acting cost?* — and the two come apart constantly. An
obvious advance-fee job scam is easy to recognise (p ≈ 0.95) but costs a
deliberate ₹2,000 payment; a terse *"send the code"* is harder to be sure about
yet hands over the whole account. Scoring by confidence ranks the first above
the second, which is exactly backwards.

So severity is decided by **what the message wants**, and the probability then
decides whether we believe it enough to say so:

| Band | Meaning |
|---|---|
| **Critical** ≥ 85 | one action completes the theft — credential, device, or instant payment rail |
| **High** 60–84 | real loss, through a payment the reader deliberately makes |
| **Medium** 25–59 | verify before acting |
| **Low** < 25 | no request that can take anything |

Confidence is reported separately, and is **low** when the probability sits
near the decision boundary, when the message is too short to carry structure,
or when almost no features fired.

## 2.4 The corpus

**168 labelled messages** in `training/corpus.mjs`, plus **14 held out** and
never used to fit the weights.

It is written to be adversarial to itself:

- about a third of the safe examples are deliberately **scary-looking** —
  safety advice, bank notifications, news about scams, people recounting
  frauds, and this app's own teaching material
- about a fifth of the scams are deliberately **bland** — the relative on a new
  number, the invoice whose bank details changed, the slow investment pitch

A training example that also appears in the held-out set makes the measurement
a lie, so **`npm run train` fails if it finds one.** It caught two.

## 2.5 Measured results

```
held-out (14 messages never seen during fitting)
  binary      92.9% accurate   precision 100%   recall 87.5%
  bands       78.6% exact      100% within one level
  scams called Low:                       0

40-case external acceptance suite
  bands       35/40 (87.5%)
  false positives:                        0
  false negatives:                        0
  maximum disagreement:                   1 band
```

**Two numbers matter more than accuracy:**

**Zero legitimate messages flagged.** A false alarm on a real bank SMS is how a
safety tool loses its user — once it cries wolf, nothing it says afterwards is
believed.

**Zero scams reported as Low.** This is the only failure that can cost somebody
money. Every score floor that *lowers* a verdict is gated on the classifier
also being unconvinced, because an earlier version let a structural floor
silently overrule a confident model and dropped fifteen corpus scams to Low.

Both are asserted as tests.

## 2.6 Defects the testing found

Honest engineering notes. Each was a real bug, found by measurement rather than
by reading the code:

| Defect | Consequence |
|---|---|
| `"customer"` and `"customs"` both stem to `custom` | every "customer support" matched the **parcel** concept |
| `"charges"` → `charg` but `"charge"` → `charge` | silent miss on every fee-based scam |
| `"₹25"` tokenised as one unit | matched no money concept at all |
| Clause splitter ignored `:` | *"Courier on hold: settle the charge"* read as a noun phrase |
| `canTake` omitted `asksAccess` | a demand for remote control counted as harmless — **15 corpus scams crushed to Low** |
| Probability used as severity | see §2.3 — the largest single correction |
| Bare `do` added as a Hinglish marker | English *"Do not share your CVV"* parsed as a command and scored **94 / Critical** |

The last one is the one to remember: a fix for one language broke the safety
advice of another. It was caught by a regression test written for exactly that
sentence.

## 2.7 Honest limits

- **Vague openers defeat it.** *"Interested in a flexible earning
  opportunity?"* makes no concrete request, and a model built around *"what is
  this asking you to do?"* has nothing to see. 13 of 81 corpus scams sit here.
  Every scam that names a **mechanism** is caught — that separation is asserted
  as a test.
- **Band precision is moderate.** Reliable at *dangerous vs safe*; shakier on
  *how* dangerous.
- **168 examples is a small world.** A scam shaped unlike anything in it will
  pass.
- **It verifies nothing.** Whether the sender is genuine, whether a link
  resolves where it claims, whether the reader was expecting the message —
  none of that is visible to it, and every verdict says so.

## 2.8 Retraining

```bash
npm run train
```

Edit `training/corpus.mjs`, run it, read the numbers it prints — held-out
accuracy, band accuracy, scams-called-Low, and the mistakes by name — then run
`npm test`. The suite asserts the floors in §2.5, so a corpus change that makes
the model worse is caught immediately.

The clearest path to improvement is **more corpus, not more cleverness** —
particularly the two-stage opener, which has one example and needs twenty.
