import type { Metadata } from 'next'
import Link from '../../../../components/Link'
import Breadcrumbs from '@/components/Breadcrumbs'
import JsonLd from '@/components/JsonLd'
import { Faq, InShort } from '@/components/Blocks'
import { faqLd, pageMeta } from '@/lib/seo'
import { absoluteUrl } from '@/lib/site'
import { TIER_LABELS } from '@/patch-tuesday/guidance'
import { USER_AGENT } from '@/patch-tuesday/userAgent'

export const metadata: Metadata = pageMeta({
  title: 'How our Patch Tuesday pages are made',
  description: 'Where the Patch Tuesday data comes from, how the "patch first" tiers are worked out, how often it refreshes, what the bot fetches and the limits you should know about.',
  path: '/patch-tuesday/about',
  kicker: 'Patch Tuesday',
})

const FAQS = [
  {
    question: 'Is any of this written by AI?',
    answer: 'No. Every number and status comes from Microsoft or CISA data, the "patch first" tiers come from fixed rules, the install steps are written and reviewed by a person, and the summary sentences are templates filled in with the data.',
  },
  {
    question: 'How quickly does a new month appear?',
    answer: 'The bot checks every hour from 17:00 to 21:00 UTC on Tuesdays, so a new release normally appears within an hour of Microsoft publishing it at 18:00 UK time. It checks again every morning for revisions, new known issues and status changes.',
  },
  {
    question: 'Does it cover Adobe, Google or other vendors?',
    answer: "No. Only Microsoft's own security updates. Chromium fixes that Microsoft lists for Edge are counted, because Edge is a Microsoft product, but Edge updates on its own schedule.",
  },
  {
    question: 'What happens if Microsoft changes a page layout?',
    answer: "The bot checks the shape of everything it reads. If a page stops making sense, a new month is held back as a draft and the problem is raised for a person to fix. A month that's already live keeps its last good data and shows a warning instead.",
  },
]

export default function PatchTuesdayAbout() {
  const url = absoluteUrl('/patch-tuesday/about')
  return (
    <div className="wrap pt">
      <JsonLd data={{ '@context': 'https://schema.org', ...faqLd(FAQS, url) }} />
      <header className="page-head">
        <Breadcrumbs items={[{ name: 'Patch Tuesday', href: '/patch-tuesday' }, { name: 'How it works', href: '/patch-tuesday/about' }]} />
        <span className="eyebrow">Patch Tuesday</span>
        <h1>How our Patch Tuesday pages are made</h1>
      </header>
      <InShort text="A bot in GitHub Actions reads Microsoft's public security data every month, adds CISA's list of exploited vulnerabilities and Microsoft's known issues, sorts everything with fixed rules, and publishes the result here. It never guesses: if a fact is missing, the page says to check Microsoft's KB." />
      <div className="prose">
        <h2 id="sources">Where the data comes from</h2>
        <ul>
          <li><a href="https://msrc.microsoft.com/update-guide" rel="noopener" target="_blank">Microsoft Security Update Guide</a>, through its public CVRF API: every CVE, its severity, impact, CVSS score, exploitation status, affected products, the KB that fixes it and the build number afterwards.</li>
          <li><a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" rel="noopener" target="_blank">CISA Known Exploited Vulnerabilities catalogue</a>: a second, independent signal that a flaw is being exploited.</li>
          <li>Microsoft&rsquo;s Windows update history pages and each month&rsquo;s KB articles: release titles, prerequisites and known issues.</li>
          <li><a href="https://learn.microsoft.com/windows/release-health/" rel="noopener" target="_blank">Windows release health</a>: the status of each known issue (confirmed, mitigated, resolved).</li>
          <li>Microsoft&rsquo;s Windows lifecycle pages: which versions only get updates through Extended Security Updates or for certain editions.</li>
        </ul>
        <p>Download links point to the Microsoft Update Catalog. We never copy or host Microsoft&rsquo;s files, and we don&rsquo;t copy Microsoft&rsquo;s descriptions: known issues are summarised in a fixed sentence with a link to Microsoft&rsquo;s page.</p>

        <h2 id="rules">How &ldquo;patch first&rdquo; is worked out</h2>
        <ol>
          <li><strong>{TIER_LABELS[1]}</strong>: Microsoft says the flaw is exploited in the wild, or CISA lists it as known exploited.</li>
          <li><strong>{TIER_LABELS[2]}</strong>: a Critical remote code execution flaw, a flaw Microsoft rates &ldquo;exploitation more likely&rdquo;, one that was publicly disclosed before the fix, or one that needs steps beyond installing the update.</li>
          <li><strong>{TIER_LABELS[3]}</strong>: everything else that needs an update.</li>
        </ol>
        <p>Inside each tier, flaws in services that are often internet-facing or hold valuable server roles come first: Exchange, SharePoint, Remote Desktop, IIS and HTTP.sys, DNS Server, Netlogon, AD Certificate Services and similar. Then the CVSS score decides. Cloud-service flaws that Microsoft marks &ldquo;Customer Action Required: No&rdquo; are fixed in the service and need nothing from you.</p>
        <p>The install steps for each product are written by a person and kept with the site&rsquo;s code, so every change is reviewed. They describe the general method, not advice for a particular month.</p>

        <h2 id="schedule">When it runs</h2>
        <p>Microsoft publishes at 10:00 Pacific time, which is 18:00 in the UK all year round. The bot checks every hour from 17:00 to 21:00 UTC on Tuesdays, and every morning at 06:30 UTC for revisions, out-of-band releases and known-issue changes. Each month&rsquo;s page lists what changed since release.</p>

        <h2 id="bot">The bot</h2>
        <p>It runs in GitHub Actions, never on this website&rsquo;s server. It fetches one page at a time with pauses in between, uses cached copies where a page hasn&rsquo;t changed, and makes a few dozen requests a run. It identifies itself as:</p>
        <pre tabIndex={0}><code>{USER_AGENT}</code></pre>

        <h2 id="limits">Limits</h2>
        <ul>
          <li>Microsoft&rsquo;s KB article is always authoritative. Always test in your environment before a broad rollout.</li>
          <li>Known issues come from public pages, read automatically. If a page can&rsquo;t be read, the month shows a warning with a link instead of guessing.</li>
          <li>Microsoft only. Other vendors&rsquo; updates are out of scope.</li>
        </ul>

        <h2 id="licence">Using this data</h2>
        <p>The summaries, tiers and the way the data is arranged are free to reuse under <a href="https://creativecommons.org/licenses/by/4.0/" rel="noopener" target="_blank">CC BY 4.0</a>, with a link back to the month&rsquo;s page. The underlying facts come from Microsoft and CISA and remain subject to their own terms. Each month is also available as <code>.json</code>, <code>.csv</code> and <code>.md</code> at the same address.</p>
      </div>

      <section aria-labelledby="faqs">
        <h2 className="sub" id="faqs">Questions people ask</h2>
        <Faq items={FAQS} />
      </section>
      <p>
        <Link href="/patch-tuesday" className="btn ghost sm">← Latest Patch Tuesday</Link>
      </p>
    </div>
  )
}
