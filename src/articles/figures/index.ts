import type { Scene } from '../../walkthroughs/types'
import { GOVERNANCE_FIGURES } from './governance'

/**
 * Article figures: still diagrams drawn with the walkthrough engine but not published as walkthroughs. An article
 * places one with `::walkthrough <figure-slug> 1`; StepFigure draws it with its summary as the caption and alt text,
 * and no "play the walkthrough" link. Slugs start with `fig-` so they never clash with a walkthrough.
 */
export const ARTICLE_FIGURES: Record<string, Scene> = Object.fromEntries(GOVERNANCE_FIGURES.map((s) => [s.slug, s]))
export const getFigure = (slug: string): Scene | undefined => (slug.startsWith('fig-') ? ARTICLE_FIGURES[slug] : undefined)
