import Link from '../components/Link'
import type { Walkthrough } from '@/payload-types'
import { getScene } from './scenes'
import Badges, { isNew } from '@/components/engage/Badges'
import { CATEGORY_LABELS, type WalkthroughCategory } from './types'

/** A walkthrough card. Built ones show a still that changes to the recap on hover; planned ones say "coming soon". */
export default function WalkthroughCard({ w }: { w: Pick<Walkthrough, 'slug' | 'title' | 'summary' | 'status' | 'category'> & Partial<Pick<Walkthrough, 'editorsPick' | 'editorsPickNote' | 'createdAt'>> }) {
  const scene = getScene(w.slug)
  const cat = CATEGORY_LABELS[w.category as WalkthroughCategory]
  if (w.status === 'planned' || !scene) {
    return (
      <div className="wt-card planned">
        <div className="wt-thumb">Coming soon</div>
        <div className="wt-body"><span className="eyebrow">{cat}</span><h3>{w.title}</h3></div>
      </div>
    )
  }
  const mid = Math.max(1, Math.ceil(scene.steps.length / 3))
  const img = (step: number, theme: string, cls: string) => (
    // eslint-disable-next-line @next/next/no-img-element -- small SVG stills served by our own route
    <img src={`/walkthroughs/${w.slug}/thumb.svg?step=${step}&theme=${theme}`} alt="" loading="lazy" decoding="async" className={cls} width={600} height={360} />
  )
  return (
    <Link prefetch={false} href={`/walkthroughs/${w.slug}`} className="wt-card wt-thumb-anim">
      <div className="wt-thumb">
        {img(mid, 'dark', 'wt-ssr-dark wt-still')}
        {img(mid, 'light', 'wt-ssr-light wt-still')}
        {img(scene.steps.length, 'dark', 'wt-ssr-dark wt-still wt-still-end')}
        {img(scene.steps.length, 'light', 'wt-ssr-light wt-still wt-still-end')}
      </div>
      <div className="wt-body">
        <span className="eyebrow">{cat}</span>
        {(w.editorsPick || isNew(w.createdAt)) && <span className="wt-badges"><Badges pick={w.editorsPick} note={w.editorsPickNote} isNew={isNew(w.createdAt)} /></span>}
        <h3>{w.title}</h3>
        {w.summary && <p className="muted">{w.summary}</p>}
        <span className="muted">{scene.steps.length} steps · {scene.notation === 'archimate' ? 'ArchiMate notation' : scene.notation === 'c4' ? 'C4 notation' : scene.notation === 'sequence' ? 'Sequence diagram' : scene.notation === 'togaf' ? 'TOGAF ADM' : scene.notation === 'decision' ? 'Decision tree' : scene.notation === 'aws' ? 'AWS architecture icons' : scene.notation === 'azure' ? 'Azure architecture icons' : scene.comparison ? `${scene.comparison.panes.length} clouds compared` : 'Network diagram'}</span>
      </div>
    </Link>
  )
}
