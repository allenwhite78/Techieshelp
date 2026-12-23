import { getApps, getArticles, getCheatSheets, getIntegrations, getPatchReleaseList, getSettings, getWalkthroughs } from '@/lib/data'
import { getSheet } from '@/cheatsheets'
import { getPublicTemplates } from '@/templates/public'
import { FRAMEWORKS } from '@/reference/pages'
import { publishedReferences } from '@/reference/engine/registry'
import { getTopicsWithCounts } from '@/lib/taxonomy'
import { absoluteUrl } from '@/lib/site'
import { guideLlmsLines } from '@/guides/sitemap'

export const dynamic = 'force-dynamic'

/** llms.txt — a plain-markdown map of the site for AI assistants and agents (https://llmstxt.org). */
export async function GET() {
  const [s, i, apps, articles, topics, walks, patches, sheetDocs] = await Promise.all([getSettings(), getIntegrations(), getApps(), getArticles({ limit: 5000 }), getTopicsWithCounts(), getWalkthroughs(), getPatchReleaseList(), getCheatSheets()])
  const templates = await getPublicTemplates()
  const guideLines = await guideLlmsLines()
  const lines = [
    `# ${s.siteName}`,
    '',
    `> ${i.llmsIntro || s.description}`,
    '',
    'Tools that save an afternoon. Studios that save a week. Free browser-based tools, animated walkthroughs and practitioner-written analysis for IT engineers, sysadmins and solution architects. Sponsored content is always labelled.',
    '',
    'Each tool, walkthrough and article below links to a clean Markdown version of its page. The HTML page is the same URL without `.md`.',
    '',
    '## Tools',
    ...apps.filter((a) => a.status === 'live' || a.status === 'beta').map((a) => `- [${a.name}](${absoluteUrl(`/apps/${a.slug}.md`)}): ${a.tagline.replace(/\s+/g, ' ')}`),
    `- [Diagram Studio](${absoluteUrl('/diagram-studio.md')}): a free architecture diagram editor that runs in the browser, with ready-made templates`,
    `- [IT Calendar](${absoluteUrl('/apps/it-deadline-calendar.md')}): a free studio for end-of-support, release and compliance dates for the products you run, with a zoomable lifecycle timeline and calendar feeds`,
    `- [Cloud Cost Explorer](${absoluteUrl('/apps/cloud-cost-explorer.md')}): a free studio (Beta) for AWS, Azure, Google Cloud and Oracle (OCI) bills and any FOCUS export (FOCUS, CUR 2.0, Azure cost details, the Google Cloud billing export, OCI cost reports), month after month, analysed in the browser without uploading the bill`,
    `- [Document Studio](${absoluteUrl('/document-studio.md')}): a free studio that redacts and cleans PDF, Word, Excel, PowerPoint, image and text files in the browser, checks every output for leftovers, and never uploads them or uses AI`,
    `- [Redact documents](${absoluteUrl('/apps/redact-documents.md')}): Document Studio's Redact module: find personal data, identifiers and secrets in PDF, Word, Excel, image and text files, remove them for good and check the result, in the browser`,
    `- [Remove document metadata](${absoluteUrl('/apps/remove-document-metadata.md')}): Document Studio's Clean before sharing module: strip authors, comments, tracked changes, speaker notes and photo locations from PDF, Office and image files in the browser`,
    `- [PDF workbench](${absoluteUrl('/apps/pdf-workbench.md')}): Document Studio's PDF module: reorder, merge, split, number, watermark, compress and convert PDFs in the browser`,
    `- [Bundle builder](${absoluteUrl('/apps/document-bundle-builder.md')}): Document Studio's bundle module: sections of documents into one PDF with a cover, index, page or Bates numbers, bookmarks and a SHA-256 evidence manifest`,
    `- [Compare documents](${absoluteUrl('/apps/compare-documents.md')}): Document Studio's Compare versions module: compare two Word files, PDFs or a Word file against a PDF word by word, with moved paragraphs and changed numbers picked out, and export Word with real tracked changes, a marked-up PDF or a report`,
    `- [Fill and sign PDF](${absoluteUrl('/apps/fill-and-sign-pdf.md')}): Document Studio's form module: fill in PDF forms, add text, highlights and stamps, and place a picture of a signature (not a certified electronic signature), in the browser`,
    `- [Screenshot annotator](${absoluteUrl('/apps/screenshot-annotator.md')}): Document Studio's image module: number steps, add arrows, callouts and solid redaction boxes to screenshots, tidy many pictures at once, and make a step-by-step Word or PDF guide, in the browser`,
    `- [Spreadsheet cleaner](${absoluteUrl('/apps/spreadsheet-cleaner.md')}): Document Studio's spreadsheet module: tidy CSV and Excel files, standardise dates and UK phone numbers, find near duplicates, match two lists, compare versions, summarise and redact columns, in the browser`,
    `- [Mail merge](${absoluteUrl('/apps/mail-merge.md')}): Document Studio's mail merge module: Word or PDF letters, certificates, A4 address labels and email drafts from a CSV or Excel list, with checks before anything is made, in the browser; it never sends anything`,
    `- [All studios](${absoluteUrl('/studios')}): Diagram Studio, the IT Calendar, Cloud Cost Explorer, Document Studio and Patch Tuesday, free and in the browser`,
    `- [This month in IT](${absoluteUrl('/this-month-in-it')}): this month's IT end-of-support dates, major releases, regulation deadlines and Patch Tuesday, with sources`,
    `- [End of support by product](${absoluteUrl('/end-of-support')}): version-by-version support dates for Windows Server, SQL Server, VMware ESXi, Ubuntu, Kubernetes and more`,
    `- [MCP server](${absoluteUrl('/mcp')}): use these tools from an AI assistant (Claude, Copilot, Grok Build) with the free \`@techieshelp.com/mcp\` package`,
    `- [Roadmap of upcoming tools](${absoluteUrl('/roadmap')})`,
    '',
    ...(walks.length ? ['## Walkthroughs', ...walks.filter((w) => w.status !== 'planned').map((w) => `- [${w.title}](${absoluteUrl(`/walkthroughs/${w.slug}.md`)}): ${(w.summary ?? '').replace(/\s+/g, ' ')}`), ''] : []),
    ...(sheetDocs.length
      ? ['## Cheat sheets', ...sheetDocs.map((c) => getSheet(c.slug)).filter((x) => x !== null).map((x) => `- [${x.title}](${absoluteUrl(`/cheat-sheets/${x.slug}.md`)}): ${x.summary}`), '']
      : []),
    ...guideLines,
    '## Reference',
    `- [Architecture frameworks explained](${absoluteUrl('/reference')}): ArchiMate, C4 and TOGAF in plain English`,
    ...FRAMEWORKS.map((f) => `- [${f.title}](${absoluteUrl(`/reference/${f.id}.md`)}): ${f.tagline}`),
    ...publishedReferences().map((r) => `- [${r.title}](${absoluteUrl(`/reference/${r.id}.md`)}): ${r.tagline}`),
    '',
    ...(templates.length ? ['## Templates', ...templates.map(({ entry, inShort }) => `- [${entry.title} template](${absoluteUrl(`/templates/${entry.slug}.md`)}): ${inShort.split('. ')[0]}.`), ''] : []),
    ...(patches.length
      ? [
          '## Patch Tuesday',
          `- [Patch Tuesday hub](${absoluteUrl('/patch-tuesday')}): Microsoft's monthly security updates, what to patch first and known issues, refreshed daily`,
          ...patches.slice(0, 6).map((r) => `- [${r.title}](${absoluteUrl(`/patch-tuesday/${r.slug}.md`)}): ${r.inShort.replace(/\s+/g, ' ')} Data: ${absoluteUrl(`/patch-tuesday/${r.slug}.json`)}`),
          '',
        ]
      : []),
    '## Topics',
    ...topics.map((t) => `- [${t.name}](${absoluteUrl(`/topics/${t.slug}`)}): ${(t.description ?? '').replace(/\s+/g, ' ')}`),
    '',
    '## Articles',
    ...articles.docs.map((a) => `- [${a.title}](${absoluteUrl(`/articles/${a.slug}.md`)}): ${a.excerpt.replace(/\s+/g, ' ')}`),
    '',
    '## About',
    `- [The vision](${absoluteUrl('/vision')}): what Techies Help is and how it is funded`,
    `- [About the author](${absoluteUrl('/about')})`,
    `- [Advertise](${absoluteUrl('/advertise')})`,
    '',
    '## Optional',
    `- [RSS feed](${absoluteUrl('/feed.xml')})`,
    `- [Patch Tuesday RSS feed](${absoluteUrl('/patch-tuesday/feed.xml')})`,
    `- [Sitemap](${absoluteUrl('/sitemap.xml')})`,
    `- [Full text of guides, walkthroughs and articles](${absoluteUrl('/llms-full.txt')})`,
  ]
  return new Response(lines.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
