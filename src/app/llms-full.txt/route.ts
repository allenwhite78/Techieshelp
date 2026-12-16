import { getApps, getArticles, getCheatSheets, getPatchRelease, getPatchReleaseList, getSettings, getWalkthroughs } from '@/lib/data'
import { releaseMarkdown } from '@/patch-tuesday/view'
import { getSheet } from '@/cheatsheets'
import { sheetMarkdown } from '@/cheatsheets/markdown'
import { contentDate } from '@/lib/contentDate'
import { articleMarkdown, toolMarkdown, walkthroughMarkdown } from '@/lib/twins'
import { absoluteUrl } from '@/lib/site'
import { FRAMEWORKS } from '@/reference/pages'
import { publishedReferences } from '@/reference/engine/registry'
import { dataMarkdown } from '@/reference/engine/markdown'
import { referenceMarkdown } from '@/reference/markdown'

export const dynamic = 'force-dynamic'

/** About 1.5 MB, per the SEO/AI standard §5.6. */
const CAP = 1_500_000

/**
 * llms-full.txt: the Markdown twins of every walkthrough, tool guide and article (newest first) in one file,
 * for AI assistants that want the full text. Later content types append their own sections.
 */
export async function GET() {
  const [s, apps, articles, walks, patches] = await Promise.all([getSettings(), getApps({ full: true }), getArticles({ limit: 5000, full: true }), getWalkthroughs(), getPatchReleaseList()])
  const latest = patches[0] ? await getPatchRelease(patches[0].slug) : null
  const sheetDocs = await getCheatSheets()
  const sections: { label: string; docs: string[] }[] = [
    { label: 'Reference', docs: [...FRAMEWORKS.map((f) => referenceMarkdown(f, absoluteUrl(`/reference/${f.id}`))), ...publishedReferences().map(dataMarkdown)] },
    { label: 'Cheat sheets', docs: sheetDocs.map((c) => [c, getSheet(c.slug)] as const).filter(([, x]) => x).map(([c, x]) => sheetMarkdown(x!, absoluteUrl(`/cheat-sheets/${c.slug}`), contentDate(c))) },
    { label: 'Patch Tuesday (latest month)', docs: latest ? [releaseMarkdown(latest.data, absoluteUrl(`/patch-tuesday/${latest.slug}`), latest.contentUpdatedAt ?? latest.updatedAt)] : [] },
    { label: 'Walkthroughs', docs: walks.filter((w) => w.status !== 'planned').map(walkthroughMarkdown).filter((m): m is string => !!m) },
    { label: 'Tools', docs: apps.filter((a) => a.status === 'live' || a.status === 'beta').map((a) => toolMarkdown(a)) },
    { label: 'Articles', docs: articles.docs.map((a) => articleMarkdown(a)) },
  ]
  const enc = new TextEncoder()
  let size = 0
  let dropped = 0
  const body: string[] = []
  for (const sec of sections) {
    const kept: string[] = []
    for (const d of sec.docs) {
      const n = enc.encode(d).length + 2
      if (size + n > CAP) { dropped++; continue }
      size += n
      kept.push(d)
    }
    if (kept.length) body.push(`# ${sec.label}\n`, ...kept)
  }
  const head = [
    `# ${s.siteName}: full text`,
    '',
    `> Every walkthrough, tool guide and article on ${absoluteUrl('/')} as Markdown. The index is ${absoluteUrl('/llms.txt')}.`,
    ...(dropped ? ['', `Note: capped at about 1.5 MB, so the ${dropped} oldest items are left out. Each page’s own Markdown version is listed in llms.txt.`] : []),
    '',
  ]
  return new Response([...head, ...body].join('\n\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
