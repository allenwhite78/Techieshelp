/**
 * The monthly newsletter draft (competitive improvements §4), built by rule from published site data only: no
 * generated prose. GitHub Actions pushes it to Kit as a draft broadcast; a person reviews and sends it.
 */
import { TIER_LABELS } from '../patch-tuesday/guidance'
import { monthLabel, type PatchRelease } from '../patch-tuesday/types'

export type FeedItem = { title: string; url: string; date: string; category: string; description: string }
export type Issue = { subject: string; previewText: string; html: string; text: string }

/** Kit refuses to send a broadcast without this placeholder. */
export const UNSUBSCRIBE = '{{ unsubscribe_url }}'

const SECTIONS: { category: string; heading: string }[] = [
  { category: 'Setup guide', heading: 'New setup guides' },
  { category: 'Walkthrough', heading: 'New walkthroughs' },
  { category: 'Article', heading: 'New articles' },
  { category: 'Cheat sheet', heading: 'New cheat sheets' },
  { category: 'Template', heading: 'New templates' },
]
const MAX_PER_SECTION = 8

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const n = (x: number) => x.toLocaleString('en-GB')
const strip = (title: string) => title.replace(/^(Walkthrough|Cheat sheet|Template|Guide|Setup guide): /, '')

/** Feed items published in [from, to), newest first, excluding Patch Tuesday (it has its own section). */
export function itemsInWindow(items: FeedItem[], from: Date, to: Date): FeedItem[] {
  return items
    .filter((i) => i.category !== 'Patch Tuesday')
    .filter((i) => {
      const t = new Date(i.date).getTime()
      return t >= from.getTime() && t < to.getTime()
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

/** Minimal RSS 2.0 reader for the site's own /feed.xml. */
export function parseFeed(xml: string): FeedItem[] {
  const tag = (block: string, name: string) => {
    const m = new RegExp(`<${name}>([\\s\\S]*?)</${name}>`).exec(block)
    return m ? m[1]!.replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim() : ''
  }
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, b]) => ({
    title: tag(b!, 'title'),
    url: tag(b!, 'link'),
    date: new Date(tag(b!, 'pubDate')).toISOString(),
    category: tag(b!, 'category'),
    description: tag(b!, 'description'),
  }))
}

type Input = {
  site: string
  /** The month the issue is for, e.g. "2026-dec". */
  issueSlug: string
  release: PatchRelease | null
  items: FeedItem[]
  /** Include the "use our tools from your AI assistant" note (only once @techieshelp.com/mcp is on npm). */
  mcp: boolean
}

export function buildIssue({ site, issueSlug, release, items, mcp }: Input): Issue {
  const month = monthLabel(issueSlug)
  const html: string[] = []
  const text: string[] = []
  const link = (href: string, label: string) => `<a href="${esc(href)}">${esc(label)}</a>`
  const h2 = (t: string) => {
    html.push(`<h2>${esc(t)}</h2>`)
    text.push('', t.toUpperCase())
  }

  html.push(`<p>Hello, here’s what changed on Techies Help this month.</p>`)
  text.push(`Hello, here’s what changed on Techies Help this month.`)

  if (release) {
    const s = release.stats
    const url = `${site}/patch-tuesday/${release.slug}`
    h2(`Patch Tuesday: ${monthLabel(release.slug)}`)
    const line = `${n(s.total)} fixes · ${n(s.critical)} critical · ${n(s.exploited)} exploited · ${n(s.kev)} in CISA KEV`
    html.push(`<p><b>${esc(line)}</b></p>`)
    text.push(line)
    const first = release.priorities.filter((p) => p.tier === 1)
    if (first.length) {
      const byId = new Map(release.cves.map((c) => [c.id, c]))
      html.push(`<p>${esc(TIER_LABELS[1])}:</p><ul>`)
      text.push(`${TIER_LABELS[1]}:`)
      for (const p of first.slice(0, 6)) {
        const c = byId.get(p.cve)
        if (!c) continue
        html.push(`<li>${esc(c.id)}: ${esc(c.title)}</li>`)
        text.push(`- ${c.id}: ${c.title}`)
      }
      html.push('</ul>')
    }
    html.push(`<p>${link(url, 'See the full month, what to patch first and known issues')}</p>`)
    text.push(`Full month: ${url}`)
  }

  const featured = items.find((i) => i.category === 'Walkthrough')
  if (featured) {
    h2('Walkthrough to watch')
    html.push(`<p>${link(featured.url, strip(featured.title))}${featured.description ? `: ${esc(featured.description)}` : ''}</p>`)
    text.push(`${strip(featured.title)}: ${featured.url}`)
  }

  for (const sec of SECTIONS) {
    const list = items.filter((i) => i.category === sec.category && i !== featured).slice(0, MAX_PER_SECTION)
    if (!list.length) continue
    h2(sec.heading)
    html.push('<ul>', ...list.map((i) => `<li>${link(i.url, strip(i.title))}</li>`), '</ul>')
    text.push(...list.map((i) => `- ${strip(i.title)}: ${i.url}`))
  }

  if (mcp) {
    h2('Use the tools from your AI assistant')
    html.push(`<p>Our free MCP server lets AI assistants call Techies Help tools directly. ${link(`${site}/mcp`, 'How to set it up')}</p>`)
    text.push(`Our free MCP server lets AI assistants call Techies Help tools directly: ${site}/mcp`)
  }

  html.push(`<hr><p>You’re getting this because you signed up at techieshelp.com. <a href="${UNSUBSCRIBE}">Unsubscribe</a>.</p>`)
  text.push('', `You’re getting this because you signed up at techieshelp.com. Unsubscribe: ${UNSUBSCRIBE}`)

  const preview = release
    ? `Patch Tuesday: ${n(release.stats.exploited)} exploited, ${n(release.stats.critical)} critical. Plus what’s new.`
    : 'What’s new on Techies Help this month.'
  return { subject: `Techies Help: ${month}`, previewText: preview, html: html.join('\n'), text: text.join('\n') }
}
