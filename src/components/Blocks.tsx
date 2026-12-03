import Link from 'next/link'
import type { Author, Media, Sponsor } from '@/payload-types'

export function Faq({ items }: { items?: { question: string; answer: string; id?: string | null }[] | null }) {
  if (!items?.length) return null
  return (
    <div className="faq">
      {items.map((f, i) => (
        <details key={f.id ?? i} open={i === 0}>
          <summary>{f.question}</summary>
          <p>{f.answer}</p>
        </details>
      ))}
    </div>
  )
}

export function Avatar({ author, size = 40 }: { author: Author; size?: number }) {
  const img = typeof author.avatar === 'object' ? (author.avatar as Media | null) : null
  return img?.url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img className="avatar" src={img.sizes?.thumb?.url || img.url} alt={author.name} width={size} height={size} />
  ) : (
    <span className="avatar" aria-hidden="true">{author.name.slice(0, 1)}</span>
  )
}

export function AuthorBox({ author }: { author: Author }) {
  return (
    <div className="author-box">
      <Avatar author={author} size={56} />
      <div>
        <h3><Link href="/about">{author.name}</Link></h3>
        {author.role && <div className="role">{author.role}</div>}
        {author.shortBio && <p>{author.shortBio}</p>}
      </div>
    </div>
  )
}

export function SponsorDisclosure({ s }: { s?: { isSponsored?: boolean | null; sponsor?: unknown; label?: string | null } | null }) {
  if (!s?.isSponsored) return null
  const sponsor = typeof s.sponsor === 'object' ? (s.sponsor as Sponsor | null) : null
  const logo = sponsor && typeof sponsor.logo === 'object' ? (sponsor.logo as Media | null) : null
  return (
    <div className="sponsor-disclosure">
      <span className="chip sponsored">{s.label || 'Sponsored'}</span>
      {logo?.url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo.url} alt={sponsor?.name ?? ''} />
      )}
      <span>
        {sponsor ? (
          <>This is paid content from <a href={sponsor.url} rel="sponsored noopener" target="_blank">{sponsor.name}</a>. </>
        ) : (
          'This is paid content. '
        )}
        Our editorial standards still apply. <Link href="/advertise#standards" className="accent">How sponsorship works</Link>
      </span>
    </div>
  )
}
