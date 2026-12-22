/**
 * Markdown twins (SEO/AI standard §5.5): a clean Markdown version of each content page at `<path>.md`,
 * built from the same data as the HTML page. No navigation, ads, scripts, analytics or user input.
 */
import type { App, Article, Category, Walkthrough } from '@/payload-types'
import { TOOL_REFERENCE_MD } from '@/apps/referenceMarkdown'
import { aboutMarkdown, aboutTool } from '@/apps/about'
import { absoluteUrl } from './site'
import { trustFor } from './trust'
import { contentDate } from './contentDate'
import { lexicalToMarkdown } from './lexicalMarkdown'
import { getScene } from '@/walkthroughs/scenes'
import { transcriptMarkdown } from '@/walkthroughs/transcript'
import { getContent } from '@/walkthroughs/content'
import { CATEGORY_LABELS, type WalkthroughCategory } from '@/walkthroughs/types'

const day = (iso?: string | null) => (iso ? iso.slice(0, 10) : '')
const faqsMd = (faqs?: { question: string; answer: string }[] | null) =>
  faqs?.length ? ['## Questions people ask', ...faqs.map((f) => `### ${f.question}\n\n${f.answer}`)].join('\n\n') : ''
const footer = (path: string, updated: string) =>
  `---\n\nUpdated ${day(updated)} · Source: ${absoluteUrl(path)} · Techies Help (https://techieshelp.com)`

const join = (parts: (string | number | false | null | undefined)[]) => parts.filter((p): p is string => typeof p === 'string' && !!p.trim()).join('\n\n') + '\n'

const catNames = (cats: App['categories']) => (cats ?? []).filter((c): c is Category => typeof c === 'object').map((c) => c.name)

export function toolMarkdown(app: App, reading: { slug?: string | null; title: string }[] = []): string {
  const path = `/apps/${app.slug}`
  const related = (app.relatedApps ?? []).filter((r): r is App => typeof r === 'object' && (r.status === 'live' || r.status === 'beta'))
  return join([
    `# ${app.name}`,
    `> ${app.tagline}`,
    `**In short:** ${app.summary}`,
    reading.length && `**Background reading:** ${reading.slice(0, 2).map((r) => `[${r.title}](${absoluteUrl(`/articles/${r.slug}`)})`).join(' · ')}`,
    catNames(app.categories).length && `Topics: ${catNames(app.categories).join(', ')}`,
    app.processing === 'browser' || !app.processing ? 'Runs entirely in your browser. Nothing you enter is uploaded.' : app.processing === 'local-ai' ? 'The AI model runs on your device. Nothing you enter is uploaded.' : app.processing === 'lookup' ? trustFor('lookup', app.slug).text : app.processing === 'echo' ? 'Our server reads only your own IP address from the connection and logs nothing.' : 'Uses a server-side service for one optional feature, which is labelled on the page.',
    app.features?.length && ['## What it does', ...app.features.map((f) => `- **${f.title}:** ${f.description ?? ''}`.trim())].join('\n'),
    app.howTo?.length && ['## How to use it', ...app.howTo.map((s, i) => `${i + 1}. **${s.step.replace(/[.:]?$/, ".")}**${s.detail ? ` ${s.detail}` : ''}`)].join('\n'),
    TOOL_REFERENCE_MD[app.slug ?? '']?.(),
    app.body && `## The guide\n\n${lexicalToMarkdown(app.body).replace(/^## /gm, '### ')}`,
    faqsMd(app.faqs),
    related.length && ['## Related tools', ...related.map((r) => `- [${r.name}](${absoluteUrl(`/apps/${r.slug}`)}): ${r.tagline}`)].join('\n'),
    (app.status === 'live' || app.status === 'beta') && aboutMarkdown(aboutTool(app.component), app.slug === 'it-deadline-calendar' ? 'About this studio' : undefined),
    footer(path, contentDate(app)),
  ])
}

/** The article's pinned tools (relatedApps), as on the page under "In short". */
function tryIt(a: Article): string | null {
  const tools = (a.relatedApps ?? []).filter((r): r is App => typeof r === 'object' && (r.status === 'live' || r.status === 'beta')).slice(0, 2)
  return tools.length ? `**Try it:** ${tools.map((t) => `[${t.name}](${absoluteUrl(`/apps/${t.slug}`)}): ${t.tagline}`).join(' · ')}` : null
}

export type ArticlePinsMd = { guides: { href: string; title: string }[]; sheets: { href: string; title: string }[] }
/** The guides and cheat sheets that pin this article, as on the page under "In short". */
function pinLines(p?: ArticlePinsMd): (string | null)[] {
  const line = (label: string, items: { href: string; title: string }[]) => (items.length ? `**${label}:** ${items.slice(0, 2).map((i) => `[${i.title}](${absoluteUrl(i.href)})`).join(' · ')}` : null)
  return p ? [line('Step-by-step guide', p.guides), line('Cheat sheet', p.sheets)] : []
}

export function articleMarkdown(a: Article, pins?: ArticlePinsMd): string {
  const path = `/articles/${a.slug}`
  return join([
    `# ${a.title}`,
    `**In short:** ${a.inShort || a.excerpt}`,
    tryIt(a),
    ...pinLines(pins),
    `Published ${day(a.publishedAt)} · Updated ${day(contentDate(a))}`,
    a.keyTakeaways?.length && ['## Key takeaways', ...a.keyTakeaways.map((k) => `- ${k.point}`)].join('\n'),
    lexicalToMarkdown(a.content),
    // Explainers: [^n] markers in the text become Markdown footnotes.
    a.layout === 'explainer' && a.citations?.length && ['## Sources', ...a.citations.map((c, i) => `[^${i + 1}]: ${c.title}${c.publisher ? `, ${c.publisher}` : ''}. ${c.url}`)].join('\n\n'),
    faqsMd(a.faqs),
    footer(path, contentDate(a)),
  ])
}

export function walkthroughMarkdown(w: Walkthrough): string | null {
  const scene = getScene(w.slug)
  if (!scene) return null
  const c = getContent(w.slug)
  const path = `/walkthroughs/${w.slug}`
  const keyPoints = w.keyPoints?.length ? w.keyPoints.map((k) => k.point) : c?.keyPoints
  return join([
    `# ${w.title}`,
    `**In short:** ${w.inShort || c?.inShort || w.summary || scene.summary}`,
    `${CATEGORY_LABELS[w.category as WalkthroughCategory] ?? ''} · Animated walkthrough · ${scene.steps.length} steps. Watch it at ${absoluteUrl(path)}`,
    keyPoints?.length && ['## Key points', ...keyPoints.map((k) => `- ${k}`)].join('\n'),
    w.intro,
    transcriptMarkdown(scene),
    faqsMd(w.faqs?.length ? w.faqs : c?.faqs),
    footer(path, contentDate(w)),
  ])
}

/** Response for a twin: Markdown, kept out of Google's index but readable by AI crawlers. */
export function markdownResponse(md: string | null, path: string): Response {
  if (!md) return new Response('Not found', { status: 404, headers: { 'X-Robots-Tag': 'noindex' } })
  return new Response(md, {
    headers: {
      'Content-Type': 'text/markdown; charset=utf-8',
      'X-Robots-Tag': 'noindex',
      Link: `<${absoluteUrl(path)}>; rel="canonical"`,
      'Cache-Control': 'public, max-age=300, s-maxage=3600',
    },
  })
}

