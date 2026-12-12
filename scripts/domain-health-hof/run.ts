/**
 * Domain Health Hall of Fame: daily GitHub Actions job (.github/workflows/domain-health-hall-of-fame.yml).
 * Never run on the droplet. Verifies pending claims, re-checks listed domains weekly, and saves the result through
 * the Payload API as the one site bot ("site-bot"; one bot for every scheduled job since 12 Dec 2026).
 *
 * Env: PAYLOAD_URL (the site), PAYLOAD_SITE_BOT_KEY (the site bot's API key; the old PAYLOAD_DOMAIN_HEALTH_BOT_KEY and
 * PAYLOAD_FRESHNESS_BOT_KEY are still read as fallbacks), DRY_RUN=1 (check and print only),
 * SETUP_CHECK=1 (only check the site and key).
 */
import { appendFileSync } from 'node:fs'
import { isDue, type HofEntry } from '../../src/lib/hallOfFame'
import { checkEntry } from './job'
import { permissionReport, siteBotKey, siteBotProblem } from '../site-bot/bot'

const BASE = (process.env.PAYLOAD_URL ?? '').replace(/\/$/, '')
const { key: KEY, from: KEY_FROM } = siteBotKey(process.env)
const DRY = process.env.DRY_RUN === '1' || process.env.DRY_RUN === 'true'
const SETUP = process.env.SETUP_CHECK === '1' || process.env.SETUP_CHECK === 'true'
const UA = 'TechiesHelp-DomainHealth/1.0 (+https://techieshelp.com/domain-health/hall-of-fame)'
const MAX = 200

const lines: string[] = []
const out = (s: string) => {
  console.log(s)
  lines.push(s)
}

async function api(path: string, init: RequestInit = {}) {
  const r = await fetch(`${BASE}/api${path}`, { ...init, headers: { 'Content-Type': 'application/json', Authorization: `users API-Key ${KEY}`, 'User-Agent': UA, ...(init.headers ?? {}) }, signal: AbortSignal.timeout(20000) })
  if (!r.ok) throw new Error(`${init.method ?? 'GET'} ${path}: HTTP ${r.status}`)
  return r.json()
}

async function setupCheck(): Promise<boolean> {
  let status: number | undefined, body: unknown, error: string | undefined
  if (BASE && KEY) {
    try {
      const r = await fetch(`${BASE}/api/access`, { headers: { Authorization: `users API-Key ${KEY}`, 'User-Agent': UA }, signal: AbortSignal.timeout(20000) })
      status = r.status
      body = await r.json().catch(() => undefined)
    } catch (e) { error = e instanceof Error ? e.message : String(e) }
  }
  const problem = siteBotProblem({ url: BASE, key: KEY, from: KEY_FROM, status, body, error })
  if (KEY_FROM) out(`Key from the ${KEY_FROM} secret${KEY_FROM === 'PAYLOAD_SITE_BOT_KEY' ? '' : ' (an old name: move it to PAYLOAD_SITE_BOT_KEY)'}.`)
  if (body) for (const l of permissionReport(body)) out(`- ${l}`)
  if (problem) {
    out(`❌ ${problem.title}`)
    out(`How to fix: ${problem.fix}`)
    return false
  }
  try {
    await api('/hall-of-fame?limit=1&depth=0')
  } catch (e) {
    out(`❌ ${e instanceof Error ? e.message : String(e)}`)
    return false
  }
  out('✅ Site reachable, the key is the site bot’s, and the Hall of Fame is readable.')
  return true
}

async function main() {
  out('## Domain Health Hall of Fame')
  const ready = await setupCheck()
  // A failed setup check is always a red run, including a setup_check-only run.
  if (!ready || SETUP) return finish(ready ? 0 : 1)
  const now = new Date()
  const res = (await api(`/hall-of-fame?limit=500&depth=0&where[status][in]=pending,listed`)) as { docs: HofEntry[] }
  const due = res.docs.filter((e) => isDue(e, now)).slice(0, MAX)
  out(`${res.docs.length} pending or listed, ${due.length} due today${DRY ? ' (dry run: nothing saved)' : ''}.`)
  out('')
  out('| Domain | Was | TXT | Grade | Now | Note |')
  out('|---|---|---|---|---|---|')
  for (const e of due) {
    const { outcome, patch } = await checkEntry(e)
    out(`| ${e.domain} | ${e.status} | ${outcome.txt} | ${outcome.grade ?? '–'} | ${patch.status ?? e.status} | ${patch.note ?? ''} |`)
    if (!DRY) await api(`/hall-of-fame/${e.id}`, { method: 'PATCH', body: JSON.stringify(patch) })
  }
  finish(0)
}

function finish(code: number) {
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${lines.join('\n')}\n`)
  process.exit(code)
}

main().catch((e) => {
  out(`❌ ${e instanceof Error ? e.message : String(e)}`)
  finish(1)
})
