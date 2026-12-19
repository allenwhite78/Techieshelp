import { studioPage } from '../studio/platform/pages'
import { FORMAT_LABELS, licenceOf, type CatalogueEntry, type TemplateManifest, type TemplatePage } from './types'

/** Markdown twin of a template page (standard §5.5): the same content as the HTML page, no scripts or navigation. */
export function templateMarkdown(entry: CatalogueEntry, page: TemplatePage, m: TemplateManifest, url: string, updated: string, origin: string): string {
  const lines = [
    `# ${entry.title} template (${FORMAT_LABELS[entry.format]})`,
    '',
    `> In short: ${page.inShort}`,
    '',
    '## What it is and when to use it',
    '',
    ...page.about.flatMap((p) => [p, '']),
    ...(page.example
      ? [
          '## A filled-in example',
          '',
          page.example.intro,
          '',
          `### ${page.example.title}`,
          '',
          ...page.example.fields.map((f) => `- **${f.label}:** ${f.value}`),
          '',
          ...page.example.sections.flatMap((s) => [`#### ${s.heading}`, '', ...(s.paragraphs ?? []).flatMap((x) => [x, '']), ...(s.items?.length ? [...s.items.map((x) => `- ${x}`), ''] : [])]),
        ]
      : []),
    `## What's inside`,
    '',
    ...m.contents.map((c, i) => `${i + 1}. ${c}`),
    '',
    '## Downloads',
    '',
    ...m.files.map((f) => `- [${f.label}](${origin}/templates/${entry.slug}/${f.file})`),
    ...(m.pdf ? [`- [PDF preview](${origin}/templates/${entry.slug}/${m.pdf})`] : []),
    '',
    `Version ${m.version}. Licence: [${licenceOf(entry).name}](${licenceOf(entry).url}).`,
    '',
    '## Questions people ask',
    '',
    ...page.faqs.flatMap((f) => [`### ${f.question}`, '', f.answer, '']),
    ...studiosMd(page, origin),
    `Updated: ${updated.slice(0, 10)}`,
    '',
    `Canonical: ${url}`,
    '',
  ]
  return lines.join('\n')
}

/** "Studios that help", when the template names any (only live studio pages). */
function studiosMd(page: TemplatePage, origin: string): string[] {
  const list = (page.studios ?? []).map(studioPage).filter((x) => !!x)
  return list.length ? ['## Studios that help', '', ...list.map((x) => `- [${x.title}](${origin}${x.href}): ${x.summary}`), ''] : []
}
