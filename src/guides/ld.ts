/**
 * JSON-LD for a setup guide (SEO/AI standard §2): TechArticle + HowTo with HowToStep per step, totalTime,
 * estimatedCost (GBP, when known), tools and FAQPage. Step text uses the default values, never the reader's.
 * Built from the shared helpers in src/lib/seo.ts (orgId, siteId, ogImage, faqLd).
 */
import { absoluteUrl } from '../lib/site'
import { faqLd, ogImage, orgId, siteId } from '../lib/seo'
import { fill } from './template'
import { stepAnchor, updatedDate, type PublicGuide } from './public'
import { DIFFICULTY_LABELS, GUIDE_CATEGORIES } from './types'

const plain = (s: string) => s.replace(/\s+/g, ' ').trim()

/** Which tools a guide's steps use, for HowTo `tool`. */
export function howToTools(g: PublicGuide): string[] {
  const t = new Set<string>()
  for (const s of g.steps) {
    if (s.portal?.breadcrumb?.length || s.portal?.settings?.length) t.add('Web browser (admin portal)')
    if (s.cli?.code) t.add({ az: 'Azure CLI', aws: 'AWS CLI', gcloud: 'Google Cloud CLI', oci: 'OCI CLI', other: 'Command line' }[s.cli.tool ?? 'other'] ?? 'Command line')
    if (s.powershell) t.add('PowerShell')
    if (s.bicep) t.add('Bicep')
    if (s.terraform) t.add('Terraform')
  }
  return [...t]
}

export function guideLd(g: PublicGuide, opts: { vendorNames?: string[] } = {}) {
  const url = absoluteUrl(`/guides/${g.slug}`)
  const vars = g.variables ?? []
  const steps = g.steps.map((s, i) => ({
    '@type': 'HowToStep',
    position: i + 1,
    name: plain(fill(s.title, vars)),
    text: plain(`${fill(s.why, vars)} Check it worked: ${fill(s.verify.expected, vars)}`),
    url: `${url}#${stepAnchor(i)}`,
  }))
  const modified = updatedDate(g)
  const published = g.publishedAt || g.createdAt || modified
  return [
    {
      '@type': 'TechArticle',
      '@id': `${url}#article`,
      headline: g.title,
      name: g.title,
      description: g.summary,
      url,
      mainEntityOfPage: url,
      image: ogImage(g.title, 'Setup guide'),
      articleSection: GUIDE_CATEGORIES[g.category] ?? 'Setup guides',
      abstract: g.inShort || undefined,
      ...(g.difficulty === 'intermediate' ? {} : { proficiencyLevel: g.difficulty === 'beginner' ? 'Beginner' : 'Expert' }),
      educationalLevel: DIFFICULTY_LABELS[g.difficulty],
      about: (opts.vendorNames ?? []).map((name) => ({ '@type': 'Thing', name })),
      inLanguage: 'en-GB',
      isAccessibleForFree: true,
      datePublished: published,
      dateModified: modified,
      author: { '@id': orgId },
      publisher: { '@id': orgId },
      isPartOf: { '@id': siteId },
      mainEntity: { '@id': `${url}#howto` },
    },
    {
      '@type': 'HowTo',
      '@id': `${url}#howto`,
      name: g.title,
      description: g.outcome,
      url,
      inLanguage: 'en-GB',
      totalTime: `PT${Math.max(1, Math.round(g.timeMinutes))}M`,
      ...(typeof g.costGbp === 'number' ? { estimatedCost: { '@type': 'MonetaryAmount', currency: 'GBP', value: g.costGbp } } : {}),
      tool: howToTools(g).map((name) => ({ '@type': 'HowToTool', name })),
      ...(g.prerequisites?.length ? { supply: g.prerequisites.map((p) => ({ '@type': 'HowToSupply', name: plain(fill(p.item, vars)) })) } : {}),
      step: steps,
    },
    faqLd(g.faqs, url),
  ].filter(Boolean)
}
