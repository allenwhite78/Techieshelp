/**
 * The Domain Health Hall of Fame check for one entry (competitive improvements §3). Runs in GitHub Actions only.
 * DNS goes to public DNS-over-HTTPS (Google, then Cloudflare), RPKI to RIPEstat, security.txt to the domain itself:
 * the same checks the visitor ran in their browser, so the grade means the same thing.
 */
import { query, type DohResult } from '../../src/apps/kit/doh'
import { runCheck, type Fetcher, type Q } from '../../src/apps/DomainHealth.logic'
import { decide, txtHasToken, type CheckOutcome, type HofEntry, type HofPatch } from '../../src/lib/hallOfFame'

export type Deps = { q?: Q; fetcher?: Fetcher; now?: Date }

/** Google first, Cloudflare if Google fails: a resolver outage must never drop a listed domain. */
export const defaultQ: Q = async (name, type, o) => {
  const g = await query('google', name, type, o)
  return g.ok ? g : query('cloudflare', name, type, o)
}

const txtOf = (r: DohResult) => (r.ok ? r.answers.filter((a) => a.type === 'TXT').map((a) => a.data) : [])

export async function checkEntry(e: HofEntry, d: Deps = {}): Promise<{ outcome: CheckOutcome; patch: HofPatch }> {
  const q = d.q ?? defaultQ
  const now = d.now ?? new Date()
  let outcome: CheckOutcome
  const txt = await q(e.domain, 'TXT')
  if (!txt.ok || (txt.rcode !== 0 && txt.rcode !== 3)) outcome = { txt: 'error', error: txt.ok ? `resolver status ${txt.rcode}` : txt.message }
  else if (!txtHasToken(txtOf(txt), e.token)) outcome = { txt: 'missing' }
  else {
    try {
      const r = await runCheck(q, e.domain, { rpki: true, securityTxt: true, fetcher: d.fetcher, now })
      outcome = { txt: 'found', grade: r.grade.letter, score: r.grade.score }
    } catch (err) {
      outcome = { txt: 'error', error: err instanceof Error ? err.message : 'check failed' }
    }
  }
  return { outcome, patch: decide(e, outcome, now) }
}
