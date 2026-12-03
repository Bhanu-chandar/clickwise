/**
 * Record the second demonstration: Links, Learn, Quiz and Community.
 *
 *   npm run dev                  # terminal 1
 *   node scripts/video/record2.mjs
 *
 * Everything is driven live against the running application. Quiz answers are
 * read from the quiz data so only correct ones are chosen, and the community
 * section registers a real local-mode account and publishes a real post.
 *
 * Output: docs/ClickWise-Demo-2.mp4
 */
import { chromium } from 'playwright-core'
import ffmpegPath from 'ffmpeg-static'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'
import { QUIZ } from '../../src/data/quiz.js'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, '../..')
const BASE = process.env.DEMO_BASE ?? 'http://localhost:5173'
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const RAW = path.join(ROOT, '.video-raw-2')
const SIZE = { width: 1440, height: 900 }

rmSync(RAW, { recursive: true, force: true })
mkdirSync(RAW, { recursive: true })

const wait = (ms) => new Promise((r) => setTimeout(r, ms))

const browser = await chromium.launch({ executablePath: CHROME })
const context = await browser.newContext({
  viewport: SIZE,
  recordVideo: { dir: RAW, size: SIZE },
  deviceScaleFactor: 1,
})
const page = await context.newPage()

/* ------------------------------------------------------------- helpers */

async function type(selector, text, delay = 22) {
  await page.click(selector)
  await page.fill(selector, '')
  await page.type(selector, text, { delay })
}

async function glide(to, ms = 1400) {
  await page.evaluate(
    ([target, duration]) =>
      new Promise((done) => {
        const start = globalThis.scrollY
        const delta = target - start
        const t0 = performance.now()
        const step = (now) => {
          const p = Math.min(1, (now - t0) / duration)
          const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2
          globalThis.scrollTo(0, start + delta * eased)
          if (p < 1) globalThis.requestAnimationFrame(step)
          else done()
        }
        globalThis.requestAnimationFrame(step)
      }),
    [to, ms],
  )
}

async function checkLink(url, { hold = 2600, scroll = null } = {}) {
  await type('#cw-url', url, 24)
  await wait(500)
  await page.getByRole('button', { name: /Check this link/ }).first().click()
  await wait(1700)
  if (scroll !== null) {
    await glide(scroll, 1400)
    await wait(hold)
  } else {
    await wait(hold)
  }
}

/* ======================================================== 1. LINK CHECKER */

await page.goto(BASE, { waitUntil: 'networkidle' })
await page.evaluate(() => {
  localStorage.setItem('clickwise.theme', 'midnight')
  localStorage.setItem('clickwise.lang', 'en')
})
await page.goto(`${BASE}/#/links`, { waitUntil: 'networkidle' })
await page.reload({ waitUntil: 'networkidle' })
await wait(2600)

// A phishing address: the brand sits in the subdomain, not the real domain.
await checkLink('https://sbi.secure-login.verify-kyc.xyz/account/update', { scroll: 430, hold: 4200 })
await glide(1150, 1400)
await wait(3000) // findings, each pointing at the fragment it refers to
await glide(1950, 1400)
await wait(2400) // what to do, and what the check cannot tell you

// A shortener: not condemned, but it hides the one thing you could check.
await glide(0, 1000)
await checkLink('https://bit.ly/3xK9zQp', { hold: 3000 })

// A real institution, for contrast.
await checkLink('https://onlinesbi.sbi/personal', { hold: 2800 })

// An installable file behind a plausible-looking address.
await checkLink('https://bank-update-india.top/app-update.apk', { scroll: 400, hold: 3000 })

/* ============================================================== 2. LEARN */

await page.goto(`${BASE}/#/learn`, { waitUntil: 'networkidle' })
await wait(2400)
await glide(620, 1500)
await wait(2600) // the nine guides

await page.getByText('OTP fraud', { exact: false }).first().click()
await wait(2400)
await glide(520, 1400)
await wait(3000) // how it works, a real example, the warning signs
await glide(1100, 1400)
await wait(2800) // how to shut it down

// The guide hands its example straight to the analyser.
const runIt = page.getByRole('button', { name: /Run this example through the analyzer/ })
if (await runIt.count()) {
  await runIt.first().click()
  await wait(5200)
  await wait(2600)
}

// A second guide, briefly.
await page.goto(`${BASE}/#/learn`, { waitUntil: 'networkidle' })
await wait(1600)
await page.getByText('UPI payment scams', { exact: false }).first().click()
await wait(2600)
await glide(560, 1300)
await wait(2600)

/* =============================================================== 3. QUIZ */

await page.goto(`${BASE}/#/quiz`, { waitUntil: 'networkidle' })
await wait(2200)
await page.getByRole('button', { name: /Start the quiz/ }).click()
await wait(1800)

// Answer the first four correctly, reading the key from the quiz data so the
// recording never shows a wrong answer.
/** Keep the question, its options and the feedback in one frame. */
async function frameQuiz() {
  const top = await page.evaluate(() => {
    const card = globalThis.document.querySelector('main .surface, main [class*="surface"]')
    if (!card) return 0
    return Math.max(0, globalThis.scrollY + card.getBoundingClientRect().top - 96)
  })
  await glide(top, 600)
}

for (let i = 0; i < 5; i += 1) {
  // Options are stored per language; the recording runs in English.
  const correct = QUIZ[i].options.en[QUIZ[i].answer]
  const option = page.getByRole('button', { name: new RegExp(correct.slice(0, 26).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') })
  await frameQuiz()
  await wait(1500) // read the question
  await option.first().click()
  await wait(600)
  await frameQuiz() // the card grows once the reasoning appears
  await wait(3200)
  const next = page.getByRole('button', { name: /Next question|See your score|Next/i })
  if (await next.count()) {
    await next.first().click()
    await wait(1500)
  }
}

/* ========================================================== 4. COMMUNITY */

await page.goto(`${BASE}/#/community`, { waitUntil: 'networkidle' })
await wait(3200) // local-mode notice and the seeded posts
await glide(620, 1500)
await wait(2600)

// Register a real account — local mode, stored in this browser only.
await page.goto(`${BASE}/#/register`, { waitUntil: 'networkidle' })
await wait(1600)
await type('#auth-name', 'Bhanu', 60)
await type('#auth-email', 'demo@clickwise.local', 30)
await type('#auth-password', 'DemoPass123', 40)
await type('#auth-confirm', 'DemoPass123', 40)
await wait(700)
await page.evaluate(() => {
  const b = [...globalThis.document.querySelectorAll('button')].find((x) => /create|register|sign up/i.test(x.textContent))
  if (b) b.click()
})
await wait(3600)

// Publish a real post.
const composer = page.locator('textarea').first()
await composer.click()
await composer.type(
  'Received an SMS claiming my KYC had expired and my account would be blocked today. '
  + 'The link ended in .xyz, not the bank domain. Checked the official app — nothing pending. Reported it on 1930.',
  { delay: 13 },
)
await wait(1200)
const publish = page.getByRole('button', { name: /Publish Post/i })
if (await publish.count()) {
  await publish.first().click()
  await wait(3200)
}
await glide(380, 1300)
await wait(2600) // the post, in the feed

// Open a seeded thread, and like it.
const firstPost = page.locator('article').first()
if (await firstPost.count()) {
  await firstPost.click()
  await wait(3000)
  const like = page.getByRole('button', { name: /like|helpful/i }).first()
  if (await like.count()) {
    await like.click()
    await wait(1800)
  }
  await page.goBack({ waitUntil: 'networkidle' }).catch(() => {})
  await wait(1600)
}

// The rest of the feed's sections.
for (const [name, hold] of [[/Explore/, 2800], [/My Posts/, 2800], [/Saved Posts/, 2200]]) {
  const link = page.getByRole('button', { name }).first()
  if (await link.count()) {
    await link.click()
    await wait(hold)
  }
}

await wait(1800)

/* --------------------------------------------------------------- encode */

await context.close()
await browser.close()

const raw = readdirSync(RAW).find((f) => f.endsWith('.webm'))
if (!raw) throw new Error('no video was produced')
const webm = path.join(ROOT, 'docs', 'ClickWise-Demo-2.webm')
const mp4 = path.join(ROOT, 'docs', 'ClickWise-Demo-2.mp4')
renameSync(path.join(RAW, raw), webm)

execFileSync(ffmpegPath, [
  '-y', '-i', webm,
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '22',
  '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  '-vf', 'scale=1440:900:flags=lanczos',
  mp4,
], { stdio: 'inherit' })

rmSync(RAW, { recursive: true, force: true })
console.log('\nwrote', mp4)
