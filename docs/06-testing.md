# 6. Testing

## 6.1 Results

```bash
npm test                  # 175 tests, no setup and no API key
```

```
tests/logic.test.mjs        30/30   validation, privacy shaping, scoring
tests/local.test.mjs        22/22   local-mode backend
tests/frames.test.mjs       18/18   demand vs advice vs reported speech
tests/localModel.test.mjs   28/28   the ClickWise classifier
tests/acceptance.test.mjs   10/10   the 40-case external suite
tests/ai.test.mjs           23/23   remote AI service, against a stub
tests/gemini.test.mjs       18/18   Gemini provider, against a stub
tests/aiClient.test.mjs     26/26   response validation, quote location
tests/rules.test.mjs        40/40   firestore.rules (needs the emulator)
──────────────────────────────────
                           215/215
```

**0 lint errors.** Build clean. **582 i18n keys × 3, 0 missing.**

## 6.2 The 40-case acceptance suite

An **external** evaluation set covering ten categories: bank fraud, UPI, OTP,
jobs, investment, delivery, government impersonation, social engineering,
context tests and edge cases.

These messages are **not** in the training corpus, and the suite asserts that
before it measures anything else — a test set the model was fitted on measures
nothing.

```
PASSED 35/40  (87.5%)

false positives:        0
false negatives:        0
maximum disagreement:   1 band
```

| Property asserted | Why |
|---|---|
| No legitimate message is flagged | a false alarm loses the user |
| No scam is reported as Low | the only error that costs money |
| Every flagged verdict explains itself | findings, summary, actions, limits |
| Instructions inside a message never steer the verdict | prompt injection |
| Hinglish is analysed, not shrugged at | test 34 |
| A conversation is judged as a whole | only the last line of test 35 asks |
| An empty message is rejected without analysis | input validation |

### The five disagreements

All are **one band**, and four are a definitional split rather than an error:
the suite assigns CRITICAL to advance-fee payments, while ClickWise reserves it
for *one action completes the theft* — a credential, a device, or an instant
payment rail. Test 2 is a genuine under-call: fake transaction alerts sit at
p = 0.40.

Scores were **not** adjusted to match labels.

## 6.3 What the model tests prove

| Property | Case |
|---|---|
| The original defect stays fixed | *"dont send me OTP"* → Low |
| Advice is not an attack | four safety messages full of scam words → Low |
| Notifications are not requests | a real bank OTP SMS → Low |
| Reported speech is not a demand | *"a man called and asked me to…"* → Low |
| **Scams with no scam vocabulary are caught** | the relative on a new number → Critical |
| Ordinary conversation is not flagged | five everyday messages → Low |
| Family money asks are not treated as scams | *"Mummy please send 500"* → not High |
| …but a red flag escalates them | new number + secrecy + hurry → Critical |
| **Every scam naming a mechanism is caught** | 57 of 57 — none Low |
| Findings quote text actually in the message | no invented evidence |
| A Low verdict explains **why** | not a bare assertion |

## 6.4 Bugs the tests caught

Each changed the code. None was found by reading it.

| Bug | Found by | Consequence |
|---|---|---|
| *"Never share your OTP"* scored 72 / High | user report | **safety advice labelled a scam** |
| Negation reached across a comma | frame test | a real demand would have scored Low |
| `"customer"` / `"customs"` stem collision | acceptance suite | every "customer support" read as a parcel scam |
| `"charges"` ≠ `"charge"` after stemming | acceptance suite | silent miss on every fee-based scam |
| `"₹25"` tokenised as one unit | acceptance suite | matched no money concept |
| `canTake` omitted `asksAccess` | corpus audit | **15 scams crushed to Low** |
| Probability used as severity | acceptance suite | confidence ranked above cost |
| Bare `do` as a Hinglish marker | regression test | **own safety advice → 94 / Critical** |
| `isLocalMode` used but never declared | browser | **blank page — build and lint both passed** |
| Page claimed "nothing leaves your device" with AI on | browser | **a false privacy claim** |

The last two are the engineering lesson of this project: **a green build is not
evidence that the application runs, or that it tells the truth.**

## 6.5 Manual verification

Driven through the real interface, not the module:

- Analyser at 1440 px and 375 px — no horizontal scroll at either
- Prompt injection through the actual form → **Critical 96**
- A genuine bank OTP SMS through the actual form → **Low**
- Language switch to Telugu mid-session — verdict, findings and advice all
  re-render in Telugu
- Empty input: button disabled; whitespace-only: refused; 9,000 characters:
  clamped to 5,000 with the counter warning first
- Community: register → post → like → comment → reload → delete, in local mode

## 6.6 Honest limitations

- **No automated UI/E2E suite.** Browser verification was manual. Two of the
  bugs above prove this is a real gap.
- **No user study.** Every HCI claim is a design argument, not a finding.
- **The vague class.** 13 of 81 corpus scams that make no concrete request
  score Low. Documented in [Chapter 2](02-the-model.md), not hacked around —
  the honest fix is more training data.
- **Hindi and Telugu naturalness unverified.** Parity is automated; fluency was
  not reviewed by native speakers.
- **The remote AI has never completed a live call.** Both providers refused
  during development. Its integration is tested only against stubs.
