import Link from '../Link'
import { appStudios } from '@/studio/platform/studios'
import { monthLabel } from '@/patch-tuesday/types'

/**
 * The home page's Studios section (Chalks, 22 Dec 2026; master roadmap C1 item 0c): one large card per live app studio,
 * from `STUDIOS`, so a new studio appears here once it's live and has card pictures
 * (`public/images/studios/cards/<id>-dark.webp` and `-light.webp`, 640 × 400; a test checks they exist). Patch Tuesday
 * and This month in IT sit below as a compact row. Every claim in the facts line must be true of every studio shown.
 */
export default function StudiosSection({ patch }: { patch?: { slug: string; exploited: number; critical: number } }) {
  const n = patch ? patch.exploited || patch.critical : 0
  return (
    <section className="section home-studios" aria-labelledby="home-studios">
      <div className="wrap">
        <div className="section-head">
          <h2 id="home-studios">Studios: full apps, free in your browser</h2>
          <Link href="/studios" className="link-arrow">All studios →</Link>
        </div>
        <ul className="home-studios-cards">
          {appStudios().map((s) => (
            <li key={s.id}>
              <Link prefetch={false} href={s.landing} className="home-studio">
                {/* Only the picture for the reader's theme is fetched: the other is display: none and lazy. */}
                {(['dark', 'light'] as const).map((t) => (
                  // eslint-disable-next-line @next/next/no-img-element -- small, pre-sized WebP
                  <img key={t} className={`for-${t}`} src={`/images/studios/cards/${s.id}-${t}.webp`} alt="" width={640} height={400} loading="lazy" decoding="async" />
                ))}
                <div className="home-studio-body">
                  <h3>{s.name}{s.beta && <span className="chip studio-beta">Beta</span>}</h3>
                  <p>{s.tagline}</p>
                  <span className="btn primary sm">Open {s.name}</span>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        <ul className="home-studios-facts">
          <li>Nothing uploaded</li>
          <li>Your work stays in your browser</li>
          <li>Exports to Office and PDF</li>
          <li>No sign-up</li>
        </ul>
        <div className="home-monthly">
          {patch && (
            <Link prefetch={false} href={`/patch-tuesday/${patch.slug}`}>
              <span className={`home-monthly-badge${patch.exploited > 0 ? ' hot' : ''}`} aria-hidden="true">{n}</span>
              <span>
                <b>Patch Tuesday, {monthLabel(patch.slug)}</b>
                <small>{patch.exploited > 0 ? `${n} exploited zero-day${n === 1 ? '' : 's'}` : `${n} critical fix${n === 1 ? '' : 'es'}`}, sorted into what to patch first</small>
              </span>
            </Link>
          )}
          <Link prefetch={false} href="/this-month-in-it">
            <span className="home-monthly-badge" aria-hidden="true">▦</span>
            <span><b>This month in IT</b><small>Support dates, releases and deadlines for the month</small></span>
          </Link>
        </div>
      </div>
    </section>
  )
}
