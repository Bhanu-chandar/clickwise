/**
 * Build the ClickWise presentation.
 *
 *   node scripts/deck.mjs
 *
 * Dark throughout, matching the product's own interface, so the screenshots
 * sit inside the deck rather than on top of it.
 */
import pptxgen from 'pptxgenjs'
import { readFileSync } from 'node:fs'

const SHOTS = new URL('../docs/screenshots/', import.meta.url).pathname
const OUT = new URL('../docs/ClickWise-Presentation.pptx', import.meta.url).pathname

const THEME = {
  name: 'ClickWise',
  headFontFace: 'Arial',
  bodyFontFace: 'Calibri',
  colors: {
    dk1: 'F2F4F8', // body text on dark
    lt1: '0B0D12', // the page background
    dk2: '9AA3B5', // muted text
    lt2: '161A23', // card surface
    accent1: '2DCB97', // mint — the product's primary
    accent2: 'FF7D9E', // critical
    accent3: 'F5A524', // caution
    accent4: '7AA2F7', // information
    accent5: '5B6479',
    accent6: '2A2F3C',
    hlink: '2DCB97',
    folHlink: '9AA3B5',
  },
}

const pres = new pptxgen()
pres.layout = 'LAYOUT_WIDE'
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace }
pres.author = 'ClickWise'
pres.title = 'ClickWise — Interactive Digital Scam Awareness Assistant'

const C = pres.SchemeColor
const W = 13.33
const H = 7.5
const img = (name) => ({ data: `image/png;base64,${readFileSync(SHOTS + name).toString('base64')}` })

/* ------------------------------------------------------------- layouts */

// A plain string: a runs array passed through defineSlideMaster's `text`
// field is stringified, and renders as "[object Object]".
const FOOTER = 'ClickWise   ·   Human–Computer Interaction   ·   Surakshit Bharat'

pres.defineSlideMaster({
  title: 'TITLE',
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 1.0, y: 2.5, w: 11.3, h: 1.5, fontSize: 54, bold: true, color: C.text1, align: 'left', valign: 'top' }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 1.0, y: 4.1, w: 10.0, h: 1.6, fontSize: 18, color: C.text2, align: 'left', valign: 'top' }, text: '' } },
  ],
})

pres.defineSlideMaster({
  title: 'DIVIDER',
  background: { color: THEME.colors.lt2 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 1.0, y: 2.9, w: 11.3, h: 1.3, fontSize: 46, bold: true, color: C.text1, align: 'left', valign: 'middle' }, text: '' } },
    { placeholder: { options: { name: 'body', type: 'body', x: 1.0, y: 4.2, w: 10.0, h: 1.2, fontSize: 18, color: C.text2, align: 'left', valign: 'top' }, text: '' } },
  ],
})

pres.defineSlideMaster({
  title: 'CONTENT',
  background: { color: THEME.colors.lt1 },
  objects: [
    { placeholder: { options: { name: 'title', type: 'title', x: 0.75, y: 0.5, w: 11.8, h: 0.85, fontSize: 36, bold: true, color: C.text1, align: 'left', valign: 'middle' }, text: '' } },
    { text: { text: FOOTER, options: { x: 0.75, y: 6.95, w: 8, h: 0.3, fontSize: 10, color: C.text2, isTextBox: true, margin: 0 } } },
    { placeholder: { options: { name: 'slideNum', type: 'sldNum', x: 12.3, y: 6.95, w: 0.5, h: 0.3, fontSize: 10, color: C.text2, align: 'right' }, text: '' } },
  ],
})

/* ------------------------------------------------------------- helpers */

/** A content card: the deck's one repeated motif. */
function card(slide, { x, y, w, h, name, fill = C.background2 }) {
  slide.addShape(pres.ShapeType.roundRect, {
    x, y, w, h, rectRadius: 0.12, fill: { color: fill },
    line: { color: THEME.colors.accent6, width: 1 }, objectName: name,
  })
}

/** A number that carries a slide. */
function stat(slide, { x, y, w, value, label, color = C.accent1 }) {
  slide.addText(value, {
    x, y, w, h: 0.85, fontSize: 44, bold: true, color, align: 'center',
    isTextBox: true, margin: 0, fontFace: THEME.headFontFace,
  })
  slide.addText(label, {
    x, y: y + 0.85, w, h: 0.6, fontSize: 12, color: C.text2, align: 'center',
    isTextBox: true, margin: 0,
  })
}

/** An icon bullet: a filled circle with a glyph, then a heading and a line of body. */
function iconRow(slide, { x, y, w, glyph, head, body, color = C.accent1 }) {
  slide.addShape(pres.ShapeType.ellipse, {
    x, y: y + 0.04, w: 0.42, h: 0.42, fill: { color },
    line: { type: 'none' },
  })
  slide.addText(glyph, {
    x, y: y + 0.04, w: 0.42, h: 0.42, fontSize: 15, bold: true,
    color: THEME.colors.lt1, align: 'center', valign: 'middle', isTextBox: true, margin: 0,
  })
  slide.addText(head, {
    x: x + 0.62, y, w: w - 0.62, h: 0.34, fontSize: 16, bold: true,
    color: C.text1, isTextBox: true, margin: 0,
  })
  slide.addText(body, {
    x: x + 0.62, y: y + 0.34, w: w - 0.62, h: 0.62, fontSize: 13,
    color: C.text2, isTextBox: true, margin: 0,
  })
}

const content = (sectionTitle, title) => {
  const s = pres.addSlide({ masterName: 'CONTENT', sectionTitle })
  s.addText(title, { placeholder: 'title' })
  return s
}

/* =========================================================== 1. TITLE === */

pres.addSection({ title: 'Opening' })
{
  const s = pres.addSlide({ masterName: 'TITLE', sectionTitle: 'Opening' })
  s.addShape(pres.ShapeType.ellipse, {
    x: 9.9, y: 0.6, w: 5.0, h: 5.0, fill: { color: THEME.colors.accent1, transparency: 92 },
    line: { type: 'none' }, objectName: 'glow',
  })
  s.addText('CLICKWISE', {
    x: 1.0, y: 1.75, w: 6, h: 0.4, fontSize: 14, bold: true, charSpacing: 4,
    color: C.accent1, isTextBox: true, margin: 0,
  })
  s.addText('Think before you tap', { placeholder: 'title' })
  s.addText(
    'An interactive scam-awareness assistant that reads what a message is ASKING you to do — ' +
    'built on an AI of our own, designed against HCI principles, in three languages.',
    { placeholder: 'body' },
  )
  s.addText('Surakshit Bharat   ·   Human–Computer Interaction   ·   November 2026', {
    x: 1.0, y: 6.1, w: 10, h: 0.3, fontSize: 12, color: C.text2, isTextBox: true, margin: 0,
  })
  s.addNotes('ClickWise helps a person decide whether a message in front of them is a scam. Three things define it: an AI we built ourselves, HCI as the design method, and three languages done properly.')
}

/* ========================================================= 2. PROBLEM === */
{
  const s = content('Opening', 'Vocabulary is not evidence')
  s.addText('The same words appear in a warning and in an attack. Matching them fails in both directions.', {
    x: 0.75, y: 1.3, w: 11.8, h: 0.4, fontSize: 15, color: C.text2, isTextBox: true, margin: 0,
  })

  card(s, { x: 0.75, y: 2.0, w: 5.75, h: 3.2, name: 'safe' })
  s.addText('SAFE — full of dangerous words', {
    x: 1.1, y: 2.3, w: 5.0, h: 0.3, fontSize: 11, bold: true, charSpacing: 1,
    color: C.accent1, isTextBox: true, margin: 0,
  })
  s.addText('"Never share your OTP with anyone.\nNo bank will ever ask for your UPI PIN."', {
    x: 1.1, y: 2.8, w: 5.05, h: 1.3, fontSize: 17, italic: true, color: C.text1,
    isTextBox: true, margin: 0,
  })
  s.addText('A keyword matcher scored this 72 / HIGH.', {
    x: 1.1, y: 4.35, w: 5.05, h: 0.5, fontSize: 13, color: C.accent2, bold: true,
    isTextBox: true, margin: 0,
  })

  card(s, { x: 6.85, y: 2.0, w: 5.75, h: 3.2, name: 'scam' })
  s.addText('A COMPLETE FRAUD — no dangerous words', {
    x: 7.2, y: 2.3, w: 5.2, h: 0.3, fontSize: 11, bold: true, charSpacing: 1,
    color: C.accent2, isTextBox: true, margin: 0,
  })
  s.addText('"Hi beta, this is uncle. I changed my number.\nCan you send me 8000 today?"', {
    x: 7.2, y: 2.8, w: 5.05, h: 1.3, fontSize: 17, italic: true, color: C.text1,
    isTextBox: true, margin: 0,
  })
  s.addText('No OTP, no link, no KYC, no urgency word.', {
    x: 7.2, y: 4.35, w: 5.05, h: 0.5, fontSize: 13, color: C.accent3, bold: true,
    isTextBox: true, margin: 0,
  })

  s.addText('So ClickWise asks a different question.', {
    x: 0.75, y: 5.6, w: 11.8, h: 0.5, fontSize: 18, color: C.text2, isTextBox: true, margin: 0,
  })
  s.addNotes('This pair is the whole motivation. The first is safety advice that a word-matcher flags; the second is a real fraud it misses entirely.')
}

/* ======================================================== 3. THE QUESTION */
{
  const s = pres.addSlide({ masterName: 'DIVIDER', sectionTitle: 'Opening' })
  s.addText('“What is this message asking you to do,\nand who benefits if you do it?”', {
    x: 1.0, y: 2.4, w: 11.3, h: 2.0, fontSize: 40, bold: true, color: C.text1,
    isTextBox: true, margin: 0, lineSpacing: 46,
  })
  s.addText('That question cannot be answered by matching words. It needs the structure of the sentence — and the whole system is built around it.', {
    x: 1.0, y: 4.7, w: 10.0, h: 0.9, fontSize: 16, color: C.text2, isTextBox: true, margin: 0,
  })
  s.addNotes('Everything that follows is an answer to this one question.')
}

/* ============================================= PILLAR 1 — THE AI ======= */

pres.addSection({ title: 'Pillar 1 — Our own AI' })
{
  const s = pres.addSlide({ masterName: 'DIVIDER', sectionTitle: 'Pillar 1 — Our own AI' })
  s.addText('01', {
    x: 1.0, y: 2.1, w: 2, h: 0.8, fontSize: 18, bold: true, charSpacing: 4,
    color: C.accent1, isTextBox: true, margin: 0,
  })
  s.addText('An AI of our own', { placeholder: 'title' })
  s.addText('48 structural features · 168 labelled messages · runs in the browser · no API, no key, no cost', { placeholder: 'body' })
}

{
  const s = content('Pillar 1 — Our own AI', 'What the model is')
  s.addText('Logistic regression over 48 structural features, fitted offline and shipped as ~2 KB of constants.', {
    x: 0.75, y: 1.3, w: 11.8, h: 0.4, fontSize: 15, color: C.text2, isTextBox: true, margin: 0,
  })

  const stats = [
    ['48', 'structural\nfeatures'],
    ['168', 'labelled training\nmessages'],
    ['27', 'semantic concept\nfields'],
    ['~2 KB', 'shipped weights,\nnot a training loop'],
  ]
  stats.forEach(([v, l], i) => {
    const x = 0.75 + i * 3.02
    card(s, { x, y: 2.0, w: 2.78, h: 1.95, name: `stat-${i}` })
    stat(s, { x, y: 2.25, w: 2.78, value: v, label: l })
  })

  card(s, { x: 0.75, y: 4.25, w: 11.83, h: 2.1, name: 'note' })
  s.addText('It is machine learning. It is not a language model.', {
    x: 1.1, y: 4.5, w: 11.1, h: 0.4, fontSize: 18, bold: true, color: C.accent1,
    isTextBox: true, margin: 0,
  })
  s.addText(
    'It cannot follow an argument or reason about a situation it has no feature for, and its explanations are ' +
    'assembled from the features that fired rather than written. Every verdict says so in its own limits, and an ' +
    'uncertain message reports low confidence instead of a confident answer.',
    { x: 1.1, y: 5.0, w: 11.1, h: 1.1, fontSize: 14, color: C.text2, isTextBox: true, margin: 0 },
  )
  s.addNotes('Being precise about what it is matters. Calling a logistic regression an AI is fair; calling it an intelligence is not.')
}

{
  const s = content('Pillar 1 — Our own AI', 'Three layers between a word and the score')
  s.addText('No feature asks "does this contain X". Every one asks what the message does.', {
    x: 0.75, y: 1.3, w: 11.8, h: 0.4, fontSize: 15, color: C.text2, isTextBox: true, margin: 0,
  })

  const layers = [
    ['1', 'Concepts, not keywords', '27 semantic fields matched by stem, so blocked / blocking / block are one thing. A concept firing contributes nothing on its own.', C.accent4],
    ['2', 'Structure', 'Is this clause instructing the reader? What frame is it in — demand, prohibition, reported speech? Does the sender benefit?', C.accent1],
    ['3', 'Interactions', 'A linear model cannot discover these alone: demandsSensitive, instantRail, familiarAskWithRedFlag — and equally the guards for their absence.', C.accent3],
  ]
  layers.forEach(([n, head, body, color], i) => {
    const y = 1.95 + i * 1.32
    card(s, { x: 0.75, y, w: 11.83, h: 1.15, name: `layer-${i}` })
    iconRow(s, { x: 1.1, y: y + 0.2, w: 11.1, glyph: n, head, body, color })
  })

  card(s, { x: 0.75, y: 5.95, w: 11.83, h: 0.95, name: 'result', fill: THEME.colors.accent6 })
  s.addText([
    { text: '"Share your OTP"', options: { bold: true, color: THEME.colors.accent2 } },
    { text: '  and  ', options: { color: THEME.colors.dk2 } },
    { text: '"Never share your OTP"', options: { bold: true, color: THEME.colors.accent1 } },
    { text: '  contain identical words — and produce near-opposite feature vectors.', options: { color: THEME.colors.dk1 } },
  ], { x: 1.1, y: 6.2, w: 11.1, h: 0.45, fontSize: 15, isTextBox: true, margin: 0 })
}

{
  const s = content('Pillar 1 — Our own AI', 'Severity is not confidence')
  s.addText('The classifier answers one question: is this fraud? Using its probability as the risk score answers a different one.', {
    x: 0.75, y: 1.3, w: 11.8, h: 0.4, fontSize: 15, color: C.text2, isTextBox: true, margin: 0,
  })

  card(s, { x: 0.75, y: 2.0, w: 5.75, h: 2.1, name: 'conf' })
  s.addText('Easy to recognise, cheap to be wrong', {
    x: 1.1, y: 2.25, w: 5.05, h: 0.35, fontSize: 14, bold: true, color: C.accent3, isTextBox: true, margin: 0,
  })
  s.addText('An obvious advance-fee job scam — p ≈ 0.95, but the cost is a deliberate ₹2,000 payment you choose to make.', {
    x: 1.1, y: 2.65, w: 5.05, h: 1.1, fontSize: 13, color: C.text2, isTextBox: true, margin: 0,
  })

  card(s, { x: 6.85, y: 2.0, w: 5.75, h: 2.1, name: 'sev' })
  s.addText('Hard to judge, catastrophic to be wrong', {
    x: 7.2, y: 2.25, w: 5.05, h: 0.35, fontSize: 14, bold: true, color: C.accent2, isTextBox: true, margin: 0,
  })
  s.addText('A terse "send the code" — harder to be sure about, and it hands over the whole account in one action.', {
    x: 7.2, y: 2.65, w: 5.05, h: 1.1, fontSize: 13, color: C.text2, isTextBox: true, margin: 0,
  })

  s.addText('So severity is decided by what the message wants; probability decides whether we believe it.', {
    x: 0.75, y: 4.3, w: 11.8, h: 0.4, fontSize: 15, bold: true, color: C.text1, isTextBox: true, margin: 0,
  })

  const bands = [
    ['CRITICAL', '≥ 85', 'one action completes the theft', C.accent2],
    ['HIGH', '60–84', 'loss through a deliberate payment', C.accent3],
    ['MEDIUM', '25–59', 'verify before acting', C.accent4],
    ['LOW', '< 25', 'no request that can take anything', C.accent1],
  ]
  bands.forEach(([name, range, meaning, color], i) => {
    const y = 4.9 + i * 0.52
    s.addShape(pres.ShapeType.roundRect, {
      x: 0.75, y, w: 1.45, h: 0.4, rectRadius: 0.08, fill: { color: THEME.colors.lt2 },
      line: { color: THEME.colors.accent6, width: 1 }, objectName: `band-${i}`,
    })
    s.addText(name, { x: 0.75, y, w: 1.45, h: 0.4, fontSize: 10, bold: true, color, align: 'center', valign: 'middle', isTextBox: true, margin: 0 })
    s.addText(range, { x: 2.35, y, w: 0.9, h: 0.4, fontSize: 12, color: C.text2, valign: 'middle', isTextBox: true, margin: 0 })
    s.addText(meaning, { x: 3.35, y, w: 9.2, h: 0.4, fontSize: 13, color: C.text1, valign: 'middle', isTextBox: true, margin: 0 })
  })
  s.addNotes('This was the single largest correction during development: the first version scored by confidence, which ranks an obvious cheap scam above a subtle expensive one.')
}

{
  const s = content('Pillar 1 — Our own AI', 'Measured on data it never saw')
  const results = [
    ['92.9%', 'held-out\naccuracy'],
    ['35/40', 'external\nacceptance suite'],
    ['0', 'legitimate messages\nflagged'],
    ['0', 'scams reported\nas Low'],
  ]
  results.forEach(([v, l], i) => {
    const x = 0.75 + i * 3.02
    card(s, { x, y: 1.4, w: 2.78, h: 1.95, name: `res-${i}` })
    stat(s, { x, y: 1.65, w: 2.78, value: v, label: l, color: i >= 2 ? THEME.colors.accent1 : THEME.colors.dk1 })
  })

  s.addText('The last two matter more than accuracy', {
    x: 0.75, y: 3.65, w: 6.0, h: 0.4, fontSize: 18, bold: true, color: C.text1, isTextBox: true, margin: 0,
  })
  s.addText(
    'A false alarm on a real bank SMS is how a safety tool loses its user — once it cries wolf, nothing it says ' +
    'afterwards is believed.\n\n' +
    'A scam reported as Low is the only error that can actually cost somebody money.\n\n' +
    'Both are asserted as tests, so a change that breaks either fails the suite rather than reaching a user.',
    { x: 0.75, y: 4.15, w: 6.0, h: 2.4, fontSize: 13.5, color: C.text2, isTextBox: true, margin: 0 },
  )

  // 668 x 438 at 2x — placed at its own aspect so nothing is squashed.
  s.addImage({ ...img('panel-low.png'), x: 7.15, y: 4.05, w: 5.43, h: 3.56 * (438 / 668), objectName: 'shot-low' })
  s.addNotes('35/40 on an external suite the model was never trained on, with zero false positives and zero false negatives. Every disagreement is one band.')
}

/* ============================================= PILLAR 2 — HCI =========== */

pres.addSection({ title: 'Pillar 2 — HCI design' })
{
  const s = pres.addSlide({ masterName: 'DIVIDER', sectionTitle: 'Pillar 2 — HCI design' })
  s.addText('02', {
    x: 1.0, y: 2.1, w: 2, h: 0.8, fontSize: 18, bold: true, charSpacing: 4,
    color: C.accent1, isTextBox: true, margin: 0,
  })
  s.addText('HCI as the method', { placeholder: 'title' })
  s.addText('The user is frightened, in a hurry, and may have no technical background. Every decision follows from that sentence.', { placeholder: 'body' })
}

{
  const s = content('Pillar 2 — HCI design', 'Seven principles, applied deliberately')
  const items = [
    ['Cognitive load', 'One task per screen. Findings grouped. Never more than six actions. Progressive disclosure.'],
    ['Visual hierarchy', 'Dial, then “what it asks you to do” as the largest text, then reasoning, then evidence.'],
    ['Consistency', 'One risk vocabulary, one token file. Sample badges computed by the engine so they cannot drift.'],
    ['Error prevention', 'Links are inert. Text-only community feed. Submit disabled until there is something to analyse.'],
    ['Feedback', 'Named analysis stages, a counting score, optimistic likes with rollback, visible failures.'],
    ['Accessibility', 'Contrast 6.98:1 and 4.91:1 (AA). Keyboard throughout. prefers-reduced-motion honoured.'],
  ]
  items.forEach(([head, body], i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    const x = 0.75 + col * 6.1
    const y = 1.5 + row * 1.72
    card(s, { x, y, w: 5.73, h: 1.5, name: `p-${i}` })
    s.addText(head, { x: x + 0.35, y: y + 0.22, w: 5.0, h: 0.35, fontSize: 16, bold: true, color: C.accent1, isTextBox: true, margin: 0 })
    s.addText(body, { x: x + 0.35, y: y + 0.6, w: 5.05, h: 0.8, fontSize: 13, color: C.text2, isTextBox: true, margin: 0 })
  })
  s.addText('The seventh — user-centred design — is the next slide.', {
    x: 0.75, y: 6.5, w: 11.8, h: 0.35, fontSize: 13, italic: true, color: C.text2, isTextBox: true, margin: 0,
  })
}

{
  const s = content('Pillar 2 — HCI design', 'Two decisions worth defending')
  card(s, { x: 0.75, y: 1.35, w: 6.0, h: 2.4, name: 'inert' })
  s.addText('Links are inert', { x: 1.1, y: 1.6, w: 5.3, h: 0.4, fontSize: 19, bold: true, color: C.accent1, isTextBox: true, margin: 0 })
  s.addText(
    'Every URL renders as a button that scrolls to its explanation. A person studying a live phishing message ' +
    'cannot accidentally reach the phishing site.\n\nThis single constraint prevents the exact harm the tool exists to warn about.',
    { x: 1.1, y: 2.1, w: 5.3, h: 1.5, fontSize: 13.5, color: C.text2, isTextBox: true, margin: 0 },
  )

  card(s, { x: 0.75, y: 3.95, w: 6.0, h: 2.6, name: 'shown' })
  s.addText('Discounted findings are shown, not hidden', { x: 1.1, y: 4.2, w: 5.3, h: 0.7, fontSize: 19, bold: true, color: C.accent1, isTextBox: true, margin: 0 })
  s.addText(
    'A ruled-out scam phrase appears struck through, naming the word responsible: “The word ‘Never’ turns this into advice.”\n\n' +
    'The engineering fix alone would have been invisible — a number changing from 72 to 0 teaches nothing.',
    { x: 1.1, y: 4.85, w: 5.3, h: 1.5, fontSize: 13.5, color: C.text2, isTextBox: true, margin: 0 },
  )

  // 668 x 604 at 2x.
  s.addImage({ ...img('panel-uncle.png'), x: 7.1, y: 1.35, w: 5.48, h: 5.48 * (604 / 668), objectName: 'shot-uncle' })
  s.addNotes('The screenshot is the relative-on-a-new-number scam — no scam vocabulary at all, scored Critical.')
}

/* ======================================== PILLAR 3 — MULTILINGUAL ======= */

pres.addSection({ title: 'Pillar 3 — Multilingual' })
{
  const s = pres.addSlide({ masterName: 'DIVIDER', sectionTitle: 'Pillar 3 — Multilingual' })
  s.addText('03', {
    x: 1.0, y: 2.1, w: 2, h: 0.8, fontSize: 18, bold: true, charSpacing: 4,
    color: C.accent1, isTextBox: true, margin: 0,
  })
  s.addText('Three languages, in full', { placeholder: 'title' })
  s.addText('Translating the buttons is decoration. Translating the reasoning is the point.', { placeholder: 'body' })
}

{
  const s = content('Pillar 3 — Multilingual', '582 keys × 3 — including the reasoning')
  const covered = [
    ['Risk vocabulary', 'band names, descriptions, confidence levels'],
    ['Every finding', 'title and the plain-language reason for all 21 rules'],
    ['Every technique', 'all 30 named fraud techniques'],
    ['Every safe action', 'the “do not” and “do this instead” lists'],
    ['Every error', 'all 20 failure states, each actionable'],
    ['Library and quiz', '9 guides, 10 questions, and the reasoning for each answer'],
  ]
  covered.forEach(([head, body], i) => {
    const y = 1.45 + i * 0.72
    s.addShape(pres.ShapeType.ellipse, { x: 0.78, y: y + 0.1, w: 0.14, h: 0.14, fill: { color: THEME.colors.accent1 }, line: { type: 'none' } })
    s.addText(head, { x: 1.12, y, w: 2.5, h: 0.35, fontSize: 14, bold: true, color: C.text1, isTextBox: true, margin: 0 })
    s.addText(body, { x: 3.6, y, w: 3.3, h: 0.6, fontSize: 12.5, color: C.text2, isTextBox: true, margin: 0 })
  })

  card(s, { x: 0.75, y: 5.85, w: 6.1, h: 0.95, name: 'parity' })
  s.addText('Parity is a test, not a convention — 582 keys, 0 missing, 0 extra, on every run.', {
    x: 1.1, y: 6.1, w: 5.4, h: 0.5, fontSize: 13, color: C.text1, isTextBox: true, margin: 0,
  })

  // 668 x 647 at 2x.
  s.addImage({ ...img('panel-telugu.png'), x: 7.2, y: 1.45, w: 5.38, h: 5.38 * (647 / 668), objectName: 'shot-te' })
  s.addNotes('A Telugu reader gets the reasoning in Telugu, not just the navigation.')
}

{
  const s = content('Pillar 3 — Multilingual', 'The hard part: analysing Hinglish')
  s.addText('Indians do not write scam messages in one language.', {
    x: 0.75, y: 1.3, w: 11.8, h: 0.4, fontSize: 15, color: C.text2, isTextBox: true, margin: 0,
  })

  card(s, { x: 0.75, y: 1.9, w: 11.83, h: 1.0, name: 'hing', fill: THEME.colors.accent6 })
  s.addText('“Bas apna UPI PIN enter karo aur payment receive kar lo.”', {
    x: 1.1, y: 2.12, w: 11.1, h: 0.5, fontSize: 19, italic: true, color: C.text1, isTextBox: true, margin: 0,
  })

  const points = [
    ['Word order', 'In English the verb leads — “enter your PIN”. In Hinglish the imperative marker follows it — “PIN enter karo”.', C.accent4],
    ['Negation', '“mat batao” (do not tell) carries the same marker as “batao” (tell me). Romanised negation had to be learned too.', C.accent3],
  ]
  points.forEach(([head, body, color], i) => {
    const y = 3.15 + i * 1.15
    iconRow(s, { x: 0.78, y, w: 11.8, glyph: String(i + 1), head, body, color })
  })

  card(s, { x: 0.75, y: 5.5, w: 11.83, h: 1.4, name: 'bug', fill: THEME.colors.lt2 })
  s.addText('The bug this caused', { x: 1.1, y: 5.68, w: 5, h: 0.32, fontSize: 14, bold: true, color: C.accent2, isTextBox: true, margin: 0 })
  s.addText(
    'Adding the bare word “do” as a Hinglish marker made the English sentence “Do not share your CVV” parse as a command — ' +
    'and ClickWise scored its own safety advice 94 / Critical. A fix for one language broke the safety advice of another.',
    { x: 1.1, y: 6.05, w: 11.1, h: 0.75, fontSize: 13, color: C.text2, isTextBox: true, margin: 0 },
  )
}

/* ================================================= TESTING & CLOSE ====== */

pres.addSection({ title: 'Evidence' })
{
  const s = content('Evidence', 'Tested, and honest about what failed')
  const nums = [
    ['175', 'tests passing'],
    ['0', 'lint errors'],
    ['40', 'external acceptance\ncases'],
    ['14', 'held-out messages\nnever trained on'],
  ]
  nums.forEach(([v, l], i) => {
    const x = 0.75 + i * 3.02
    card(s, { x, y: 1.35, w: 2.78, h: 1.85, name: `t-${i}` })
    stat(s, { x, y: 1.6, w: 2.78, value: v, label: l })
  })

  s.addText('Bugs the tests caught — none found by reading the code', {
    x: 0.75, y: 3.5, w: 11.8, h: 0.4, fontSize: 17, bold: true, color: C.text1, isTextBox: true, margin: 0,
  })
  const bugs = [
    ['“customer” and “customs” both stem to “custom”', 'every “customer support” read as a parcel scam'],
    ['canTake omitted asksAccess', '15 corpus scams crushed to Low'],
    ['Probability used as severity', 'confidence ranked above cost'],
    ['isLocalMode used but never declared', 'blank page — build and lint both passed'],
  ]
  bugs.forEach(([bug, effect], i) => {
    const y = 4.05 + i * 0.6
    s.addText(bug, { x: 0.78, y, w: 6.2, h: 0.4, fontSize: 13, color: C.text1, valign: 'middle', isTextBox: true, margin: 0 })
    s.addText(effect, { x: 7.1, y, w: 5.5, h: 0.4, fontSize: 13, color: C.accent2, valign: 'middle', isTextBox: true, margin: 0 })
  })
  s.addText('A green build is not evidence that the application runs, or that it tells the truth.', {
    x: 0.75, y: 6.5, w: 11.8, h: 0.35, fontSize: 13.5, italic: true, color: C.text2, isTextBox: true, margin: 0,
  })
}

{
  const s = content('Evidence', 'What it cannot do')
  s.addText('Stated here because a tool that is always confident teaches people to stop thinking.', {
    x: 0.75, y: 1.3, w: 11.8, h: 0.4, fontSize: 15, color: C.text2, isTextBox: true, margin: 0,
  })
  const limits = [
    ['Vague openers defeat it', '“Interested in a flexible earning opportunity?” makes no concrete request, so a model built around “what is this asking you to do?” has nothing to see. Every scam that names a mechanism is caught — 57 of 57.'],
    ['No user study', 'Every HCI claim here is a design argument, not an empirical finding. This is the main methodological gap.'],
    ['It verifies nothing', 'Whether the sender is genuine, whether a link resolves where it claims, whether you were expecting the message — only the person can check those.'],
    ['168 examples is a small world', 'A scam shaped unlike anything in the corpus will pass. The fix is more corpus, not more cleverness.'],
  ]
  limits.forEach(([head, body], i) => {
    const y = 1.95 + i * 1.22
    card(s, { x: 0.75, y, w: 11.83, h: 1.05, name: `lim-${i}` })
    s.addText(head, { x: 1.1, y: y + 0.14, w: 4.1, h: 0.75, fontSize: 15, bold: true, color: C.accent3, valign: 'middle', isTextBox: true, margin: 0 })
    s.addText(body, { x: 5.3, y: y + 0.14, w: 6.9, h: 0.78, fontSize: 12.5, color: C.text2, valign: 'middle', isTextBox: true, margin: 0 })
  })
}

{
  const s = pres.addSlide({ masterName: 'TITLE', sectionTitle: 'Evidence' })
  s.addShape(pres.ShapeType.ellipse, {
    x: -1.6, y: 1.4, w: 4.6, h: 4.6, fill: { color: THEME.colors.accent1, transparency: 93 },
    line: { type: 'none' }, objectName: 'glow2',
  })
  // Two lines at 54pt, so the body has to start lower than the layout's
  // default — set explicitly rather than relying on the placeholder.
  s.addText('No key. No account.\nNo network.', {
    x: 1.0, y: 2.1, w: 11.3, h: 1.9, fontSize: 52, bold: true, color: C.text1,
    isTextBox: true, margin: 0, lineSpacing: 58,
  })
  s.addText(
    'The analyser is an AI built for this problem from scratch, measured on data it never saw, with its failures ' +
    'documented rather than smoothed over. That it needs nothing from anyone else is not a compromise — it is what ' +
    'makes the tool usable by the people most exposed to these frauds.',
    { x: 1.0, y: 4.3, w: 10.4, h: 1.5, fontSize: 17, color: C.text2, isTextBox: true, margin: 0 },
  )
  s.addText('npm install  ·  npm run dev  ·  that is the whole setup', {
    x: 1.0, y: 6.0, w: 11, h: 0.4, fontSize: 15, bold: true, color: C.accent1, isTextBox: true, margin: 0,
  })
  s.addNotes('Thank you. Questions.')
}

await pres.writeFile({ fileName: OUT })
console.log('wrote', OUT)
