/**
 * Studio pages other content can link to: each live studio's landing page, plus Document Studio's module pages
 * (`/apps/redact-documents`, `/apps/remove-document-metadata`). Keyed by the last part of the path, so a reference
 * item or template can say `tools: ['redact-documents']` or `studios: ['document-studio']`.
 */
import { DOCS_LANDINGS } from '../../docstudio/landing'
import { STUDIOS } from './studios'

export type StudioPage = { slug: string; href: string; title: string; summary: string }

const slugOf = (path: string) => path.replace(/^\/(apps\/)?/, '')

export function studioPages(): StudioPage[] {
  const live = STUDIOS.filter((s) => s.status === 'live')
  const pages: StudioPage[] = live.map((s) => ({ slug: slugOf(s.landing), href: s.landing, title: s.name, summary: s.tagline }))
  if (live.some((s) => s.id === 'documents')) {
    for (const l of DOCS_LANDINGS) if (l.id !== 'studio') pages.push({ slug: slugOf(l.path), href: l.path, title: l.kicker, summary: l.description })
  }
  return pages
}

export const studioPage = (slug: string) => studioPages().find((p) => p.slug === slug)
