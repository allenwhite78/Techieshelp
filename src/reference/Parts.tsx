import ItemEngage from '@/components/engage/ItemEngage'
import UsefulVote from '@/components/engage/UsefulVote'
import Link from '../components/Link'
import { Faq } from '@/components/Blocks'
import { formatDate } from '@/lib/site'
import type { FrameworkPage } from './pages'

/** The shared end of every reference page: next steps, FAQs, sources and the trademark notice. */
export function RefFooter({ f, extra }: { f: FrameworkPage; extra?: React.ReactNode }) {
  return (
    <>
      <section aria-labelledby="next">
        <h2 className="sub" id="next">Keep going</h2>
        <div className="ref-next">
          <Link className="btn sm" href={`/walkthroughs/${f.starter}`}>Watch the 5-minute walkthrough →</Link>
          <Link className="btn ghost sm" href={`/cheat-sheets/${f.cheatSheet}`}>Printable cheat sheet</Link>
          {extra}
        </div>
      </section>
      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={f.faqs} />
      </section>
      <UsefulVote itemType="reference" itemId={f.id} />
      <section aria-labelledby="sources">
        <h2 className="sub" id="sources">Sources</h2>
        <p className="muted">Checked against these on {formatDate(f.updated)}. Definitions are in our own words.</p>
        <ul>
          {f.sources.map((s) => <li key={s.url}><a href={s.url} rel="noopener" target="_blank">{s.title}</a></li>)}
        </ul>
        <p className="ref-notice">{f.notice}</p>
      </section>
    </>
  )
}

/** ⭐ Save and Recently used for a reference page header. */
export function RefEngage({ f }: { f: FrameworkPage }) {
  return <div className="item-actions"><ItemEngage itemType="reference" slug={f.id} title={f.title} /></div>
}
