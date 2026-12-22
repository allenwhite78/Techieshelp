import Link from '@/components/Link'
import { getSettings } from '@/lib/data'
import { aboutDay, monthYear, testedLine, type About } from './index'

/**
 * "About this tool": release information near the bottom of every tool and studio page (Chalks, 22 Dec 2026). A row
 * without real data isn't shown, and by Chalks's decision there's no row for limitations. Server-rendered, no script;
 * a <details> that is always open on wider screens (styles.css) and closed to start with on phones.
 */
export default async function AboutPanel({ about: a, heading = 'About this tool', reportHref }: { about: About; heading?: string; /** The page's own feedback form; without one, the contact address in Site settings. */ reportHref?: string }) {
  const report = reportHref ?? `mailto:${(await getSettings()).contactEmail || 'contact@techieshelp.com'}`
  return (
    <details className="about-panel">
      <summary><h2>{heading}</h2></summary>
      <dl>
        {a.released && <div><dt>Released</dt><dd><time dateTime={a.released}>{monthYear(a.released)}</time></dd></div>}
        {a.reviewed && <div><dt>Last reviewed</dt><dd>{a.reviewed}</dd></div>}
        {a.standards.length > 0 && <div><dt>Standards and versions</dt><dd>{a.standards.join(', ')}</dd></div>}
        {a.tested && <div><dt>Tested</dt><dd>{testedLine(a.tested)}</dd></div>}
        {a.changes.length > 0 && (
          <div>
            <dt>Recent changes</dt>
            <dd>
              <ul>{a.changes.map((c) => <li key={c.date + c.text}><time dateTime={c.date}>{aboutDay(c.date)}</time>: {c.text}</li>)}</ul>
              {a.historyUrl && <a href={a.historyUrl} rel="noopener" target="_blank">Full history</a>}
            </dd>
          </div>
        )}
        <div><dt>Something wrong?</dt><dd><a href={report}>Report a problem</a> or <Link href="/security">report a security issue</Link></dd></div>
      </dl>
    </details>
  )
}
