# 9. Link Checker

> Paste a web address and find out who you would really be talking to. The link
> is never opened, never contacted, and never made clickable.

---

## 9.1 Why a separate tool

The message analyser treats a link as one signal among many. But most people
who fall for a phishing link do so for a single, teachable reason: **they read
the wrong part of the address.**

```
https://sbi.secure-login.verify-kyc.xyz/account/update
       └── what the eye reads ──┘        └── where you actually go
```

Everything before the registered domain is chosen freely by whoever owns that
domain. Putting a bank's name there costs nothing. That one fact is worth more
to a person than any verdict, so the page is built around teaching it rather
than around the score.

## 9.2 The anatomy view

The centrepiece. The address is split into its parts, with the **registrable
domain** highlighted and labelled *The real domain*:

| Part | Shown as |
|---|---|
| Protocol | `http://` — muted |
| Login part | `user@` — marked in red, because it exists to deceive |
| Subdomain | `sbi.` — muted |
| **The real domain** | **`verify-kyc.xyz`** — highlighted, with a ring |
| Port, Page, Parameters, Section | muted |

Beneath it, a legend naming each part, and one line that carries the lesson:

> *This is the only part that decides where the link goes.*

**The address is rendered as text, never as a link.** A dangerous URL studied
here can never be one tap from being opened — the same constraint the message
analyser applies, for the same reason.

## 9.3 What it checks

`src/engine/urlCheck.js`. Seventeen findings, each with a severity, an
explanation in three languages, and **the fragment of the URL it refers to**,
so the interface can point at the evidence instead of describing it.

| Severity | Findings |
|---|---|
| **High** | raw IP address · brand in someone else's domain · brand planted in the subdomain · homoglyph characters · punycode · `user@` deception · downloads an installable file · credential or token in the query string |
| **Medium** | URL shortener · risky TLD · no secure connection · deeply buried domain · authority-borrowing words · unusual port |
| **Low** | no protocol given · unusually long address |
| **Good** | a recognised official Indian domain |

### Parsing properly matters

Two details that a naive implementation gets wrong, and that are pinned by
tests:

**Two-part public suffixes.** The "last two labels" rule calls
`icicibank.co.in` by the name `co.in` and `incometax.gov.in` by `gov.in` — so
every Indian bank and government site would be reported as an impostor. The
parser knows 23 of these suffixes.

**Prose is not a hostname.** `"not a url at all"` became the host
`notaurlatall` and received a confident verdict, until internal whitespace
stopped being stripped. A bare word with no dot is now refused with an
explanation rather than analysed.

## 9.4 Scoring

The same saturating curve the message engine uses, so the first two or three
findings move the score and the tenth cannot push it past 100. Two floors:

- **Any high-severity finding → at least 72.** A brand in someone else's
  domain, a raw IP, or a credential in the query string is not a matter of
  degree.
- **A shortener → at least 32.** It lands just under the threshold on the
  curve, and *"nothing found"* is the wrong thing to say about an address that
  has deliberately hidden the one part the reader could have checked.

| Band | Says |
|---|---|
| **Do not open** ≥ 72 | This has the structure of a phishing link |
| **Check before opening** ≥ 30 | Worth a second look |
| **Nothing found** < 30 | The structure looks ordinary |

### It never says "safe"

The best available verdict is **Nothing found**, and its own description says
why: *"That is not a promise of safety — a correctly-spelled address can still
host a fake page."* The same refusal the message analyser makes about Low Risk,
for the same reason.

## 9.5 What it cannot tell you

Stated on the page itself, not only here:

> ClickWise reads the address only. It does not open the link, follow
> redirects, or look at the page. A shortened link can lead anywhere, a
> brand-new domain can look perfectly ordinary, and a real site can be
> compromised. This check finds the links that give themselves away — not
> every dangerous one.

Nothing is fetched or resolved, which is a deliberate limit rather than a gap:
contacting the address would leak that the person is investigating it, and
would require sending the URL somewhere. The analysis is entirely structural
and entirely local.

## 9.6 Tests

`npm run test:urls` — 18 tests, with the parse tested at least as hard as the
score, because the anatomy is the product:

- the registrable domain behind any number of subdomains
- two-part suffixes (`.co.in`, `.gov.in`) not mistaken for the domain
- prose rejected rather than parsed
- the planted brand reported **against the subdomain it is in**, not the
  domain it is not
- real institutions recognised, ordinary unknown domains *not* condemned
- every finding id has copy in all three languages
