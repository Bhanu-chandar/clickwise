# 8. Setup

## 8.1 Run it

```bash
cd clickwise
npm install
npm run dev          # http://localhost:5173
```

**That is the whole setup.** No API key, no account, no backend. The ClickWise
model runs in the page, and the analyser, library and quiz work immediately.

```bash
npm run build        # static site in dist/
npm run preview      # serve the production build
npm test             # 175 tests
npm run lint
```

## 8.2 Retraining the model

```bash
npm run train
```

Edit `training/corpus.mjs`, run it, and read what it prints: held-out accuracy,
band accuracy, scams-called-Low, and every mistake by name. It writes
`src/engine/nlp/weights.js` and **fails** if a held-out example has leaked into
the training set.

Then run `npm test` — the suite asserts the performance floors, so a corpus
change that makes the model worse is caught immediately.

## 8.3 Deploying

The build output is a static site. Any static host works; no server-side
component is required.

```bash
npm run build
# deploy dist/
```

## 8.4 Optional: the community backend

With no configuration, the community runs in **local mode** — real accounts and
posts in the browser's storage, with a banner saying nothing posted there
reaches anyone else.

To share it between people, create a Firebase project and copy the web config
into `.env.local` (see `.env.example`), then enable Email/Password and Google
sign-in, and deploy `firestore.rules`.

```bash
npm run emulators    # terminal 1 — try it with no cloud project
npm run test:rules   # terminal 2 — 40 security-rule tests
```

## 8.5 Optional: a remote AI

Not required, and not used in the final build. If you want one, export a key
for either supported provider and start the service — the browser never sees
it:

```bash
export GEMINI_API_KEY=...        # free tier: aistudio.google.com/apikey
npm run ai-proxy                 # :8787
echo 'VITE_AI_ANALYSIS_ENDPOINT=http://localhost:8787/analyse' > .env.local
```

Then restart `npm run dev`. The service verifies the model against your account
at startup and prints the alternatives if it is unavailable. Full configuration
is in `.env.example`.

Without a key, `npm run ai-stub` + `npm run ai-proxy:stub` exercise the same
path against a stub that evaluates nothing — and the interface labels its
verdict loudly as a stub so it can never be mistaken for an analysis.

## 8.6 Security checklist before going live

- [ ] No key under any `VITE_` name — those are compiled into the public bundle
- [ ] `firestore.rules` deployed (not left in test mode)
- [ ] Authorized domains limited to domains you own
- [ ] `.env.local` not committed (it is gitignored)
- [ ] A moderator granted via `npm run moderate grant`
