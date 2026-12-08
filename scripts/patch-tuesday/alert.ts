/**
 * Alerting with no tenant and no email service: open (or comment on) a GitHub issue labelled "patch-tuesday".
 * GitHub emails the repo owner. Uses the workflow's GITHUB_TOKEN (issues: write).
 */
import type { Problem } from '../../src/patch-tuesday/types'

export async function raiseIssue(opts: { repo: string; token: string; title: string; problems: Problem[]; context: string[] }): Promise<string | null> {
  const api = `https://api.github.com/repos/${opts.repo}`
  const headers = { Authorization: `Bearer ${opts.token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'User-Agent': 'techieshelp-patch-tuesday' }
  const body = [
    ...opts.context,
    '',
    '| Level | Source | Problem |',
    '|---|---|---|',
    ...opts.problems.map((p) => `| ${p.level} | ${p.source} | ${p.message.replace(/\|/g, '\\|')}${p.url ? ` ([link](${p.url}))` : ''} |`),
    '',
    '_Opened by the Patch Tuesday workflow. Close this issue once it is dealt with; the next problem opens a new one._',
  ].join('\n')
  const search = await fetch(`${api}/issues?labels=patch-tuesday&state=open&per_page=50`, { headers })
  const open = search.ok ? ((await search.json()) as { number: number; title: string; html_url: string }[]) : []
  const existing = open.find((i) => i.title === opts.title)
  if (existing) {
    const r = await fetch(`${api}/issues/${existing.number}/comments`, { method: 'POST', headers, body: JSON.stringify({ body }) })
    return r.ok ? existing.html_url : null
  }
  const r = await fetch(`${api}/issues`, { method: 'POST', headers, body: JSON.stringify({ title: opts.title, body, labels: ['patch-tuesday'] }) })
  return r.ok ? ((await r.json()) as { html_url: string }).html_url : null
}
