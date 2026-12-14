import Link from '@/components/Link'
import { liveStudios } from '@/studio/platform/studios'

/**
 * "Open the studio" hero on a quick tool whose page is a studio's landing page (IT Calendar handoff §8; CIO
 * direction §4.7: cross-links both ways). Renders nothing unless that studio is live.
 */
export default function StudioHero({ slug }: { slug: string }) {
  const s = liveStudios().find((x) => x.landing === `/apps/${slug}`)
  if (!s) return null
  return (
    <aside className="studio-hero" aria-label={`${s.name} studio`}>
      <div className="studio-hero-icon" aria-hidden="true">{s.icon}</div>
      <div className="studio-hero-text">
        <p className="studio-hero-kicker">Studio</p>
        <h2>Go deeper with the {s.name}</h2>
        <p>{s.tagline}. Build your own stack, zoom a lifecycle timeline from a week to ten years, see what’s at risk, add the dates to your calendar, and export to Excel, Word, PDF or PowerPoint. Free, no sign-up, and your stack stays in your browser.</p>
        <p className="studio-hero-actions">
          <Link href={s.app} className="btn primary">Open the {s.name} studio →</Link>
          <Link href={`${s.app}?sample=1`} className="btn ghost">Try it with a sample stack</Link>
        </p>
      </div>
    </aside>
  )
}
