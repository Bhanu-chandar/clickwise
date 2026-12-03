#!/usr/bin/env node
/**
 * ClickWise moderation CLI.
 *
 * Approving a report is deliberately NOT something the web client can do — the
 * security rules forbid it. This script uses the Firebase Admin SDK, which runs
 * with your service-account credentials, outside the rules.
 *
 * Setup (once):
 *   1. Firebase console → Project settings → Service accounts → Generate new
 *      private key. Save the JSON somewhere outside the repo.
 *   2. export GOOGLE_APPLICATION_CREDENTIALS=/absolute/path/to/service-account.json
 *   3. export FIREBASE_PROJECT_ID=your-project-id
 *
 * Usage:
 *   node scripts/moderate.mjs list [pending|approved|rejected]
 *   node scripts/moderate.mjs approve <reportId>
 *   node scripts/moderate.mjs reject  <reportId> "reason shown to the reporter"
 *   node scripts/moderate.mjs grant   <phone e.g. +919876543210>
 */
import { cert, initializeApp, applicationDefault, getApps } from 'firebase-admin/app'
import { getFirestore, FieldValue } from 'firebase-admin/firestore'
import { getAuth } from 'firebase-admin/auth'
import { readFileSync } from 'node:fs'

const projectId = process.env.FIREBASE_PROJECT_ID
const credPath = process.env.GOOGLE_APPLICATION_CREDENTIALS

if (!credPath) {
  console.error('GOOGLE_APPLICATION_CREDENTIALS is not set. See the header of this file.')
  process.exit(1)
}

if (!getApps().length) {
  let credential
  try {
    credential = cert(JSON.parse(readFileSync(credPath, 'utf8')))
  } catch {
    credential = applicationDefault()
  }
  initializeApp({ credential, projectId })
}

const db = getFirestore()
const REPORTS = 'scamReports'

const [command, ...args] = process.argv.slice(2)

const short = (text, n = 60) => (text?.length > n ? `${text.slice(0, n)}…` : (text ?? ''))

async function list(status = 'pending') {
  const snap = await db.collection(REPORTS).where('status', '==', status).get()
  if (snap.empty) {
    console.log(`No ${status} reports.`)
    return
  }
  console.log(`${snap.size} ${status} report(s):\n`)
  for (const doc of snap.docs) {
    const d = doc.data()
    console.log(`  ${doc.id}`)
    console.log(`    ${short(d.title)}`)
    console.log(`    ${d.category} · ${d.city}, ${d.state} · ${d.lat?.toFixed(4)}, ${d.lng?.toFixed(4)}`)
    console.log(`    ${short(d.description, 100)}\n`)
  }
}

async function setStatus(id, status, note = '') {
  const ref = db.collection(REPORTS).doc(id)
  const snap = await ref.get()
  if (!snap.exists) {
    console.error(`No report with id ${id}`)
    process.exit(1)
  }
  await ref.update({ status, moderationNote: note, updatedAt: FieldValue.serverTimestamp() })
  console.log(`${id} → ${status}${note ? ` (${note})` : ''}`)
  console.log(`  "${short(snap.data().title)}"`)
}

/** Grants the moderator claim the security rules check for. */
async function grant(phone) {
  const user = await getAuth().getUserByPhoneNumber(phone)
  await getAuth().setCustomUserClaims(user.uid, { moderator: true })
  console.log(`Granted moderator to ${phone} (uid ${user.uid}).`)
  console.log('That user must sign out and back in for the claim to take effect.')
}

try {
  switch (command) {
    case 'list':
      await list(args[0] ?? 'pending')
      break
    case 'approve':
      if (!args[0]) throw new Error('usage: approve <reportId>')
      await setStatus(args[0], 'approved')
      break
    case 'reject':
      if (!args[0]) throw new Error('usage: reject <reportId> "reason"')
      await setStatus(args[0], 'rejected', args[1] ?? '')
      break
    case 'grant':
      if (!args[0]) throw new Error('usage: grant <+91XXXXXXXXXX>')
      await grant(args[0])
      break
    default:
      console.log(readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace('#!/usr/bin/env node\n', ''))
  }
} catch (error) {
  console.error(error.message)
  process.exit(1)
}
