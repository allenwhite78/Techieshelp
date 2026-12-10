import Breadcrumbs from '@/components/Breadcrumbs'
import RichText from '@/components/RichText'
import { getIntegrations, getSettings } from '@/lib/data'
import { formatDate } from '@/lib/site'
import type { LegalPage } from '@/payload-types'
import LegalInsertView from './Inserts'
import './legal.css'
import { LEGAL_PAGE_LABELS, missingOperatorDetails, sectionAnchors, type LegalInsert, type LegalPageKey } from './pages'

/**
 * One legal or trust page: title, last updated, an optional summary box, sections with their own anchors (and any
 * generated content), and the change log. No ads. Signed-in editors see drafts with a banner saying what's missing.
 */
export default async function LegalPageView({ doc, preview }: { doc: LegalPage; preview: boolean }) {
  const [settings, integrations] = await Promise.all([getSettings(), getIntegrations()])
  const key = doc.page as LegalPageKey
  const sections = doc.sections ?? []
  const anchors = sectionAnchors(sections.map((s) => s.heading))
  const missing = missingOperatorDetails(settings as never, key)
  return (
    <div className="wrap legal-page">
      <header className="page-head">
        <Breadcrumbs items={[{ name: LEGAL_PAGE_LABELS[key], href: `/${key}` }]} />
        <span className="eyebrow">Techies Help</span>
        <h1>{doc.title}</h1>
        {doc.intro && <p>{doc.intro}</p>}
        <p className="muted legal-updated">Last updated {formatDate(doc.lastUpdated ?? doc.updatedAt)}</p>
      </header>

      {preview && (
        <aside className="callout warning" role="note">
          <strong>Draft preview: only signed-in editors can see this page.</strong>
          {missing.length ? ` Before publishing, fill in Site settings → Legal & operator: ${missing.join(', ')}.` : ' The operator details are filled in, so you can publish it from the admin panel.'}
        </aside>
      )}

      <div className="with-aside">
        <div className="prose legal-body">
          {!!doc.summary?.length && (
            <section className="in-short legal-summary" aria-label="Summary">
              <span className="in-short-label">In short</span>
              <ul>{doc.summary.map((p) => <li key={p.id ?? p.point}>{p.point}</li>)}</ul>
            </section>
          )}
          {sections.map((s, n) => (
            <section key={s.id ?? anchors[n]} aria-labelledby={anchors[n]}>
              <h2 id={anchors[n]}>
                {s.heading} <a className="legal-anchor" href={`#${anchors[n]}`} aria-label={`Link to “${s.heading}”`}>#</a>
              </h2>
              {s.body ? <RichText data={s.body} ctx={{ autoLinks: false }} /> : null}
              {s.insert ? <LegalInsertView insert={s.insert as LegalInsert} ctx={{ settings: settings as never, integrations }} /> : null}
            </section>
          ))}
          {!!doc.changeLog?.length && (
            <section aria-labelledby="change-log" className="legal-changelog">
              <h2 id="change-log">Change log</h2>
              <ul>{doc.changeLog.map((c) => <li key={c.id ?? c.date}><b>{formatDate(c.date)}:</b> {c.note}</li>)}</ul>
            </section>
          )}
        </div>
        <aside aria-label="On this page">
          <nav className="toc">
            <h2>On this page</h2>
            <ol>{sections.map((s, n) => <li key={anchors[n]}><a href={`#${anchors[n]}`}>{s.heading}</a></li>)}</ol>
          </nav>
        </aside>
      </div>
    </div>
  )
}
