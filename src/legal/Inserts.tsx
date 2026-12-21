import { CookieSettingsButton } from '@/components/Analytics'
import type { Integration, SiteSetting } from '@/payload-types'
import { CATEGORY_LABELS, KIND_LABELS, storageRows } from '@/lib/storageRegistry'
import { newsletterConfig } from '@/lib/newsletter'
import { DATA_SOURCES } from './dataSources'
import { TO_CONFIRM, type LegalInsert } from './pages'
import thirdParty from './third-party.json'
import SiteStatsNotice from './SiteStatsNotice'

type Ctx = { settings: SiteSetting & Record<string, unknown>; integrations: Integration }

const val = (v: unknown, what: string) => (typeof v === 'string' && v.trim() ? v.trim() : TO_CONFIRM(what))

/** Generated content a legal page section can show after its text: always built from code and settings. */
export default function LegalInsertView({ insert, ctx }: { insert: LegalInsert; ctx: Ctx }) {
  const s = ctx.settings
  const i = ctx.integrations
  const email = typeof s.contactEmail === 'string' && s.contactEmail ? s.contactEmail : null
  const mail = email ? <a href={`mailto:${email}`}>{email}</a> : <>{TO_CONFIRM('contact email')}</>
  switch (insert) {
    case 'operator':
      return (
        <dl className="legal-facts">
          <dt>Run by</dt><dd>{val(s.operatorName, 'operator name')}</dd>
          <dt>Address</dt><dd style={{ whiteSpace: 'pre-line' }}>{val(s.operatorAddress, 'operator address')}</dd>
          {typeof s.companyNumber === 'string' && s.companyNumber && <><dt>Company number</dt><dd>{s.companyNumber}</dd></>}
          {typeof s.vatNumber === 'string' && s.vatNumber && <><dt>VAT number</dt><dd>{s.vatNumber}</dd></>}
          <dt>Email</dt><dd>{mail}</dd>
        </dl>
      )
    case 'contact':
      return <p>Email {mail}.</p>
    case 'serverLogs':
      return <p><b>Server logs:</b> {val(s.serverLogRetention, 'server log retention')}</p>
    case 'analytics':
      return i.ga4MeasurementId ? (
        <>
          <p>We use <b>Google Analytics 4</b> to see which pages and tools are useful. It uses Google Consent Mode v2: until you allow analytics cookies, no analytics cookies are set and Google only receives cookieless signals.</p>
          <p>We send Google the name of what you did, the tool or page you used it on and, for some buttons, which option you picked (for example “download” or “copy”). <b>We never send what you type, paste or open in a tool.</b></p>
          <p>Analytics data is kept for <b>{val(s.analyticsRetention, 'analytics retention')}</b>, then deleted by Google. See <a href="https://policies.google.com/technologies/partner-sites" rel="noopener">how Google uses data from sites that use its services</a>.</p>
        </>
      ) : <p>We don’t use analytics at the moment. If we switch it on, it will only set cookies with your consent, and this section will say what it collects.</p>
    case 'siteStats':
      return <SiteStatsNotice />
    case 'advertising': {
      const cmp = i.consentMode === 'google-cmp'
      return (
        <>
          <p><b>Sponsor placements</b> are served by us and set no cookies. We count anonymous impressions and clicks.</p>
          {i.adsenseEnabled ? (
            <p><b>Google AdSense</b> ads only use cookies if you allow advertising cookies{cmp ? ', which you choose in Google’s consent message (a Google-certified consent management platform)' : ' in our cookie banner'}. Without consent, any ads Google shows aren’t personalised using advertising cookies. See <a href="https://policies.google.com/technologies/ads" rel="noopener">how Google uses cookies in advertising</a>.</p>
          ) : <p>We don’t show Google ads at the moment. If we switch them on, they will only use advertising cookies with your consent.</p>}
        </>
      )
    }
    case 'newsletter':
      return newsletterConfig(i) ? (
        <>
          <p>If you sign up for the monthly email, the form sends your email address, and any interests you tick, from your browser straight to <b>Kit</b> (Kit, Inc., formerly ConvertKit), which sends the newsletter for us. <b>Our server never receives or stores your address.</b></p>
          <ul>
            <li>Kit sends you a confirmation email first. You’re only added once you confirm (double opt-in).</li>
            <li>We use your address only to send the newsletter, because you asked for it (your consent). Withdraw it any time with the unsubscribe link in every email, or by emailing us.</li>
            <li>You stay on the list until you unsubscribe.</li>
            <li>Kit is based in the United States. It says it complies with the UK Extension to the EU–US Data Privacy Framework and uses contractual safeguards for other transfers. <a href="https://kit.com/privacy" rel="noopener">Kit’s privacy policy</a> explains what Kit itself records when it sends email.</li>
          </ul>
        </>
      ) : <p>We don’t send a newsletter at the moment. If we start one, it will be sign-up only, with a confirmation email first, and this section will say who sends it.</p>
    case 'storageTable': {
      const rows = storageRows({ analytics: Boolean(i.ga4MeasurementId), ads: Boolean(i.adsenseEnabled) })
      return (
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Category</th><th scope="col">What it’s for</th><th scope="col">How long</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.key}>
                  <td><code>{r.key}</code>{r.setBy !== 'Techies Help' && <><br /><span className="muted">Set by {r.setBy}</span></>}</td>
                  <td>{KIND_LABELS[r.kind]}</td>
                  <td>{CATEGORY_LABELS[r.category]}</td>
                  <td>{r.purpose}</td>
                  <td>{r.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
    }
    case 'consentButton':
      return i.consentMode === 'builtin' || !i.consentMode ? <p><CookieSettingsButton /></p> : <p>Use the privacy and cookie settings link shown by Google’s consent message to change your choices.</p>
    case 'thirdPartySoftware':
      return (
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Package</th><th scope="col">Version</th><th scope="col">Licence</th></tr></thead>
            <tbody>{thirdParty.map((p) => <tr key={p.name}><td><a href={p.url} rel="noopener">{p.name}</a></td><td>{p.version}</td><td>{p.license}</td></tr>)}</tbody>
          </table>
        </div>
      )
    case 'dataSources':
      return (
        <div className="table-wrap">
          <table>
            <thead><tr><th scope="col">Data</th><th scope="col">From</th><th scope="col">Used for</th></tr></thead>
            <tbody>{DATA_SOURCES.map((d) => <tr key={d.name}><td><a href={d.url} rel="noopener">{d.name}</a></td><td>{d.provider}</td><td>{d.usedFor}</td></tr>)}</tbody>
          </table>
        </div>
      )
    case 'securityTxt':
      return <p>Email {mail}. Our contact details are also in <a href="/.well-known/security.txt">security.txt</a>, in the standard format security researchers’ tools read.</p>
  }
}
