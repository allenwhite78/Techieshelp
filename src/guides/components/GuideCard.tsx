import Link from '../../components/Link'
import type { Guide, Vendor } from '@/payload-types'
import { DIFFICULTY_LABELS, GUIDE_CATEGORIES, type Difficulty, type GuideCategory } from '../types'

const timeBand = (m: number) => (m <= 30 ? 'short' : m <= 90 ? 'medium' : 'long')

/** A guide card. Carries data-* attributes for the /guides filter; planned guides say "Coming soon". */
export default function GuideCard({ g }: { g: Pick<Guide, 'slug' | 'title' | 'summary' | 'status' | 'category' | 'difficulty' | 'timeMinutes' | 'costNote' | 'freeToTry' | 'vendors'> }) {
  const cat = GUIDE_CATEGORIES[g.category as GuideCategory]
  const vendors = (g.vendors ?? []).filter((v): v is Vendor => typeof v === 'object' && v !== null)
  const attrs = {
    'data-guide': '',
    'data-category': g.category,
    'data-vendors': vendors.map((v) => v.slug).join(' '),
    'data-difficulty': g.difficulty,
    'data-time': timeBand(g.timeMinutes ?? 0),
    'data-free': g.freeToTry ? '1' : '0',
    'data-text': `${g.title} ${g.summary ?? ''} ${vendors.map((v) => v.name).join(' ')}`.toLowerCase(),
  }
  if (g.status !== 'published')
    return (
      <div className="card gd-card planned" {...attrs}>
        <span className="eyebrow">{cat} · Coming soon</span>
        <h3>{g.title}</h3>
      </div>
    )
  return (
    <Link prefetch={false} href={`/guides/${g.slug}`} className="card gd-card" {...attrs}>
      <span className="eyebrow">{cat}</span>
      <h3>{g.title}</h3>
      {g.summary && <p className="muted">{g.summary}</p>}
      <span className="gd-card-meta mono">{DIFFICULTY_LABELS[g.difficulty as Difficulty]} · {g.timeMinutes} min · {g.costNote}</span>
    </Link>
  )
}
