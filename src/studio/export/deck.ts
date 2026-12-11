import type { ImageSlide } from '../../apps/kit/export/pptx'
import { NOTATION_LABELS, type StudioProject, type StudioView } from '../model'
import { notationsUsed } from './report'

/** The PowerPoint deck for a project: a title slide, then one slide per view, with the view's notes as speaker notes. */
export function deckFor(p: StudioProject, views: { view: StudioView; image: string; width: number; height: number }[]): { title: string; subtitle: string; slides: ImageSlide[] } {
  const used = notationsUsed(p)
  return {
    title: p.name || 'Architecture diagrams',
    subtitle: `${(used.length ? used : [p.notation]).map((n) => NOTATION_LABELS[n]).join(', ')} · ${views.length} view${views.length === 1 ? '' : 's'}`,
    slides: views.map(({ view, image, width, height }) => ({
      title: view.name,
      image, width, height,
      notes: [`${view.nodes.length} element${view.nodes.length === 1 ? '' : 's'} and ${view.edges.length} relationship${view.edges.length === 1 ? '' : 's'}.`].filter(Boolean).join('\n'),
    })),
  }
}
