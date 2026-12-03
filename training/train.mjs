/**
 * Trains the ClickWise local classifier.
 *
 *   npm run train
 *
 * Logistic regression with L2 regularisation, fitted by batch gradient descent.
 * Deliberately small and legible: with 32 structural features and ~110
 * examples, a bigger model would memorise the corpus instead of learning from
 * it, and this one can be read and argued with — which matters more here than
 * a fraction of a point of accuracy.
 *
 * The output is written to src/engine/nlp/weights.js as plain constants, so
 * nothing is trained, downloaded or fetched at runtime. The app ships the
 * conclusion, not the machinery.
 */
import { writeFileSync } from 'node:fs'
import { CORPUS, HOLDOUT } from './corpus.mjs'
import { extractFeatures, FEATURE_NAMES } from '../src/engine/nlp/features.js'
import { analyseLinks } from '../src/engine/detectionEngine.js'

/** Features must be built identically here and at runtime, or the weights lie. */
export function featuresOf(text) {
  const { links } = analyseLinks(text)
  return extractFeatures(text, {
    links: links.map((l) => ({ risk: l.weight, known: l.safe })),
  }).vector
}

const sigmoid = (z) => 1 / (1 + Math.exp(-z))

function train(rows, { epochs = 4000, lr = 0.35, l2 = 0.02 } = {}) {
  const n = FEATURE_NAMES.length
  let w = new Array(n).fill(0)
  let b = 0

  for (let epoch = 0; epoch < epochs; epoch += 1) {
    const gradW = new Array(n).fill(0)
    let gradB = 0

    for (const { x, y } of rows) {
      let z = b
      for (let i = 0; i < n; i += 1) z += w[i] * x[i]
      const error = sigmoid(z) - y
      for (let i = 0; i < n; i += 1) gradW[i] += error * x[i]
      gradB += error
    }

    for (let i = 0; i < n; i += 1) {
      // L2 keeps any single feature from dominating on a corpus this size.
      w[i] -= lr * (gradW[i] / rows.length + l2 * w[i])
    }
    b -= lr * (gradB / rows.length)
  }
  return { w, b }
}

const predict = ({ w, b }, x) => sigmoid(w.reduce((sum, wi, i) => sum + wi * x[i], 0) + b)

function evaluate(model, rows, label) {
  let tp = 0, tn = 0, fp = 0, fn = 0
  const mistakes = []
  for (const row of rows) {
    const p = predict(model, row.x)
    const guess = p >= 0.5 ? 1 : 0
    if (guess === 1 && row.y === 1) tp += 1
    else if (guess === 0 && row.y === 0) tn += 1
    else if (guess === 1 && row.y === 0) { fp += 1; mistakes.push(['false alarm', p, row.text]) }
    else { fn += 1; mistakes.push(['missed scam', p, row.text]) }
  }
  const total = rows.length
  const precision = tp + fp > 0 ? tp / (tp + fp) : 1
  const recall = tp + fn > 0 ? tp / (tp + fn) : 1
  console.log(`\n${label}: ${(((tp + tn) / total) * 100).toFixed(1)}% accurate  (${tp + tn}/${total})`)
  console.log(`  precision ${(precision * 100).toFixed(1)}%   recall ${(recall * 100).toFixed(1)}%`)
  console.log(`  missed scams ${fn}   false alarms ${fp}`)
  for (const [kind, p, text] of mistakes) {
    console.log(`    ${kind} (${p.toFixed(2)}): ${text.slice(0, 72)}`)
  }
  return { accuracy: (tp + tn) / total, precision, recall, fn, fp }
}

/* -------------------------------------------------------------------- run */

// A held-out example that also appears in training makes the held-out number
// meaningless. Check, loudly, rather than trusting it.
const trainTexts = new Set(CORPUS.map((r) => r.text))
const leaked = HOLDOUT.filter((r) => trainTexts.has(r.text))
if (leaked.length) {
  console.error(`\n  ${leaked.length} held-out example(s) also appear in the training corpus:`)
  for (const r of leaked) console.error(`    ${r.text.slice(0, 70)}`)
  console.error('  Remove them from training/corpus.mjs — the measurement is not honest otherwise.\n')
  process.exit(1)
}

const rows = CORPUS.map((r) => ({ x: featuresOf(r.text), y: r.label, text: r.text }))
const held = HOLDOUT.map((r) => ({ x: featuresOf(r.text), y: r.label, text: r.text }))

console.log(`training on ${rows.length} examples, ${FEATURE_NAMES.length} features`)
const model = train(rows)

evaluate(model, rows, 'training set')
const score = evaluate(model, held, 'HELD-OUT set (never seen during fitting)')

/* ---- band accuracy: the metric the product is actually judged on -------- */
const { analyseLocally } = await import('../src/engine/nlp/localModel.js')
const ORDER = ['low', 'medium', 'high', 'critical']

function bandReport(rows, label) {
  let exact = 0
  let within = 0
  let dangerous = 0 // a real scam called Low — the failure that actually hurts
  const wrong = []
  for (const row of rows) {
    const got = analyseLocally(row.text).band
    const gap = Math.abs(ORDER.indexOf(got) - ORDER.indexOf(row.band))
    if (gap === 0) exact += 1
    if (gap <= 1) within += 1
    if (row.label === 1 && got === 'low') { dangerous += 1; wrong.push(['SCAM CALLED LOW', row.band, got, row.text]) }
    else if (gap > 1) wrong.push(['off by ' + gap, row.band, got, row.text])
  }
  console.log(`\n${label} bands: ${((exact / rows.length) * 100).toFixed(1)}% exact, ${((within / rows.length) * 100).toFixed(1)}% within one level`)
  console.log(`  scams called Low: ${dangerous}`)
  for (const [kind, want, got, text] of wrong) {
    console.log(`    ${kind} (want ${want}, got ${got}): ${text.slice(0, 62)}`)
  }
  return { exact: exact / rows.length, within: within / rows.length, dangerous }
}

bandReport(CORPUS, 'training')
const bands = bandReport(HOLDOUT, 'HELD-OUT')

console.log('\nlearned weights, strongest first:')
FEATURE_NAMES.map((name, i) => [name, model.w[i]])
  .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
  .slice(0, 14)
  .forEach(([name, weight]) => console.log(`  ${weight >= 0 ? '+' : '-'}${Math.abs(weight).toFixed(3)}  ${name}`))

const header = `/**
 * Trained weights for the ClickWise local classifier. GENERATED — do not edit.
 *
 * Produced by \`npm run train\` from training/corpus.mjs. Regenerate after any
 * change to the corpus or to the feature set; the order of FEATURE_NAMES is
 * the contract between the extractor and these numbers.
 *
 * Fitted: ${new Date().toISOString().slice(0, 10)}
 * Corpus: ${CORPUS.length} examples (${CORPUS.filter((r) => r.label).length} scam, ${CORPUS.filter((r) => !r.label).length} safe)
 * Held-out accuracy: ${(score.accuracy * 100).toFixed(1)}%  (precision ${(score.precision * 100).toFixed(0)}%, recall ${(score.recall * 100).toFixed(0)}%)
 * Held-out bands: ${(bands.exact * 100).toFixed(0)}% exact, ${(bands.within * 100).toFixed(0)}% within one level, ${bands.dangerous} scam(s) called Low
 */
`
const body = `export const WEIGHTS = ${JSON.stringify(model.w.map((v) => +v.toFixed(5)))}

export const BIAS = ${+model.b.toFixed(5)}

export const TRAINED = {
  date: '${new Date().toISOString().slice(0, 10)}',
  examples: ${CORPUS.length},
  heldOutAccuracy: ${+(score.accuracy).toFixed(3)},
  bandExact: ${+bands.exact.toFixed(3)},
  bandWithinOne: ${+bands.within.toFixed(3)},
  scamsCalledLow: ${bands.dangerous},
  precision: ${+(score.precision).toFixed(3)},
  recall: ${+(score.recall).toFixed(3)},
}
`
writeFileSync(new URL('../src/engine/nlp/weights.js', import.meta.url), header + body)
console.log('\nwrote src/engine/nlp/weights.js')
