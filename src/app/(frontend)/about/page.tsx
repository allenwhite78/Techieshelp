import type { Metadata } from 'next'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { Avatar } from '@/components/Blocks'
import { getPrimaryAuthor, getSettings } from '@/lib/data'
import { pageMeta, personLd } from '@/lib/seo'

export async function generateMetadata(): Promise<Metadata> {
  const a = await getPrimaryAuthor()
  return pageMeta({
    title: a ? `About ${a.name}` : 'About',
    description: a?.shortBio || 'Who is behind Techies Help.',
    path: '/about',
    kicker: 'About',
  })
}

/** Tidy stray doubled full stops from admin text ("..") without touching a real ellipsis ("..."). */
const tidy = (t: string) => t.replace(/(?<!\.)\.\.(?!\.)/g, '.')

export default async function AboutPage() {
  const [a, settings] = await Promise.all([getPrimaryAuthor(), getSettings()])
  const email = settings.contactEmail || 'contact@techieshelp.com'
  return (
    <div className="wrap">
      {a && <JsonLd data={{ '@context': 'https://schema.org', '@type': 'ProfilePage', mainEntity: personLd(a) }} />}
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'About', href: '/about' }]} />
        <span className="eyebrow">Who’s behind it</span>
        <h1>{a?.name ?? 'About'}</h1>
        {a?.role && <p className="mono accent" style={{ fontSize: 16 }}>{a.role}</p>}
      </header>
      {a && (
        <div className="author-box" style={{ maxWidth: 820 }}>
          <Avatar author={a} size={56} />
          <div>
            <p style={{ marginTop: 0, fontSize: 18, color: 'var(--text)' }}>{tidy(a.shortBio ?? '')}</p>
            {a.bio && a.bio.split(/\n{2,}/).map((para, i) => <p key={i}>{tidy(para)}</p>)}
            {!!a.expertise?.length && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 16 }}>
                {a.expertise.map((e) => <span key={e} className="chip">{e}</span>)}
              </div>
            )}
            {!!a.links?.length && (
              <p style={{ marginTop: 16 }}>
                {a.links.map((l) => (
                  <a key={l.id} href={l.url} rel="me noopener" target="_blank" className="link-arrow" style={{ marginRight: 16 }}>{l.label} ↗</a>
                ))}
              </p>
            )}
          </div>
        </div>
      )}
      <section className="about-contact" style={{ maxWidth: 820, margin: '32px 0 64px' }} aria-labelledby="about-contact">
        <h2 id="about-contact" style={{ fontSize: 22 }}>Get in touch</h2>
        <p>
          Spotted a mistake, got an idea for a tool, or want to talk about sponsoring? Email <a href={`mailto:${email}`}>{email}</a>.
        </p>
      </section>
    </div>
  )
}
