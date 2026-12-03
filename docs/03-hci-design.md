# 3. HCI Design

> The user is frightened, in a hurry, and may have no technical background.
> Every decision below follows from that one sentence.

---

## 3.1 Cognitive load reduction

A person deciding whether to trust a message has seconds and little working
memory to spare. The interface spends it carefully.

- **One task per screen.** Analyze does nothing but analyse. No sidebar of
  unrelated features, no upsell, no notifications.
- **Findings grouped by category** — credentials, money, pressure, identity —
  so six items are read as three groups.
- **Never more than six items** in an action list. Beyond that, people stop
  reading and start skimming.
- **Progressive disclosure.** Each finding is a one-line title; the reasoning
  and the quoted evidence appear only when opened.
- **The score is a single number**, not a table of weights. The breakdown is
  available, not imposed.

## 3.2 Visual hierarchy

The eye should land in the order the information matters.

1. **The risk dial** — large, coloured, animated once. The verdict.
2. **"What this message asks you to do"** — the largest *text* on the page,
   above the explanation.
3. The explanation, then the evidence, then the actions.

> A number tells someone how worried to be. A sentence tells them what is being
> done to them. That is why the sentence is bigger than the explanation.

Colour is used as one signal among several, never alone: every band also has a
distinct icon and a text label, so the verdict survives colour blindness and a
dark room.

## 3.3 Consistency

- **One risk vocabulary** everywhere: Low / Medium / High / Critical, with the
  same colour, icon and wording on the analyser, the sample list, the library
  and the community feed.
- **One source of truth for band appearance** (`bandTokens.js`), so a colour
  cannot drift between two screens.
- **Sample risk badges are computed by the engine itself**, not typed into the
  data file — a badge can never disagree with what the analyser reports for
  that message.
- The same card, the same spacing and the same type scale across all five
  screens.

## 3.4 Error prevention

The strongest HCI measure in the product is a thing the user *cannot* do.

**Links are inert.** `HighlightedMessage.jsx` renders every URL as a `<button>`
that scrolls to its explanation. A person studying a live phishing message
cannot accidentally reach the phishing site. This single constraint prevents
the exact harm the tool exists to warn about.

Others:

- **The analyse button is disabled** until there is something to analyse, so
  the empty-input error never occurs.
- **Input is capped at 5,000 characters** with a live counter that changes
  colour before the limit, not after it.
- **Messages too short to judge are refused** with an explanation, rather than
  given a confident verdict on no evidence.
- **The community feed is text-only by construction.** No image, video or file
  upload exists, so a scam screenshot with a live QR code cannot spread
  through it.

## 3.5 Feedback

- **Named analysis stages** rather than a spinner: *reading the message*,
  *working out what it asks for*, *checking who benefits*. The stages are real
  phases of the analysis, shown slowly enough to be read.
- **The score counts up** rather than appearing. The result feels measured, not
  asserted.
- **Optimistic likes with rollback** — the interface responds instantly and
  corrects itself if the write fails.
- **Failures are visible.** When a delete fails, the user is told. Nothing
  fails silently.
- `prefers-reduced-motion` is honoured throughout.

## 3.6 Accessibility

| | |
|---|---|
| Contrast | Measured 6.98:1 and 4.91:1 against the page — both clear WCAG AA |
| Critical band | 8.03:1 — clears AAA |
| Keyboard | Every control reachable and operable; visible focus rings |
| Screen readers | `aria-live` on the counter and results; `aria-expanded` on disclosures |
| Motion | `prefers-reduced-motion` disables the dial animation and transitions |
| Touch targets | Minimum 44 px on mobile |
| Layout | Verified at 1440 px and 375 px with no horizontal scroll |

## 3.7 User-centred design

### Language rules we held to

| Rejected | Used |
|---|---|
| "Suspicious TLD detected" | "Uses a cheap, heavily abused domain ending" |
| "Phishing attempt identified" | "Asks for an OTP or verification code" |
| "Urgency heuristic matched" | "Creates artificial urgency" |
| "Credential exfiltration vector" | "Anyone with this code can empty your account right now" |

Every explanation answers *why it matters to you*, not *what the system
detected*.

### Four decisions worth defending

**The product asks what the message requests, not what it contains.** The first
version matched phrases, so *"Never share your OTP"* scored 72 / High — it
labelled safety advice as a scam. The fix was not a longer stop-list but a
different question. [Chapter 2](02-the-model.md).

**Discounted findings are shown, not hidden.** When a scam phrase is ruled out,
it appears struck through under *"Looked at, but not counted"*, naming the word
responsible: *"The word 'Never' turns this into advice."* The engineering fix
alone would have been invisible — a number changing from 72 to 0 teaches
nothing. Surfacing it turns a corrected defect into the clearest teaching
moment in the product.

**Low Risk refuses to mean "safe".** The engine's limits are stated at the
point of use: *"ClickWise found no known scam pattern in this message. New
scams appear constantly."* An over-confident green result would be worse than
no product at all.

**Every verdict admits what it could not check.** A stated confidence, and a
*Limits of this analysis* section naming what is unknowable — whether the
number really belongs to the bank, whether the reader was expecting the
message. A tool that is always certain teaches people to stop thinking.

### Privacy, stated accurately

The analysis runs in the browser and nothing is uploaded — and the interface
says exactly that. If a remote AI is ever configured, the copy **changes with
the configuration**, so the claim can never promise privacy the build does not
provide.

Getting this wrong once is recorded in [Chapter 6](06-testing.md): the page
still read *"nothing leaves your device"* after an AI path went in. A false
privacy claim in a security tool is not a copy bug.

## 3.8 Evaluation against Nielsen's heuristics

| Heuristic | How it is met |
|---|---|
| Visibility of system status | Named stages, live counter, animated score, explicit failures |
| Match with the real world | "The part before the first slash is who you are talking to" |
| User control and freedom | Clear, Start over, re-analyse; nothing is irreversible |
| Consistency and standards | One band vocabulary, one token file, one card pattern |
| Error prevention | Inert links, disabled submit, capped input, text-only feed |
| Recognition over recall | Evidence marked **in the message**, not described elsewhere |
| Flexibility and efficiency | ⌘/Ctrl+Enter to analyse; one-click real-world samples |
| Aesthetic and minimalist design | One task per screen, progressive disclosure |
| Help users recover from errors | Every failure names a cause and a next step |
| Help and documentation | The library and quiz *are* the help, not a manual |

## 3.9 Known HCI limitations

- **No user study.** Every claim here is a design argument, not an empirical
  finding. This is the project's main methodological gap.
- **No accessibility audit with real assistive technology.** Contrast and
  keyboard operation were verified; screen-reader behaviour was not tested with
  an actual screen-reader user.
- **Hindi and Telugu copy was not reviewed by native speakers.** Parity is
  automated; *naturalness* is not verified.
