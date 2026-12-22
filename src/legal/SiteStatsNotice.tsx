import GpcStatus from '@/components/GpcStatus'
import { getClient } from '@/lib/data'
import { RETENTION } from '@/stats/config'

/**
 * The privacy notice's "Site stats" section (claude/proposal-site-stats.md S3), built from the code and the
 * retention settings so it always matches what's collected. Plain statements of what happens, not legal claims.
 */
export default async function SiteStatsNotice() {
  const g = await getClient().then((p) => p.findGlobal({ slug: 'site-stats', depth: 0 })).catch(() => null) as { dailyMonths?: number; monthlyYears?: string } | null
  const daily = g?.dailyMonths ?? RETENTION.dailyMonths
  const years = g?.monthlyYears ?? String(RETENTION.monthlyYears)
  const monthly = years === 'forever' ? 'for as long as the site runs' : `for ${years} year${years === '1' ? '' : 's'}`
  return (
    <>
      <p>We also count visits ourselves, with <b>Site stats</b>, so we know which pages and tools are useful. It’s our own code on our own server. No other company receives the data, and it isn’t used for advertising or to build a profile of you.</p>
      <ul>
        <li><b>No cookies, and nothing stored on your device.</b> There’s no banner for it because there’s nothing to accept.</li>
        <li><b>What your browser sends:</b> the address of the page, the domain of the site that linked to it (not the full link), and, when you use a tool, the name of what you did (for example “download”). Never what you type, paste or open in a tool.</li>
        <li><b>What our server works out:</b> your device type (desktop, mobile or tablet) and browser family from the browser details. These details are then discarded.</li>
        <li><b>Counting visitors without knowing who you are:</b> to count each visitor once a day, our server scrambles your IP address and browser details together with a random value that changes every day. The scrambled codes are deleted shortly after midnight (UTC), along with that day’s random value, so visits on different days can’t be linked. Your IP address is never stored.</li>
        <li><b>What’s kept:</b> totals only, such as “this page had 120 views from 80 visitors on 3 March”, “12 visits from Google started on this page”, or “9 visitors used this tool”. Visits from other sites are grouped as Google, Bing, AI assistants or other sites. There’s never a record of an individual visit. Daily totals are kept for {daily} months, then added into monthly totals, which are kept {monthly}.</li>
        <li><b>Why:</b> to improve the site. The lawful basis is our legitimate interest in knowing which pages work.</li>
      </ul>
      <h3>How to opt out</h3>
      <p>Turn on <a href="https://globalprivacycontrol.org/" rel="noopener">Global Privacy Control</a> in your browser and Site stats ignores your visits completely. It’s on by default in Brave and the DuckDuckGo browser, it’s a setting in Firefox, and in Chrome, Edge and Safari an extension such as Privacy Badger adds it. It’s free, and it works on every page without us storing anything on your device.</p>
      <GpcStatus />
    </>
  )
}
