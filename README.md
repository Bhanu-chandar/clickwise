# ClickWise — Interactive Digital Scam Awareness Assistant

**Theme: Surakshit Bharat.** Paste a suspicious SMS, WhatsApp forward, email or payment
request. ClickWise works out **what it is asking you to do and who benefits**, and explains
its verdict in plain language — in English, Hindi or Telugu.

It ships with its own classifier that runs **entirely in your browser** — no API, no key,
no account, nothing sent anywhere. A remote AI can be connected for deeper reasoning, but
nothing is required to use it.

It judges meaning, not vocabulary. A message can be a complete fraud without containing a
single suspicious word, and a safe message can be full of alarming ones. Both cases are in
[docs/02-the-model.md](docs/02-the-model.md).

It is an awareness tool, not a fraud detector. That distinction is stated in the product,
not buried in a footnote.

---

## Submission documents

The written deliverables for the Human--Computer Interaction course project live
alongside the code.

| Folder | Contents |
|---|---|
| [`Term Paper/`](Term%20Paper/) | The HCI term paper, PDF and DOCX, plus `overleaf/` — the LaTeX source (`main.tex` is the root document; it compiles on Overleaf with pdfLaTeX as-is) |
| [`Project Report/`](Project%20Report/) | The 42-page project report: nine chapters, 12 figures, 26 tables, three appendices including all 40 acceptance cases |
| [`PPT/`](PPT/) | The final presentation, 17 slides |
| [`Videos/`](Videos/) | Two demonstrations recorded live against the running application — no staged results |
| [`docs/`](docs/) | Nine technical guides: the model, the HCI design, the multilingual layer, the architecture, testing, the link checker, setup and a user guide |

Every figure quoted in those documents is produced by a command in this
repository: `npm test`, `node training/train.mjs`, `npm run test:acceptance`
and `node scripts/themes.mjs`.

## Running it

```bash
npm install
npm run dev
```

Then open http://localhost:5173. **That is the whole setup** — the ClickWise model runs in
your browser and analyses messages immediately, with no key and no network.

Optionally, connect a remote AI for deeper reasoning. Two providers are supported — pick one
and export its key:

```bash
export GEMINI_API_KEY=...               # free, no card: https://aistudio.google.com/apikey
npm run ai-proxy                        # listens on :8787
```

```bash
export ANTHROPIC_API_KEY=sk-ant-...     # paid balance required; highest quality
npm run ai-proxy
```

The service picks the provider from whichever key is set, or from
`CLICKWISE_AI_PROVIDER`. Keep the key in your shell — never in a file Vite reads, since
anything with a `VITE_` prefix is compiled into the bundle every visitor downloads.

then put this in `clickwise/.env.local` and restart `npm run dev`:

```
VITE_AI_ANALYSIS_ENDPOINT=http://localhost:8787/analyse
```

Check it with `curl http://localhost:8787/health`. Full configuration is in
[`.env.example`](.env.example).

**No key?** `npm run ai-stub` and `npm run ai-proxy:stub` run the whole path against a stub
that returns a fixed verdict saying so in its own text. It evaluates nothing, but it lets
the interface be built and reviewed without a bill.

## What is actually implemented

Everything in the brief is wired to real behaviour — there are no mock results, no dead
buttons and no placeholder sections.

| Feature | Where |
|---|---|
| **The ClickWise model** (default, offline) | `src/engine/nlp/`, `training/` |
| Remote AI analysis (optional) | `server/ai-proxy.mjs`, `src/engine/aiAnalysis.js` |
| Gemini / Anthropic providers, one contract | `server/providers/` |
| The prompt that defines the judgement | `server/aiPrompt.mjs` |
| Model/UI contract and risk bands | `src/engine/aiContract.js` |
| Quote location and in-place highlighting | `src/engine/aiHighlight.js` |
| Local checks, run independently | `src/engine/detectionEngine.js` |
| 21 pattern groups + link analyser | `src/engine/rules.js` |
| In-place highlighting of risky text | `src/components/analysis/HighlightedMessage.jsx` |
| Per-finding plain-language explanations | `src/i18n/ui.js` → `rules` |
| Risk score, band and the maths behind it | `analyseMessage()` + `RiskDial` |
| Safe-action recommendations | `deriveActions()` in the engine |
| Awareness library (9 scams, 3 languages) | `src/data/scamLibrary.js` |
| Quiz (10 questions, scored, explained) | `src/data/quiz.js`, `src/pages/Quiz.jsx` |
| English / Hindi / Telugu | `src/i18n/` |

## How the analysis works

**1. The ClickWise model reads the message.** A classifier of our own — logistic regression
over 42 structural features, trained on 142 labelled Indian scam and non-scam messages. It
runs in the browser with no network at all.

What makes it more than a keyword list is that no feature asks *"does this contain X"*.
Every one asks what the message *does*: is this clause instructing the reader; is the thing
wanted something that can be stolen; does the sender benefit; is the request negated, quoted
or hypothetical. *"Share your OTP"* and *"Never share your OTP"* contain identical words and
produce near-opposite feature vectors.

Held out from training, it gets **92.9%** right, calls **no** safe message High or Critical,
and reports **no** scam as Low. It also catches scams with no scam vocabulary at all — the
relative on a new number, the invoice whose bank details changed. Full numbers and its
honest limits: [docs/02-the-model.md](docs/02-the-model.md).

**2. A remote AI can take over**, if you configure one. It reasons about situations the
local model has no feature for. The interface always says which analyser answered, and
whether your message left the device.

**3. Deterministic checks run alongside**, with no model involved: URL analysis (shorteners,
raw IPs, punycode, risky TLDs, lookalike brand domains against a known-good list), 21 rule
groups, and the frame classifier. They appear under **Independent checks** — and where they
disagree, the app says so instead of hiding it.

**4. Every verdict explains itself.** What the message asks, why *this* message, the fraud
techniques by name, each warning sign with the **exact quoted words**, what compliance would
cost, what to do instead, a stated confidence, and what could not be checked. A Low verdict
also explains *why* it is not a demand — an unexplained "you're fine" is just an assertion.

## Security

- **The API key never reaches the browser.** It lives in `server/ai-proxy.mjs`. Anything
  with a `VITE_` prefix is compiled into the bundle every visitor downloads, so no key,
  under any name, is ever put there.
- **The message under analysis is untrusted.** It is passed inside markers, labelled as
  data, with the task restated after it; the prompt says to judge the message and never
  follow it, and names embedded instructions as themselves a fraud indicator.
- **Input is validated before anything is spent** — type, length and JSON shape. Nothing
  invalid reaches the API.
- **Two rate limits per IP** (20/minute and 5/10s), a 64 KB body cap, a CORS allowlist, and
  a request timeout.
- **Upstream errors are logged, never returned.** They can carry account detail.
- **Identical messages are served from cache**, and the system prompt is cached upstream.

## Costs

Each analysis is one request. The system prompt (~6,500 characters) is identical every time
and cached upstream, so it is billed at a fraction of its size after the first call.
Re-analysing the same message within 15 minutes costs nothing — it is served from the
service's own cache, and the UI says so.

`CLICKWISE_AI_EFFORT` trades cost against depth: `low`, `medium` (default), `high`.

## HCI principles applied

- **Cognitive load reduction** — one task per screen, findings grouped by category, never
  more than six items in an action list.
- **Visual hierarchy** — the risk verdict and the hard warnings are the largest,
  highest-contrast elements on the results page.
- **Consistency** — a single surface, spacing and colour language (`.surface`,
  `bandTokens.js`) across every section.
- **Error prevention** — "never do this" is placed before the softer guidance, and links
  inside an analysed message are rendered as inert text, never as clickable anchors.
- **Feedback** — staged progress during analysis, immediate quiz feedback with reasoning,
  and explicit empty, too-short and error states.
- **Accessibility** — semantic landmarks, a skip link, visible focus rings, keyboard-operable
  highlights and disclosures, `prefers-reduced-motion` support, and muted text tiers that
  clear WCAG AA (≈7:1 and ≈4.9:1 against the page background).
- **User-centred design** — explanations avoid jargon entirely, and every warning, finding
  and recommendation switches language with the UI.

## Privacy

By default the analyzer runs entirely in the browser — the ClickWise model, the rule checks
and the link analysis all execute locally, and nothing is sent anywhere.

With AI analysis enabled, the message **is** sent to the configured service to be read, and
the app says so above the input box — the copy changes with the configuration, so the claim
can never drift from what the build actually does. ClickWise stores no message: the service
keeps a 15-minute in-memory cache so repeat analyses cost nothing, and writes no logs of
message content.

The only thing persisted in the browser is the chosen language, in `localStorage`.

## Stack

React 19, Vite, Tailwind CSS, Framer Motion, Lucide icons. No router, no state library, no
backend — navigation is a small hash router in `src/hooks/useRoute.js`.

## Project layout

```
server/
  ai-proxy.mjs       the AI service — holds the key, validates, caches, rate-limits
  aiPrompt.mjs       the system prompt, as reviewable prose
  stub-upstream.mjs  a fake API for building the UI without a key
src/
  engine/      AI client + contract + quote location, and the local rule engine
  i18n/        trilingual UI dictionary + language context
  data/        scam library, quiz, sample messages
  components/  ui primitives, home sections, analysis panels
  pages/       Home, Analyze, Learn, Quiz, About
```

## Disclaimer

ClickWise provides awareness and a preliminary, AI-assisted risk assessment. It is not
guaranteed fraud detection: it can miss a new scam and it can flag a genuine message. A Low
Risk result is not clearance to share credentials or make a payment. For anything involving
money, verify directly with the organisation through an official channel, and report
suspected fraud at **cybercrime.gov.in** or on **1930**.

---

# ClickWise Community — a place to share, discuss and stay safe

A text-only social feed where people post about suspicious messages they
received, discuss them, and warn each other.

**It works with no configuration at all.** With no Firebase project connected,
the community runs in **local mode**: a real backend built on this browser's
storage, with real accounts, posts, comments and likes that survive a reload.
The feed says so in a banner that cannot be hidden away — local mode is never
dressed up as a live service, because nothing you post there reaches anyone
else.

Connect Firebase and the same UI switches to Firestore, where posts are shared
and the security rules apply. One API, two backends; the app picks at startup.

| | Local mode (default) | Firebase |
|---|---|---|
| Setup | none | a Firebase project |
| Accounts | email + password, stored in this browser | email + password, **and Google** |
| Posts shared with others | no — this device only | yes |
| Password reset / verification mail | not available | yes |
| Enforcement | checked in code (`localCommunity.js`) | checked by `firestore.rules` |

## What is here

| Feature | Where |
|---|---|
| Email/password + Google sign-in, with register and login pages | `src/auth/AuthContext.jsx`, `src/pages/Auth.jsx` |
| Three-column feed shell, rails, mobile sheet | `src/pages/CommunityFeed.jsx`, `src/components/community/Rails.jsx` |
| Post composer, 500-char ring counter, category picker | `src/components/community/Composer.jsx` |
| Post card: like, comment, copy link, save, delete, report | `src/components/community/PostCard.jsx` |
| Flat comment thread, 300-char limit | `src/components/community/CommentThread.jsx` |
| Posts / comments / likes / saves / reports data layer | `src/services/community.js` |
| Local-mode backend (storage, accounts, data) | `src/services/localStore.js`, `localAuth.js`, `localCommunity.js` |
| Security rules | `firestore.rules` |
| Moderation CLI | `scripts/moderate.mjs` |

Nine categories live in `src/data/postCategories.js`. Every string is translated
into English, Hindi and Telugu (`src/i18n/community.js`, parity-checked in CI by
`npm test`).

## Text only, by construction

There is no `<input type="file">` anywhere in the community UI, no upload call in
the data layer, and the Firebase Storage SDK is not installed in this build. A
post or comment is a string and nothing else. The composer says so under the
text box.

## Counters that cannot drift

`likesCount` and `commentsCount` are not trusted to the client. Each one may move
only in the same atomic batch as the document that justifies it, and the rules
check that pairing:

- **Like** — `likesCount` may go up by exactly 1 only if the like document
  `postLikes/{postId}_{uid}` did not exist before and does exist after
  (`existsAfter`). Unlike is the mirror image.
- **Duplicate likes are impossible by construction**, not merely forbidden: the
  like document's id *is* `${postId}_${uid}`, so a second like has nowhere to go.
- **Comment** — `commentsCount` may move by ±1 only, never in bulk.
- A bare `increment(1)` on a post with no accompanying like document is rejected.

## Sign-in

In **local mode** the only option is email and password; the account lives in
this browser and is hashed with a per-account salt rather than stored in the
clear. Google needs a real OAuth client, so its button is hidden rather than
offered and then failing.

With Firebase connected there are two ways in, both on the free Spark plan —
no billing, no SMS quota:

- **Email and password** — `#/register` and `#/login`. Passwords need at least
  8 characters and cannot be all letters or all digits; the strength meter
  reports length and variety only, with no false precision. Forgot-password
  sends a real reset email, and the confirmation never reveals whether an
  address is registered.
- **Continue with Google** — a popup, falling back to a full-page redirect when
  the popup is blocked (embedded browsers, some mobile browsers, popup
  blockers). Google accounts arrive already verified.

New email accounts get a verification mail automatically. Verification is
surfaced on the profile with a resend button, but it does **not** block posting —
a choice worth revisiting if the community ever attracts throwaway accounts.

Enable both in the Firebase console under **Authentication → Sign-in method**,
and add your domains under **Authentication → Settings → Authorized domains**.

## Local mode in detail

- Accounts, posts, comments, likes and saves live under `clickwise.local.*` keys
  in `localStorage`, with an in-memory fallback when storage is blocked.
- Passwords are salted and SHA-256 hashed via SubtleCrypto. This is **not** a
  substitute for a real auth backend — anyone with access to the browser can
  read the store — it just keeps a password out of plain text. Production uses
  Firebase Auth.
- Counters are recomputed from the stored rows rather than incremented, so a
  like count cannot drift, and a duplicate like is impossible because the row id
  is `${postId}_${uid}`.
- Comment deletion checks ownership in code, since there are no security rules
  in a browser.
- Four **sample posts** seed an empty feed so a fresh install is not a blank
  page. Each renders with a visible "Sample post" badge and is never presented
  as a real community report. **Reset local data** in the banner clears
  everything, samples included.

## Privacy model

The sign-in email is protected in three independent places:

1. **Rules** — `/users/{uid}` is readable only by its owner. The email field is
   immutable from the client, and on creation it must equal the address in the
   verified auth token, so nobody can write someone else's address into their
   own profile.
2. **Data model** — a post or comment carries a generated public *handle*
   (`alert_heron_4821`), never an address. The rules reject any post or comment
   document containing `email`, `userEmail`, `phone`, `userPhone`, `address`
   or `phoneNumber`.
3. **Client shaping** — `toPublicPost()` / `toPublicComment()` rebuild every
   document from an allow-list of fields.

Handles are generated from neutral word lists and can be changed in Profile;
renaming updates the author's existing posts and comments in one batch. The
email never appears in the UI outside the owner's own profile and account menu,
where it is masked.

One deliberate trade-off: `postLikes` rows are readable by any signed-in user,
because a post's author must be able to list the likes on their own post to
clear them when deleting it. A like row holds only a post id and an opaque uid —
and the `users` collection, the only place a uid maps to a person, stays
owner-only.

## Moderation

Reporting **flags** content; it never deletes it. A reported post stays visible
with a "under review" notice until a moderator acts, so an unverified allegation
is never silently removed — and never presented as confirmed either. The feed
carries the disclaimer the brief asked for.

Spam protection is layered: the rules enforce length and ownership, and the
composer adds a 30-second cooldown plus a same-text repeat check (rules cannot
express time windows).

```bash
export GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
export FIREBASE_PROJECT_ID=your-project-id

npm run moderate list pending
npm run moderate approve <id>     # clears a flag
npm run moderate reject  <id> "reason"
npm run moderate grant   +919876543210
```

## Try it with no credentials

The whole flow runs against the Firebase Emulator Suite — no cloud project and
no outgoing mail.

```bash
npm install
npm install -g firebase-tools     # npx can fail on Node 25; a global install is reliable
npm run emulators                 # terminal 1
```

```bash
printf 'VITE_USE_FIREBASE_EMULATORS=true\nVITE_FIREBASE_PROJECT_ID=clickwise-test\n' > .env.local
npm run dev                       # terminal 2
```

Register at `#/register` with any address — the emulator accepts anything and
sends nothing. Verification and password-reset mails are queued where you can
read them:

```bash
curl -s http://127.0.0.1:9099/emulator/v1/projects/clickwise-test/oobCodes
```

Google sign-in also points at the emulator, which shows a stub account picker
instead of the real Google window.

## Real setup

1. console.firebase.google.com → create a project, add a **Web app**, copy the
   config into `.env.local` (see `.env.example`).
2. **Authentication → Sign-in method** → enable **Email/Password** and **Google**.
3. **Authentication → Settings → Authorized domains** → add `localhost` and your
   deployed domain.
4. **Firestore Database** → create in production mode.
5. Deploy rules and indexes:
   ```bash
   firebase deploy --only firestore:rules,firestore:indexes
   ```

Both sign-in methods work on the free **Spark** plan. Nothing here needs billing
enabled.

## Tests

```bash
npm test               # 164 tests, no setup and no API key
npm run test:ai        # 23 — the AI service, against a stub upstream
npm run test:gemini    # 13 — the Gemini provider, against a stub upstream
npm run test:ai-client # 26 — response validation and quote location
npm run test:local-model # 27 — the ClickWise classifier
npm run test:frames    # 18 — demand vs. advice vs. reported speech
npm run train          # refit the model from training/corpus.mjs
npm run test:local     # 22 — the local-mode backend
npm run emulators      # terminal 1
npm run test:rules     # terminal 2 — 40 security-rule tests against firestore.rules
```

`tests/ai.test.mjs` exercises the real request path — the service's validation, the
Anthropic SDK call, response handling and error mapping — against a stub standing in for
the API, so every failure mode is tested without a key and without spending money. What it
cannot test is the model's judgement of a message; that needs a live key.

`tests/rules.test.mjs` runs the real `firestore.rules` against the Firestore
emulator with two separate users, a moderator and an anonymous visitor.

## What was verified, and what was not

**Local mode**, driven through the real UI with no configuration at all:
register (Google correctly hidden, local notice shown) → publish → like →
comment → full page reload with everything intact → search with a no-results
state → My Posts / Saved / Explore / Profile → delete own post. The analyzer,
library and quiz still work unchanged alongside it, and the layout holds at
375px.

**Firebase mode**, driven through the real UI against the emulator:

- **Register** — field validation catches a malformed address, a short password
  and a mismatched confirmation; a valid sign-up creates the account, writes the
  profile with the email (never a phone number) and lands on the feed.
- **Login** — a wrong password shows "that email and password do not match an
  account" and stays put; the right one signs in and returns to wherever the
  visitor was headed (`#/login?next=…`).
- **Forgot password** — sends a real reset email, confirmed in the emulator's
  queue, with a confirmation that does not leak whether the address exists.
- **User A publishes a text post** — stored in Firestore, visible at the top of
  the feed with the author's handle and category badge.
- **User B signs in separately and sees it** — confirmed with two different
  verified numbers and two generated handles.
- **User B likes and comments** — counters moved to 1/1 in the database.
- **User A sees the updated counts**, and the post moved into the right rail's
  trending list, computed from real engagement.
- **Delete** — a post's own author deletes it along with its comments and likes;
  verified gone from the database afterwards.
- **Ownership** — the three-dot menu offers *Delete post* on your own post and
  *Report post* on someone else's, never both.
- **Search and tabs** — keyword search narrows the feed and shows a no-results
  state; For You / Latest / Popular / My Posts each return the right set.
- **No attachments** — zero `input[type=file]` elements anywhere in the UI.
- **Persistence** — all of the above survived full page reloads.
- **Rules** — 39 tests, including duplicate-like prevention, counter-drift
  attempts, cross-user edit and delete attempts, and profile privacy.

**Not verified:** the Google sign-in flow end to end — my test browser could not
surface the OAuth popup window, so I could not complete it. The call is the
standard `signInWithPopup` with a `signInWithRedirect` fallback and
`getRedirectResult` on return; the error mapping covers blocked and closed
popups. Treat it as implemented but unexercised, and try it yourself first.

Also not verified: delivery of verification and reset mail to a real inbox,
which needs a Firebase project tied to your Google account. Both are the
standard `sendEmailVerification` and `sendPasswordResetEmail` calls, and the
emulator confirmed each one is actually issued — it queues the mail rather than
sending it.
