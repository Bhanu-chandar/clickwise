/** Capture every theme on the pages where the palette does the most work. */
import { chromium } from 'playwright-core'
const BASE = 'http://localhost:5173'
const OUT = new URL('../docs/screenshots/', import.meta.url).pathname
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({ executablePath: CHROME })

for (const theme of ['midnight', 'daylight', 'contrast']) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 })
  await page.goto(BASE, { waitUntil: 'networkidle' })
  await page.evaluate((t) => localStorage.setItem('clickwise.theme', t), theme)
  // A hash change does not remount the provider, so the stored choice would
  // never be read. Reload once so the theme is actually applied.
  await page.reload({ waitUntil: 'networkidle' })

  await page.goto(`${BASE}/#/analyze`, { waitUntil: 'networkidle' })
  await page.waitForFunction((t) => globalThis.document.documentElement.dataset.theme === t, theme)
  await page.fill('#cw-message', 'Dear Customer, your SBI account will be blocked today. Share the OTP sent to your registered mobile to avoid suspension.')
  await page.getByRole('button', { name: /Analyze message/ }).first().click()
  await page.waitForTimeout(4200)
  await page.screenshot({ path: `${OUT}theme-${theme}.png` })
  console.log(` theme-${theme}.png`)

  await page.goto(`${BASE}/#/links`, { waitUntil: 'networkidle' })
  await page.waitForFunction((t) => globalThis.document.documentElement.dataset.theme === t, theme)
  await page.fill('#cw-url', 'http://sbi.secure-verify-kyc.xyz/update')
  await page.getByRole('button', { name: /Check this link/ }).first().click()
  await page.waitForTimeout(1400)
  await page.screenshot({ path: `${OUT}links-${theme}.png` })
  console.log(` links-${theme}.png`)
  await page.close()
}
await browser.close()
