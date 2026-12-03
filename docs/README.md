# ClickWise — Documentation

**Interactive Digital Scam Awareness Assistant**
Theme: *Surakshit Bharat* · Course: Human–Computer Interaction

---

## What this project is

A web application that reads a suspicious message and tells the person in front
of it what the message is **asking them to do**, who benefits if they comply,
and what to do instead — in English, Hindi or Telugu.

Three things make it what it is:

| | |
|---|---|
| **1. An AI we built ourselves** | A classifier trained on 168 labelled messages, running entirely in the browser. No API, no key, no account, no cost. [→ 02](02-the-model.md) |
| **2. HCI as the design method** | Seven principles applied deliberately, with the reasoning recorded and the trade-offs named. [→ 03](03-hci-design.md) |
| **3. Three languages, in full** | 582 keys × 3. Not just the buttons — the reasoning, which is the part that transfers understanding. [→ 04](04-multilingual.md) |

---

## Read in this order

| # | Document | What it covers |
|---|---|---|
| 1 | [Overview](01-overview.md) | The problem, the idea, what was built |
| 2 | **[The ClickWise Model](02-the-model.md)** | **Our own AI: features, corpus, training, measured results** |
| 3 | **[HCI Design](03-hci-design.md)** | **The seven principles and where each one lives in the code** |
| 4 | **[Multilingual](04-multilingual.md)** | **How three languages were done properly** |
| 5 | [Architecture](05-architecture.md) | Modules, data flow, the optional AI seam |
| 6 | [Testing](06-testing.md) | 175 tests, the 40-case acceptance suite, honest limits |
| 7 | [User Guide](07-user-guide.md) | How to use every screen |
| 8 | [Setup](08-setup.md) | Running it, deploying it, retraining the model |

**[Project Report](ClickWise-Project-Report.md)** — the formal write-up.
**[Presentation](ClickWise-Presentation.pptx)** — the slide deck.

---

## Run it

```bash
cd clickwise
npm install
npm run dev
```

Open <http://localhost:5173>. **That is the whole setup.** No API key, no
account, no backend. The model runs in the page.

## The numbers

| | |
|---|---|
| Model | Logistic regression, 48 structural features |
| Training corpus | 168 labelled messages (+14 held out) |
| Held-out accuracy | 92.9% · precision 100% · recall 87.5% |
| Held-out bands | 78.6% exact · **100% within one level** · **0 scams called Low** |
| 40-case acceptance | **35/40** · **0 false positives** · **0 false negatives** |
| Tests | **175 passing**, 0 lint errors |
| Languages | 3 (English, Hindi, Telugu) · 582 keys each, parity-checked |
