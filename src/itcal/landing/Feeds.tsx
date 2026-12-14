import { calendarData } from '../data'
import { feedEvents, feedList } from '../feeds'
import { absoluteUrl } from '@/lib/site'
import FeedLink from './FeedLink'
import EmbedBuilder from './EmbedBuilder'
import { CATEGORIES, type Category } from '../model'
import Link from '@/components/Link'

/**
 * Public calendar feeds (handoff §7), listed on the landing page: one subscribe-once URL per category. Server
 * component; counts are computed from the static data at build or revalidate time.
 */
export default function Feeds() {
  const now = new Date()
  const data = calendarData(now)
  const today = now.toISOString().slice(0, 10)
  const until = `${Number(today.slice(0, 4)) + 5}${today.slice(4)}`
  const upcomingIds = new Set(data.events.filter((e) => e.date >= today && e.date <= until && e.kind !== 'own').map((e) => e.product))
  const embedProducts = data.products.filter((p) => upcomingIds.has(p.id)).map((p) => ({ id: p.id, name: p.name }))
  const embedCategories = [...new Set(data.events.filter((e) => upcomingIds.has(e.product)).map((e) => e.category))].filter((c): c is Category => c !== 'own').map((id) => ({ id, name: CATEGORIES[id] })).sort((a, b) => a.name.localeCompare(b.name))
  const feeds = feedList(data).map((f) => ({ ...f, n: feedEvents(data, f.id, today).length })).filter((f) => f.n > 0)
  return (
    <section id="feeds" className="itcal-feeds prose" aria-labelledby="itcal-feeds-h">
      <h2 id="itcal-feeds-h">Subscribe to a calendar feed</h2>
      <p>Each feed is a calendar you subscribe to once. Your calendar app checks it for new and moved dates, so it stays up to date without you doing anything. In Outlook choose <b>Add calendar → Subscribe from web</b>; in Google Calendar choose <b>Other calendars → From URL</b>; on a Mac or iPhone choose <b>New calendar subscription</b>. Then paste the feed’s address. For only the products you run, build a stack in the studio and download it as a calendar file.</p>
      <ul className="itcal-feed-list">
        {feeds.map((f) => {
          const url = absoluteUrl(`/data/it-calendar/feeds/${f.id}.ics`)
          return (
            <li key={f.id}>
              <span><b>{f.name}</b> <span className="muted small">{f.n} date{f.n === 1 ? '' : 's'}</span></span>
              <code>{url}</code>
              <FeedLink href={url.replace(/^https?:/, 'webcal:')} feed={f.id} />
            </li>
          )
        })}
      </ul>
      <h2 id="itcal-embed-h">Put upcoming dates on your own site</h2>
      <p>Show the next few deadlines on an intranet page, a wiki or a team site. Pick what to show, copy the code and paste it into the page. It shows the current dates every time it loads, with a link back here. It works wherever you can paste an iframe; the widget has no ads and no tracking.</p>
      <EmbedBuilder site={absoluteUrl('').replace(/\/$/, '')} categories={embedCategories} products={embedProducts} />
      <p>Also from the same dates: <Link href="/this-month-in-it">This month in IT</Link>, and <Link href="/end-of-support">end of support dates by product</Link>.</p>
    </section>
  )
}
