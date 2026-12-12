/**
 * Domain Health Hall of Fame: daily GitHub Actions job (.github/workflows/domain-health-hall-of-fame.yml).
 * Never run on the droplet. Verifies pending claims, re-checks listed domains weekly, and saves the result through
 * the Payload API as the site freshness bot ("freshness-bot"; one bot for the whole site since 12 Dec 2026).
 *
 * Env: PAYLOAD_URL (the site), PAYLOAD_FRESHNESS_BOT_KEY (the bot's API key; PAYLOAD_DOMAIN_HEALTH_BOT_KEY is still read
 * if set, for the retired separate bot), DRY_RUN=1 (check and print only),
 * SETUP_CHECK=1 (only check the site and key).
 */
import { appendFileSync } from 'node:fs'
import { isDue, type HofEntry } from '../../src/lib/hallOfFame'
import { checkEntry } from './job'

const BASE = (process.env.PAYLOAD_URL ?? '').replace(/\/$/, '')
const KEY = process.env.PAYLOAD_FRESHNESS_BOT_KEY || process.env.PAYLOAD_DOMAIN_HEALTH_BOT_KEY || ''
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
  if (!BASE || !KEY) {
    out('❌ Set PAYLOAD_URL and the repository secret PAYLOAD_FRESHNESS_BOT_KEY (the site freshness bot\'s API key).')
    return false
  }
  try {
    const me = (await api('/users/me')) as { user?: { role?: string } | null }
    if (me.user?.role !== 'freshness-bot' && me.user?.role !== 'domain-health-bot') {
      out(`❌ The key belongs to ${me.user ? `a "${me.user.role}" user` : 'nobody'}. Use the site freshness bot: a user with role "Site freshness bot", with its API key in PAYLOAD_FRESHNESS_BOT_KEY.`)
      return false
    }
    await api('/hall-of-fame?limit=1&depth=0')
    out(`✅ Site reachable, key belongs to the ${me.user?.role}, Hall of Fame readable.`)
    return true
  } catch (e) {
    out(`❌ ${e instanceof Error ? e.message : String(e)}`)
    return false
  }
}

async function main() {
  out('## Domain Health Hall of Fame')
  if (!(await setupCheck()) || SETUP) return finish(SETUP ? 0 : 1)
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
