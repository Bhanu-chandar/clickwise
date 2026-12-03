# 1. Overview

## 1.1 The problem

Most people who lose money to a digital scam are not careless. They are busy.

The message arrives looking exactly like the real thing — the right bank name,
the right logo described in words, a plausible reason, and a deadline. It is
read in a queue, between two other things, on a phone. The decision takes four
seconds and costs a month's salary.

India's particular shape of this problem:

- **UPI makes money move instantly and irreversibly.** A tap is final.
- **An OTP is the whole lock.** One six-digit code authorises a payment.
- **Trust runs through family and WhatsApp**, where a changed number is normal.
- **Multilingual messaging** means advice written only in English reaches a
  fraction of the people who need it.

## 1.2 The idea

Existing tools answer the wrong question. They ask *does this message contain
dangerous words?* — which fails in both directions:

```
"Never share your OTP with anyone."          ← safety advice, full of danger words
"Hi beta, this is uncle. I changed my
 number. Can you send me 8000 today?"        ← a complete fraud, no danger words
```

ClickWise asks a different question, and the whole system is built around it:

> **What is this message asking you to do, and who benefits if you do it?**

That question cannot be answered by matching words. It needs the structure of
the sentence: who is being instructed, what the object of the instruction is,
whether the instruction is negated, and whether the sender gains.

## 1.3 What was built

### The analyser
A classifier trained on 168 labelled Indian scam and non-scam messages, using
48 **structural** features. It runs in the browser — no API, no key, no cost,
nothing leaves the device. [Chapter 2](02-the-model.md).

### The interface
Five screens, designed against seven HCI principles with the reasoning
recorded: Analyze, Learn, Quiz, Community and About.
[Chapter 3](03-hci-design.md).

### The languages
English, Hindi and Telugu — 582 keys each, including every explanation and
every piece of advice, with automated parity checks.
[Chapter 4](04-multilingual.md).

### Supporting modules

| Module | What it does |
|---|---|
| **Awareness library** | 9 scam patterns: mechanism, real example, warning signs, prevention |
| **Quiz** | 10 scored questions, each answer explained |
| **Community feed** | Text-only, so a scam screenshot can never spread through it |
| **Link analysis** | Shorteners, raw IPs, punycode, risky TLDs, lookalike brand domains |
| **Rule engine** | 21 indicator groups, run independently as a second opinion |

## 1.4 Scope — what this is not

ClickWise is an **awareness tool**, not a fraud guarantee. The product says so
on every result, and the documentation says so here:

- It can miss a scam shaped unlike anything it has seen.
- It cannot verify that a sender is who they claim, or that a link goes where
  it says. Only the person can.
- A **Low Risk** verdict is not clearance to share a credential or make a
  payment.

Stating this is a design decision, not a disclaimer. A tool that is always
confident teaches people to stop thinking, which is the opposite of what an
awareness product is for.

## 1.5 Objectives, and whether they were met

| Objective | Status |
|---|---|
| Analyse a message for fraud intent | ✅ 48-feature classifier, 35/40 on an external acceptance suite |
| Highlight the exact suspicious text | ✅ In-place marking, quotes located in the original |
| Explain every finding in plain language | ✅ Per-finding reason, consequence and safe action |
| Indicate a risk level | ✅ Low / Medium / High / **Critical**, with stated confidence |
| Recommend safe actions | ✅ "Do not" before "do", derived per message |
| Scam awareness library | ✅ 9 guides × 3 languages |
| Quiz | ✅ 10 questions, scored, explained, reviewable |
| Multilingual guidance | ✅ 582 keys × 3, parity-checked |
| Apply HCI principles | ✅ Seven principles, documented per principle with code references |
| Community reporting | ✅ Text-only feed with moderation |
| Work with no setup | ✅ No key, no account, no backend |
