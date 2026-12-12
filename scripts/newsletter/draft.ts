/**
 * npx tsx scripts/newsletter/draft.ts [--dry-run] [--out dir]
 *
 * Builds this month's newsletter from the live site (the latest published Patch Tuesday release and /feed.xml) and
 * saves it in Kit as a DRAFT broadcast (send_at: null). Chalks reviews, edits and sends it in Kit. It is never sent
 * from here.
 *
 * Env: SITE_URL (default https://techieshelp.com), KIT_API_KEY (secret), KIT_SEGMENT_ID (the Kit segment to send to).
 * Without KIT_API_KEY it only builds the files, so scheduled runs before setup don't fail.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { buildIssue, itemsInWindow, parseFeed } from '../../src/newsletter/issue'
import { MONTHS, releaseSchema, type PatchRelease } from '../../src/patch-tuesday/types'
import { MCP_PACKAGE, MCP_RELEASED } from '../../src/mcp/meta'

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const outDir = args.includes('--out') ? args[args.indexOf('--out') + 1]! : 'newsletter-out'
const site = (process.env.SITE_URL || 'https://techieshelp.com').replace(/\/$/, '')
const apiKey = process.env.KIT_API_KEY?.trim()
const segment = process.env.KIT_SEGMENT_ID?.trim()

async function get(url: string): Promise<Response> {
  const r = await fetch(url, { headers: { 'User-Agent': 'TechiesHelp-newsletter-draft' } })
  if (!r.ok) throw new Error(`${url} → HTTP ${r.status}`)
  return r
}

async function latestRelease(): Promise<PatchRelease | null> {
  const r = await get(`${site}/api/patch-releases?limit=1&sort=-releaseDate&depth=0`)
  const doc = ((await r.json()) as { docs?: { data?: unknown }[] }).docs?.[0]
  const parsed = releaseSchema.safeParse(doc?.data)
  if (!parsed.success) console.warn('Latest Patch Tuesday release missing or unreadable: leaving that section out.')
  return parsed.success ? parsed.data : null
}

async function mcpPublished(): Promise<boolean> {
  if (!MCP_RELEASED) return false
  const r = await fetch(`https://registry.npmjs.org/${MCP_PACKAGE.replace('/', '%2F')}`).catch(() => null)
  return Boolean(r?.ok)
}

async function main() {
  const now = new Date()
  const issueSlug = `${now.getUTCFullYear()}-${MONTHS[now.getUTCMonth()]}`
  const from = new Date(now.getTime() - 31 * 86_400_000)
  const [release, feed, mcp] = await Promise.all([latestRelease(), get(`${site}/feed.xml`).then((r) => r.text()), mcpPublished()])
  const items = itemsInWindow(parseFeed(feed), from, now)
  const issue = buildIssue({ site, issueSlug, release, items, mcp })

  mkdirSync(outDir, { recursive: true })
  writeFileSync(join(outDir, 'issue.html'), issue.html)
  writeFileSync(join(outDir, 'issue.txt'), `${issue.subject}\n${issue.previewText}\n\n${issue.text}\n`)
  console.log(`Built "${issue.subject}": ${items.length} new item(s) since ${from.toISOString().slice(0, 10)}${release ? `, Patch Tuesday ${release.slug}` : ''}${mcp ? ', MCP note' : ''}.`)

  if (dryRun) return console.log('Dry run: not sent to Kit.')
  if (!apiKey) return console.log('::notice::KIT_API_KEY isn’t set yet, so the draft was only saved as a workflow artifact.')
  if (!segment || !/^\d+$/.test(segment)) throw new Error('Set the repository variable KIT_SEGMENT_ID to the numeric ID of the Kit segment the newsletter goes to.')

  const res = await fetch('https://api.kit.com/v4/broadcasts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Kit-Api-Key': apiKey },
    body: JSON.stringify({
      subject: issue.subject,
      preview_text: issue.previewText,
      content: issue.html,
      description: `Draft from GitHub Actions, ${now.toISOString().slice(0, 10)}`,
      public: false,
      published_at: now.toISOString(),
      send_at: null,
      subscriber_filter: [{ all: [{ type: 'segment', ids: [Number(segment)] }], any: null, none: null }],
    }),
  })
  if (!res.ok) throw new Error(`Kit refused the draft: HTTP ${res.status} ${(await res.text()).slice(0, 500)}`)
  const id = ((await res.json()) as { broadcast?: { id?: number } }).broadcast?.id
  console.log(`::notice::Saved as a draft broadcast in Kit${id ? ` (ID ${id})` : ''}. Review and send it in Kit.`)
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e)
  process.exit(1)
})
