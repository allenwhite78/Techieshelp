import { existsSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'

import { templateLd } from '../lib/seo'
import { TEMPLATES, TEMPLATE_PAGES, CATEGORY_LABELS, MIME, LICENCE } from '.'
import { templateMarkdown } from './markdown'
import type { TemplateManifest } from './types'
import { studioPage, studioPages } from '../studio/platform/pages'

describe('template catalogue', () => {
  it('has unique slugs and known categories', () => {
    expect(new Set(TEMPLATES.map((t) => t.slug)).size).toBe(TEMPLATES.length)
    for (const t of TEMPLATES) expect(CATEGORY_LABELS[t.category]).toBeTruthy()
  })
  it('every live template has page copy and a content file, and vice versa', () => {
    const live = TEMPLATES.filter((t) => t.status === 'live').map((t) => t.slug).sort()
    expect(TEMPLATE_PAGES.map((p) => p.slug).sort()).toEqual(live)
    for (const slug of live) {
      const file = path.join(process.cwd(), 'templates/content', `${slug}.yaml`)
      expect(existsSync(file)).toBe(true)
      const t = parse(readFileSync(file, 'utf8')) as { format: string }
      expect(t.format).toBe(TEMPLATES.find((x) => x.slug === slug)!.format)
    }
  })
  it('every studio a template names is a live studio page', () => {
    for (const p of TEMPLATE_PAGES) for (const st of p.studios ?? []) expect(studioPage(st), `${p.slug} → ${st}`).toBeTruthy()
  })
  it('studio pages include Document Studio and its two module pages', () => {
    expect(studioPages().map((x) => [x.slug, x.href])).toEqual(expect.arrayContaining([
      ['document-studio', '/document-studio'], ['redact-documents', '/apps/redact-documents'], ['remove-document-metadata', '/apps/remove-document-metadata'], ['cloud-cost-explorer', '/apps/cloud-cost-explorer'],
    ]))
    expect(new Set(studioPages().map((x) => x.slug)).size).toBe(studioPages().length)
  })
  it('page copy has an In short of 2–3 sentences and at least 3 FAQs', () => {
    for (const p of TEMPLATE_PAGES) {
      const sentences = p.inShort.split(/(?<=\.)\s+/).length
      expect(sentences).toBeGreaterThanOrEqual(2)
      expect(sentences).toBeLessThanOrEqual(3)
      expect(p.faqs.length).toBeGreaterThanOrEqual(3)
      expect(new Set(p.faqs.map((f) => f.question)).size).toBe(p.faqs.length)
    }
  })
})

const manifest: TemplateManifest = {
  slug: 'post-incident-review',
  name: 'Post-Incident Review',
  format: 'word',
  version: '1.0',
  contents: ['Summary', 'Impact', 'Timeline'],
  files: [
    { file: 'post-incident-review-a4.docx', label: 'Word document (A4)', kind: 'docx', size: 'a4', bytes: 18809 },
    { file: 'post-incident-review-a4.dotx', label: 'Word template (A4)', kind: 'dotx', size: 'a4', bytes: 18820 },
  ],
  pdf: 'post-incident-review.pdf',
  previews: ['preview-1.png'],
  builtAt: '2026-12-08T00:00:00Z',
}

describe('templateLd', () => {
  const ld = templateLd({
    slug: 'post-incident-review',
    title: 'Post-Incident Review template',
    description: 'd',
    datePublished: '2026-12-08T00:00:00Z',
    dateModified: '2026-12-08T00:00:00Z',
    category: 'Operations and incidents',
    version: '1.0',
    licenceUrl: LICENCE.url,
    files: manifest.files.map((f) => ({ name: f.label, path: `/templates/post-incident-review/${f.file}`, mime: MIME[f.kind], bytes: f.bytes })),
    images: ['/templates/post-incident-review/preview-1.png'],
  })
  it('is a free, licensed CreativeWork with one MediaObject per file', () => {
    expect(ld['@type']).toBe('CreativeWork')
    expect(ld['@id']).toMatch(/\/templates\/post-incident-review#template$/)
    expect(ld.license).toBe('https://creativecommons.org/licenses/by/4.0/')
    expect(ld.isAccessibleForFree).toBe(true)
    expect(ld.associatedMedia).toHaveLength(2)
    expect(ld.associatedMedia[0]).toMatchObject({ '@type': 'MediaObject', encodingFormat: MIME.docx, contentSize: '18809 B' })
    expect(ld.encodingFormat).toEqual([MIME.docx, MIME.dotx])
    expect(() => JSON.parse(JSON.stringify(ld))).not.toThrow()
  })
})

describe('templateMarkdown', () => {
  const entry = TEMPLATES.find((t) => t.slug === 'post-incident-review')!
  const page = TEMPLATE_PAGES.find((p) => p.slug === 'post-incident-review')!
  const md = templateMarkdown(entry, page, manifest, 'https://techieshelp.com/templates/post-incident-review', '2026-12-08T00:00:00Z', 'https://techieshelp.com')
  it('has the H1, In short, contents, downloads, every FAQ and the canonical link', () => {
    expect(md.startsWith('# Post-Incident Review template (Word)')).toBe(true)
    expect(md).toContain(page.inShort)
    for (const c of manifest.contents) expect(md).toContain(c)
    expect(md).toContain('https://techieshelp.com/templates/post-incident-review/post-incident-review-a4.docx')
    for (const f of page.faqs) expect(md).toContain(f.question)
    expect(md).toContain('Canonical: https://techieshelp.com/templates/post-incident-review')
    expect(md).not.toMatch(/<script|gtag/)
  })
})
