# ClickWise — Project Report

**Interactive Digital Scam Awareness Assistant**

| | |
|---|---|
| **Theme** | Surakshit Bharat (Safe and Secure India) |
| **Course** | Human–Computer Interaction |
| **Date** | 24 November 2026 |
| **Status** | Functionally complete; no user study conducted |

---

## 1. Abstract

Digital payment fraud in India succeeds not because victims are careless, but
because the decision is made in seconds, under pressure, on a phone. ClickWise
is a web application that helps a person decide whether a message in front of
them is a scam.

It is built around one question — **what is this message asking you to do, and
who benefits if you do it?** — because that is the question a scam cannot
survive, and the one that vocabulary cannot answer. *"Never share your OTP"* is
safety advice full of dangerous words; *"Hi beta, I changed my number, can you
send me 8000?"* is a complete fraud containing none.

Three things define the project:

1. **An AI built from scratch** — a classifier over 48 structural features,
   trained on 168 labelled messages, running entirely in the browser with no
   API, no key and no cost.
2. **HCI as the design method** — seven principles applied deliberately, with
   the reasoning and the trade-offs recorded rather than asserted.
3. **Three languages, in full** — 582 keys each, including the *reasoning*
   behind every finding, plus analysis of mixed-script Hinglish messages.

---

## 2. Status

### 2.1 Delivered and verified

| # | Requirement | Evidence |
|---|---|---|
| 1 | Message fraud analysis | 48-feature classifier; 35/40 on an external suite |
| 2 | Highlight suspicious text | in-place marking, quotes located in the original |
| 3 | Explain every finding | plain-language reason per finding × 3 languages |
| 4 | Risk level | Low / Medium / High / **Critical**, with stated confidence |
| 5 | Safe-action recommendations | derived per message, "do not" before "do" |
| 6 | Awareness library | 9 guides: mechanism, example, signs, prevention |
| 7 | Quiz | 10 questions, scored, explained, reviewable |
| 8 | Multilingual | 582 keys × 3, parity-checked, Hinglish parsing |
| 9 | Community feed | text-only by construction, moderated |
| 10 | HCI principles | documented per principle with code references |
| 11 | Responsive | verified 1440 px and 375 px |
| 12 | Works with no setup | no key, no account, no backend |

### 2.2 Built but not exercised

| Item | State |
|---|---|
| Remote AI integration | Complete for two providers, 67 tests against stub upstreams. **No live call ever completed** — Gemini returned `503 high demand` on every model including a minimal probe; the Anthropic account had no credit. This is why the ClickWise model exists. |
| Google sign-in | Code complete; the test browser could not surface the OAuth popup |

### 2.3 Deliberately not built

| Item | Reason |
|---|---|
| Dependence on a remote AI | Both providers refused to serve during development. A tool that stops working when someone else's server is busy is not a tool. |
| Fine-tuning a model | The judgement lives in a reviewable corpus and feature set — a property a fine-tuned model would lose. |
| User study | Not conducted. All HCI claims are design arguments, not findings. |

---

## 3. The model

**Logistic regression over 48 structural features**, fitted offline on 168
labelled messages and shipped as ~2 KB of constants.

Three layers separate a word from the score:

- **Concepts, not keywords.** 27 semantic fields matched by stem. A concept
  firing contributes nothing on its own.
- **Structure.** Is this clause *instructing* the reader? What frame is the
  concept in — demand, prohibition, reported speech, hypothetical? Does the
  sender benefit?
- **Interactions.** `demandsSensitive`, `instantRail`,
  `familiarAskWithRedFlag` — and equally `familiarAskNoRedFlag`,
  `benignTargetOnly`, `plainRequest`. Without explicit features for the
  *absence* of red flags, the model learns that asking is itself suspicious and
  flags *"Please send me the notes."*

**Severity is not confidence.** The classifier answers *is this fraud?*; using
its probability as the risk score conflates that with *what would acting cost?*
An obvious advance-fee scam is easy to recognise but costs a deliberate
payment; a terse *"send the code"* is harder to judge yet hands over the
account. Severity is decided by what the message wants; probability decides
whether we believe it.

### Measured

```
held-out (14, never seen during fitting)
  92.9% accurate · precision 100% · recall 87.5%
  100% within one band · 0 scams called Low

40-case external acceptance suite
  35/40 · 0 false positives · 0 false negatives · max 1 band off
```

Two properties matter more than accuracy, and both are asserted as tests:
**no legitimate message is flagged**, and **no scam is reported as Low.**

---

## 4. HCI work

| Principle | Applied as |
|---|---|
| **Cognitive load** | one task per screen; findings grouped; never more than six actions; progressive disclosure |
| **Visual hierarchy** | dial, then *what it asks you to do* as the largest text, then reasoning, then evidence |
| **Consistency** | one risk vocabulary, one token file; sample badges computed by the engine so they cannot drift |
| **Error prevention** | **links are inert** — a user studying live phishing cannot reach the site; text-only feed; disabled submit |
| **Feedback** | named analysis stages; counting score; optimistic likes with rollback; visible failures |
| **Accessibility** | 6.98:1 and 4.91:1 contrast (AA), keyboard throughout, `prefers-reduced-motion` |
| **User-centred** | "An OTP is the final lock on your money" — never "credential exfiltration vector" |

### Four decisions worth defending

**The product asks what the message requests, not what it contains.** The first
version scored *"Never share your OTP"* at 72 / High — it labelled safety
advice as a scam. The fix was not a longer stop-list but a different question.

**Discounted findings are shown, not hidden.** A ruled-out scam phrase appears
struck through, naming the word responsible: *"The word 'Never' turns this into
advice."* The engineering fix alone would have been invisible; surfacing it
turns a corrected defect into the clearest teaching moment in the product.

**Low Risk refuses to mean safe**, and every verdict states what it could not
check. A tool that is always certain teaches people to stop thinking.

**Privacy copy is conditional on the configuration**, so the claim can never
promise more than the build provides. Getting this wrong once — the page still
read *"nothing leaves your device"* after an AI path went in — is recorded in
the testing chapter. A false privacy claim in a security tool is not a copy bug.

---

## 5. Multilingual

582 keys × English, Hindi, Telugu — covering not just the interface but every
finding's explanation, all 30 technique names, every safe action and all 20
error states. Parity is a **test**, not a convention.

The harder half was **analysing** mixed-language messages. Indians write
`Bas apna UPI PIN enter karo` — romanised Hindi, English nouns, an acronym, in
one sentence. In English the verb leads; in Hinglish the imperative marker
follows it. The clause analyser learned those markers, and the romanised
negations (`mat`, `nahi`) that invert them.

That work caused the project's sharpest bug: adding the bare word `do` as a
Hinglish marker made the English sentence *"Do not share your CVV"* parse as a
command, and ClickWise scored its own safety advice **94 / Critical**. A fix
for one language broke the safety advice of another.

---

## 6. Testing

**175 tests pass** (215 including the Firestore emulator suite), 0 lint errors.

The 40-case acceptance suite is **external** — its messages are not in the
training corpus, and the suite asserts that before measuring anything else.

Bugs the tests caught, none found by reading the code:

| Bug | Consequence |
|---|---|
| `"customer"` / `"customs"` stem collision | every "customer support" read as a parcel scam |
| `"charges"` ≠ `"charge"` after stemming | silent miss on every fee-based scam |
| `canTake` omitted `asksAccess` | **15 corpus scams crushed to Low** |
| Probability used as severity | confidence ranked above cost |
| Bare `do` as a Hinglish marker | **own safety advice → 94 / Critical** |
| `isLocalMode` used but never declared | **blank page — build and lint both passed** |

The engineering lesson: **a green build is not evidence that the application
runs, or that it tells the truth.**

---

## 7. Limitations

- **No user study.** The main methodological gap; every HCI claim is an
  argument.
- **Vague openers.** 13 of 81 corpus scams that make no concrete request score
  Low. Every scam naming a *mechanism* is caught — that separation is tested.
  The honest fix is more training data.
- **No automated UI/E2E suite.** Browser verification was manual.
- **Hindi and Telugu naturalness unverified** by native speakers.
- **168 examples is a small world.** A scam shaped unlike anything in it will
  pass.

---

## 8. Future work

1. **A user study** with the target population — the single highest-value
   addition.
2. **Corpus growth**, especially the two-stage opener that asks for nothing in
   the first message.
3. **Native-script analysis** to match the interface's completeness.
4. **An automated E2E suite**, which two of the bugs above argue for directly.
5. **Native-speaker review** of the Hindi and Telugu copy.

---

## 9. Conclusion

ClickWise analyses a message by asking what it demands rather than what it
says, explains every verdict in the reader's own language, and admits what it
cannot know. The analyser is an AI built for this problem from scratch — 48
features, 168 labelled messages, no API and no cost — measured on data it never
saw, with the failures documented rather than smoothed over.

That it needs no key, no account and no network is not a compromise forced by
circumstance. It is what makes the tool usable by the people most exposed to
these frauds.

---

### Appendix — Documentation

| Document | Contents |
|---|---|
| [`README.md`](README.md) | Index and quick start |
| [`01-overview.md`](01-overview.md) | Problem, idea, scope |
| [`02-the-model.md`](02-the-model.md) | **The AI: features, corpus, results, limits** |
| [`03-hci-design.md`](03-hci-design.md) | **Seven principles, Nielsen evaluation** |
| [`04-multilingual.md`](04-multilingual.md) | **Three languages and Hinglish analysis** |
| [`05-architecture.md`](05-architecture.md) | Modules, data flow, contracts |
| [`06-testing.md`](06-testing.md) | 175 tests, acceptance suite, bugs found |
| [`07-user-guide.md`](07-user-guide.md) | How to use every screen |
| [`08-setup.md`](08-setup.md) | Running, retraining, deploying |
