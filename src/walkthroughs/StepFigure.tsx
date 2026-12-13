import Link from '../components/Link'
import { getScene } from './scenes'
import { THEMES, frameSvg } from './render'
import { finalFrame } from './state'
import { getFigure } from '../articles/figures'

/**
 * One walkthrough step drawn as a still figure (explainer articles, §11): the finished state of step `step`
 * (1-based), its title and caption, and a link that opens the full walkthrough on that step. Server-rendered,
 * both themes, no player script.
 */
export default function StepFigure({ slug, step, note }: { slug: string; step: number; note?: string | null }) {
  const figure = getFigure(slug)
  if (figure) return <ArticleFigure scene={figure} note={note} />
  const scene = getScene(slug)
  if (!scene) return null
  const i = Math.min(scene.steps.length, Math.max(1, Math.round(step) || 1)) - 1
  const s = scene.steps[i]!
  const f = finalFrame(scene, i, true)
  const uid = `sf-${slug}-${i}-`
  return (
    <figure className="step-figure">
      <div className="wt-svg wt-ssr-dark" role="img" aria-label={`${scene.title}, step ${i + 1}: ${s.title}`} dangerouslySetInnerHTML={{ __html: frameSvg(scene, f, THEMES.dark, `${uid}d-`) }} />
      <div className="wt-svg wt-ssr-light" role="img" aria-label={`${scene.title}, step ${i + 1}: ${s.title}`} dangerouslySetInnerHTML={{ __html: frameSvg(scene, f, THEMES.light, `${uid}l-`) }} />
      <figcaption>
        <b>{s.title}.</b> {note || s.caption}{' '}
        <Link href={`/walkthroughs/${slug}?step=${i + 1}`} className="link-arrow">
          Play the walkthrough from here →
        </Link>
      </figcaption>
    </figure>
  )
}

/** An article figure (src/articles/figures): a still diagram with a text description underneath and no player link. */
function ArticleFigure({ scene, note }: { scene: NonNullable<ReturnType<typeof getFigure>>; note?: string | null }) {
  const i = scene.steps.length - 1
  const f = finalFrame(scene, i, true)
  const uid = `af-${scene.slug}-`
  const alt = `${scene.title}. ${scene.summary}`
  return (
    <figure className="step-figure article-figure">
      <div className="af-scroll" tabIndex={0} role="region" aria-label={`Diagram: ${scene.title}`}>
        <div className="wt-svg wt-ssr-dark" role="img" aria-label={alt} dangerouslySetInnerHTML={{ __html: frameSvg(scene, f, THEMES.dark, `${uid}d-`) }} />
        <div className="wt-svg wt-ssr-light" role="img" aria-label={alt} dangerouslySetInnerHTML={{ __html: frameSvg(scene, f, THEMES.light, `${uid}l-`) }} />
      </div>
      <figcaption>
        <b>{scene.title}.</b> {note || scene.summary}
      </figcaption>
    </figure>
  )
}
