/**
 * Link checker tests.
 *
 * The verdict matters less than the anatomy: the page's job is to show which
 * fragment of an address decides the destination. So the parse is tested at
 * least as hard as the score.
 *
 *   npm run test:urls
 */
import assert from 'node:assert/strict'
import { checkUrl, parseUrl, findingsFor } from '../src/engine/urlCheck.js'

const results = []
const run = (name, fn) => {
  try { fn(); results.push(['PASS', name]) }
  catch (e) { results.push(['FAIL', `${name} — ${e.message.split('\n')[0]}`]) }
}

const band = (u) => checkUrl(u).band
const ids = (u) => checkUrl(u).findings.map((f) => f.id)

/* ------------------------------------------------------------- the parse */

run('the registrable domain is found behind any number of subdomains', () => {
  assert.equal(parseUrl('http://sbi.secure.verify.kyc.xyz/a').registrable, 'kyc.xyz')
  assert.equal(parseUrl('https://a.b.c.example.com').registrable, 'example.com')
  assert.equal(parseUrl('https://example.com').registrable, 'example.com')
})

run('two-part public suffixes are not mistaken for the domain', () => {
  // The naive "last two labels" rule would call these "co.in" and "gov.in".
  assert.equal(parseUrl('https://www.icicibank.co.in/x').registrable, 'icicibank.co.in')
  assert.equal(parseUrl('https://incometax.gov.in').registrable, 'incometax.gov.in')
  assert.equal(parseUrl('https://a.b.irctc.co.in').registrable, 'irctc.co.in')
})

run('the subdomain is everything before the registrable domain', () => {
  assert.equal(parseUrl('http://sbi.secure-login.verify.xyz/a').subdomain, 'sbi.secure-login')
  assert.equal(parseUrl('https://example.com').subdomain, '')
})

run('a missing scheme is noted, not invented', () => {
  const u = parseUrl('amazon.in/orders')
  assert.equal(u.hadScheme, false)
  assert.equal(u.scheme, null)
  assert.equal(u.host, 'amazon.in')
})

run('prose is rejected rather than parsed as a hostname', () => {
  // "not a url at all" became the host "notaurlatall" until whitespace stopped
  // being stripped — a confident verdict on a sentence.
  assert.equal(parseUrl('not a url at all').ok, false)
  assert.equal(parseUrl('hello').ok, false)
  assert.equal(parseUrl('').reason, 'empty')
  assert.equal(parseUrl('   ').reason, 'empty')
})

run('surrounding whitespace is tolerated', () => {
  assert.equal(parseUrl('  https://amazon.in  ').registrable, 'amazon.in')
})

/* --------------------------------------------------------- the findings */

run('a brand planted in the subdomain is named as such', () => {
  const found = checkUrl('http://sbi.secure-verify-kyc.xyz/update').findings
  const brand = found.find((f) => f.id === 'brandInSubdomain')
  assert.ok(brand, 'the planted brand must be reported')
  // It must point at the subdomain it is in, not the domain it is not.
  assert.equal(brand.part, 'sbi.')
})

run('a real institution is recognised, not punished', () => {
  assert.equal(band('https://onlinesbi.sbi/personal'), 'nothingFound')
  assert.equal(band('https://www.incometax.gov.in/iec/foportal'), 'nothingFound')
  assert.ok(ids('https://amazon.in/orders').includes('recognised'))
})

run('the mechanisms that give a phishing link away are caught', () => {
  assert.ok(ids('http://192.168.4.11/pay').includes('rawIp'))
  assert.ok(ids('https://example.com/update.apk').includes('downloadsFile'))
  assert.ok(ids('https://site.com/go?token=abc').includes('credentialsInUrl'))
  assert.ok(ids('https://evil.com@real-bank.in/login').includes('userinfo'))
  assert.ok(ids('bit.ly/3xK9zQ').includes('shortener'))
  assert.ok(ids('http://a.b.c.d.example.xyz/x').includes('deepSubdomain'))
  assert.ok(ids('https://example.com:8443/x').includes('unusualPort'))
})

run('characters that imitate letters are detected', () => {
  // Cyrillic "а" in place of Latin "a". The browser normalises it to punycode,
  // so one of the two findings must fire — never neither.
  const found = ids('https://аmazon.in/login')
  assert.ok(found.includes('homoglyph') || found.includes('punycode'), found.join(','))
})

run('standard ports are not reported as unusual', () => {
  assert.ok(!ids('https://example.com:443/x').includes('unusualPort'))
  assert.ok(!ids('http://example.com:80/x').includes('unusualPort'))
})

/* ---------------------------------------------------------- the verdict */

run('one high-severity finding is enough to say do not open', () => {
  for (const url of [
    'http://sbi.secure-verify-kyc.xyz/update',
    'http://192.168.4.11/pay',
    'https://bank-update.top/app.apk',
    'https://evil.com@hdfc-bank.in/login',
  ]) {
    assert.equal(band(url), 'dangerous', `${url} scored ${checkUrl(url).score}`)
  }
})

run('a shortener is caution, not condemnation', () => {
  // It hides the destination; it does not prove a bad one.
  assert.equal(band('https://bit.ly/3xK9zQ'), 'caution')
})

run('a plain unknown domain is not condemned on sight', () => {
  // Most domains in the world are unremarkable. Flagging them all would be
  // the false-alarm failure the whole product is built to avoid.
  assert.equal(band('https://some-ordinary-blog.com/post/12'), 'nothingFound')
})

run('scores stay inside 0-100', () => {
  for (const url of ['https://onlinesbi.sbi', 'http://sbi.a.b.c.verify-login-kyc.xyz/x.apk?token=1']) {
    const { score } = checkUrl(url)
    assert.ok(score >= 0 && score <= 100, `${url} -> ${score}`)
  }
})

run('the verdict never claims a link is safe', () => {
  // The best available answer is "nothing found" — the copy and the band name
  // both have to stay honest about that.
  const bands = new Set(['dangerous', 'caution', 'nothingFound'])
  for (const url of ['https://onlinesbi.sbi', 'https://bit.ly/x', 'http://1.2.3.4/']) {
    assert.ok(bands.has(band(url)))
  }
})

run('every finding id has copy in all three languages', async () => {
  const { ui } = await import('../src/i18n/ui.js')
  const seen = new Set()
  for (const url of [
    'http://sbi.secure-verify-kyc.xyz/update', 'http://192.168.4.11/pay',
    'https://bit.ly/x', 'https://example.com/a.apk', 'https://a.com/x?token=1',
    'https://evil@b.com/x', 'https://example.com:8443/x', 'https://onlinesbi.sbi',
    'amazon.in', 'https://аmazon.in', 'http://a.b.c.d.e.xyz/x',
    `https://${'x'.repeat(45)}.com/x`,
  ]) {
    for (const f of checkUrl(url).findings ?? []) seen.add(f.id)
  }
  assert.ok(seen.size >= 10, `only ${seen.size} finding types exercised`)
  for (const lang of ['en', 'hi', 'te']) {
    for (const id of seen) {
      assert.ok(ui[lang].links.reasons[id], `${lang} is missing the reason "${id}"`)
    }
  }
})

run('findings carry a severity the interface knows how to draw', () => {
  const allowed = new Set(['high', 'medium', 'low', 'good'])
  for (const f of findingsFor(parseUrl('http://sbi.verify-kyc.xyz/a.apk?token=1'))) {
    assert.ok(allowed.has(f.severity), f.severity)
  }
})

const failed = results.filter(([s]) => s === 'FAIL')
for (const [status, name] of results) console.log(`  ${status === 'PASS' ? '✓' : '✗'} ${name}`)
console.log(`\n${results.length - failed.length}/${results.length} passed`)
if (failed.length) process.exit(1)
