'use client'
import Link from '../components/Link'
import { useCallback, useMemo, useRef, useState } from 'react'
import { Check, Field, Segmented, SourceLinks, ToolBar, downloadText, useRunShortcut, useUrlState, type ToolProps } from './kit'
import { PROVIDERS, cleanName, fmtTtl, isInternalIp, query, txtValue as txtValueOf, type Provider } from './kit/doh'
import { BlockedPanel, ResolverChoice, SwitchedNote, useNetwork } from './kit/doh-ui'
import { MAX_PASTE, OS_LABELS, parseLocal, type Os } from './kit/local-compare/parse'
import { compare } from './kit/local-compare/compare'
import { LAST_CHECKED, SOURCES,
  CATEGORIES, CAT_ORDER, GRADE_COLOUR, MAX_SECURITY_TXT, NCSC, NCSC_CATS, RPKI_LABEL, SAMPLE_DOMAIN, badgeSnippets, badgeSvg, combinedScript, fmtDate, reportMarkdown,
  ripestatUi, runCheck, sampleFetcher, sampleQ, splitCombined, withSecurityTxt, type Cat, type CatScore, type Finding, type Level, type Q, type Report,
} from './DomainHealth.logic'
import { track } from '@/lib/track'

const TOOL = 'domain-health-check'
const DEFAULTS = { d: '', resolver: 'cloudflare', rpki: true, sectxt: true }

const LV: Record<Level, { icon: string; label: string; color: string }> = {
  fail: { icon: '✗', label: 'Problem', color: 'var(--rose)' },
  warn: { icon: '!', label: 'Warning', color: 'var(--amber)' },
  ok: { icon: '✓', label: 'OK', color: 'var(--lime)' },
  info: { icon: 'i', label: 'Note', color: 'var(--blue)' },
}
const ORDER: Level[] = ['fail', 'warn', 'info', 'ok']

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

function CopyButton({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [done, setDone] = useState(false)
  return (
    <button type="button" className="btn ghost sm" onClick={async () => { if (await copy(text)) { setDone(true); setTimeout(() => setDone(false), 1500) } }}>
      {done ? 'Copied ✓' : label}
    </button>
  )
}

export default function DomainHealth({ query: q }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, q, '1', 'query')
  const resolver: Provider = s.resolver === 'google' ? 'google' : 'cloudflare'
  const [report, setReport] = useState<Report | null>(null)
  const [sample, setSample] = useState(false)
  const [via, setVia] = useState<Provider | null>(null)
  const [busy, setBusy] = useState(false)
  const [step, setStep] = useState('')
  const [err, setErr] = useState<string | null>(null)
  const [view, setView] = useState<'report' | 'ncsc'>('report')
  const net = useNetwork()
  const runId = useRef(0)
  const parsed = useMemo(() => cleanName(s.d), [s.d])

  const run = useCallback(async () => {
    if (!s.d.trim()) return setErr('Enter a domain, such as contoso.com')
    if (parsed.error) return setErr(parsed.error)
    setErr(null)
    const id = ++runId.current
    setBusy(true)
    setStep('Checking your network can reach the resolver')
    const provider = await net.check(resolver)
    if (id !== runId.current) return
    if (!provider) {
      setReport(null)
      setBusy(false)
      return
    }
    const qf: Q = (n, t, o) => query(provider, n, t, o)
    const r = await runCheck(qf, parsed.name, { rpki: s.rpki, securityTxt: s.sectxt, onStep: (x) => id === runId.current && setStep(x) })
    if (id !== runId.current) return
    setReport(r)
    setSample(false)
    setVia(provider)
    setBusy(false)
    setView('report')
    track('app_use', { app: TOOL, action: 'run' })
  }, [s.d, s.rpki, s.sectxt, parsed, resolver, net])
  useRunShortcut(() => void run())

  const loadSample = async () => {
    const id = ++runId.current
    reset({ d: SAMPLE_DOMAIN })
    setErr(null)
    const r = await runCheck(sampleQ(), SAMPLE_DOMAIN, { rpki: true, securityTxt: true, fetcher: sampleFetcher, sample: true })
    if (id !== runId.current) return
    setReport(r)
    setSample(true)
    setVia('cloudflare')
    setBusy(false)
  }
  const clear = () => {
    runId.current++
    reset()
    setReport(null)
    setErr(null)
    setBusy(false)
  }

  return (
    <div className="tool lk dh">
      <ToolBar tool={TOOL} onSample={() => void loadSample()} onClear={clear} share />
      <Field label="Domain" error={err} hint="Your organisation’s main domain, such as contoso.com. An email address works too.">
        {(id) => (
          <input
            id={id}
            className="mono"
            value={s.d}
            onChange={(e) => set({ d: e.target.value.slice(0, 300) })}
            onKeyDown={(e) => e.key === 'Enter' && void run()}
            placeholder="contoso.com"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            aria-invalid={Boolean(err)}
          />
        )}
      </Field>
      <ResolverChoice value={resolver} onChange={(v) => set({ resolver: v })} what="the domain and about 80 related names" />
      <div className="dh-opts">
        <Check label="Check RPKI route protection with RIPEstat" checked={s.rpki} onChange={(v) => set({ rpki: v })} hint="Sends up to 6 of the domain’s public web and mail server IP addresses to RIPEstat (RIPE NCC) from your browser." />
        <Check label="Look for security.txt" checked={s.sectxt} onChange={(v) => set({ sectxt: v })} hint={<>Your browser asks the domain’s own website for <span className="mono">/.well-known/security.txt</span>. Most sites block this from other pages; you can paste the file instead.</>} />
      </div>
      <div className="lk-actions">
        <button type="button" className="btn" onClick={() => void run()} disabled={busy}>{busy ? 'Checking…' : report && !sample ? 'Re-check' : 'Check domain'}</button>
        <span className="muted lk-kbd">or press Ctrl+Enter</span>
        {s.d && !report && !busy && q?.d && <span className="muted lk-note" role="status">Press Check domain to run the live check for {s.d}.</span>}
      </div>

      <div className="lk-results" aria-live="polite" aria-busy={busy}>
        {busy && <p className="muted lk-note" role="status">{step}…</p>}
        {net.blocked && net.report && <BlockedPanel report={net.report} />}
        {net.switched && report && !sample && <SwitchedNote to={net.switched} />}
        {report && (
          <>
            <GradeCard r={report} sample={sample} via={via} />
            <div className="seg dh-views" role="tablist" aria-label="View">
              <button type="button" role="tab" aria-selected={view === 'report'} className={view === 'report' ? 'on' : ''} onClick={() => setView('report')}>Report</button>
              <button type="button" role="tab" aria-selected={view === 'ncsc'} className={view === 'ncsc' ? 'on' : ''} onClick={() => setView('ncsc')}>UK NCSC guidance</button>
            </div>
            {view === 'report' ? <ReportView r={report} onPaste={(text) => setReport(withSecurityTxt(report, text))} /> : <NcscView r={report} />}
            {report.exists && <Badge r={report} sample={sample} />}
            {report.exists && report.grade.letter === 'A' && !sample && via && <JoinHallOfFame domain={report.domain} provider={via} />}
            {report.exists && <WhatYouSee r={report} />}
          </>
        )}
      </div>

      <HowGraded />
      <p className="note">Checks follow the DNS, CAA, RPKI and security.txt standards and the NCSC’s guidance; last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
      <p className="note">
        Related: <Link href="/domain-health/hall-of-fame">Domain Health Hall of Fame</Link> · <Link href="/apps/email-auth-record-generator">SPF, DKIM &amp; DMARC Record Generator</Link> · <Link href="/apps/mail-flow-troubleshooter">Email Delivery Troubleshooter</Link> · <Link href="/apps/dns-lookup">DNS Lookup</Link> · <Link href="/apps/dns-record-generator">DNS Record &amp; Zone File Generator</Link> · <Link href="/apps/rdap-lookup">RDAP Domain &amp; IP Lookup</Link>
      </p>
    </div>
  )
}

function GradeCard({ r, sample, via }: { r: Report; sample: boolean; via: Provider | null }) {
  const c = r.findings.reduce((a, f) => ({ ...a, [f.level]: a[f.level] + 1 }), { fail: 0, warn: 0, ok: 0, info: 0 } as Record<Level, number>)
  return (
    <section className="dh-grade" aria-label={`Grade ${r.grade.letter} for ${r.domain}`} style={{ '--g': GRADE_COLOUR[r.grade.letter] } as React.CSSProperties}>
      <div className="dh-letter" aria-hidden="true">{r.grade.letter}</div>
      <div className="dh-grade-body">
        <h3>
          <span className="mono">{r.domain}</span> scores {r.grade.score}/100 {sample && <span className="pill">Sample data, no network</span>}
        </h3>
        <p className="muted lk-note">
          Checked {fmtDate(r.checkedAt)} from public DNS{via ? ` via ${PROVIDERS[via].short}` : ''}. {c.fail} problem{c.fail === 1 ? '' : 's'}, {c.warn} warning{c.warn === 1 ? '' : 's'}.
          {r.zone !== r.domain && <> Zone: <span className="mono">{r.zone}</span>.</>}
        </p>
        {r.grade.caps.map((x) => <p key={x} className="dh-cap">{x}</p>)}
        <div className="dh-grade-actions">
          <button type="button" className="btn ghost sm" onClick={() => downloadText(`domain-health-${r.domain}.md`, reportMarkdown(r), 'text/markdown')}>Download report (.md)</button>
        </div>
      </div>
    </section>
  )
}

function catState(c: CatScore): { icon: string; label: string; color: string } {
  if (c.score === null) return { icon: '–', label: CATEGORIES[c.cat].weight ? 'Not checked' : 'Not graded', color: 'var(--muted)' }
  return LV[c.worst === 'fail' ? 'fail' : c.worst === 'warn' ? 'warn' : 'ok']
}

function FindingList({ fs }: { fs: Finding[] }) {
  return (
    <ul className="mf-findings">
      {[...fs].sort((x, y) => ORDER.indexOf(x.level) - ORDER.indexOf(y.level)).map((f, i) => (
        <li key={i} style={{ '--c': LV[f.level].color } as React.CSSProperties}>
          <span className="mf-icon" aria-label={LV[f.level].label}>{LV[f.level].icon}</span>
          <div>
            <strong>{f.title}</strong>
            {f.detail && <p>{f.detail}</p>}
            {f.fix && <p><b>Fix:</b> {f.fix}</p>}
            {f.record && <p className="mono mf-rec">{f.record.host} {f.record.type} {f.record.value}</p>}
          </div>
        </li>
      ))}
    </ul>
  )
}

function ReportView({ r, onPaste }: { r: Report; onPaste: (text: string) => void }) {
  const [hideOk, setHideOk] = useState(false)
  const [paste, setPaste] = useState('')
  return (
    <div className="dh-report">
      <div className="table-wrap">
        <table className="result dh-summary">
          <thead><tr><th>Check</th><th>Weight</th><th>Result</th></tr></thead>
          <tbody>
            {r.grade.cats.filter((c) => r.findings.some((f) => f.cat === c.cat) || c.score !== null).map((c) => {
              const st = catState(c)
              return (
                <tr key={c.cat}>
                  <td><a href={`#dh-${c.cat}`}>{CATEGORIES[c.cat].label}</a></td>
                  <td className="mono">{CATEGORIES[c.cat].weight || '–'}</td>
                  <td style={{ color: st.color }}>{st.icon} {st.label}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <Check label="Hide passing checks" checked={hideOk} onChange={setHideOk} />
      {CAT_ORDER.map((cat) => {
        const fs = r.findings.filter((f) => f.cat === cat && !(hideOk && f.level === 'ok'))
        const extra = cat === 'rpki' ? <RpkiTable r={r} /> : cat === 'securitytxt' && r.securityTxt?.state === 'unreachable' ? (
          <div className="callout dh-paste">
            <p>
              Your browser wasn’t allowed to read <a href={`https://${r.domain}/.well-known/security.txt`} target="_blank" rel="noopener noreferrer nofollow" className="mono">https://{r.domain}/.well-known/security.txt</a> (most sites block this from other websites). Open it, then paste its contents here to include it in the grade. The text stays in this page.
            </p>
            <textarea className="mono" rows={5} value={paste} maxLength={MAX_SECURITY_TXT} onChange={(e) => setPaste(e.target.value)} placeholder={'Contact: mailto:security@contoso.com\nExpires: 2027-12-31T23:59:59Z'} aria-label="security.txt contents" spellCheck={false} />
            <button type="button" className="btn sm" disabled={!paste.trim()} onClick={() => onPaste(paste)}>Check pasted file</button>
          </div>
        ) : null
        if (!fs.length && !extra) return null
        const tools = CATEGORIES[cat].tools
        return (
          <section key={cat} id={`dh-${cat}`} className="mf-area dh-cat">
            <h4>{CATEGORIES[cat].label}</h4>
            <p className="muted lk-note">{CATEGORIES[cat].what}</p>
            {fs.length > 0 && <FindingList fs={fs} />}
            {extra}
            {tools.length > 0 && fs.some((f) => f.level === 'fail' || f.level === 'warn') && (
              <p className="lk-note">Fix it with: {tools.map((t, i) => <span key={t.href}>{i ? ' · ' : ''}<Link href={t.href}>{t.label}</Link></span>)}</p>
            )}
          </section>
        )
      })}
    </div>
  )
}

function RpkiTable({ r }: { r: Report }) {
  if (!r.rpki) return null
  if (!r.rpkiReachable && r.rpki.length) {
    return (
      <p className="lk-note">
        Your browser couldn’t get an answer from RIPEstat (blocked, offline or rate limited), so RPKI isn’t in the grade. Check each address on RIPEstat instead:{' '}
        {r.rpki.map((x, i) => <span key={x.ip}>{i ? ', ' : ''}<a href={ripestatUi(x.ip)} target="_blank" rel="noopener noreferrer" className="mono">{x.ip}</a></span>)}
      </p>
    )
  }
  if (!r.rpki.length) return <p className="muted lk-note">No public web or mail server addresses to check.</p>
  return (
    <div className="table-wrap">
      <table className="result dh-table dh-stack">
        <thead><tr><th>Address</th><th>Used for</th><th>Route</th><th>Origin</th><th>RPKI</th></tr></thead>
        <tbody>
          {r.rpki.map((x) => (
            <tr key={x.ip}>
              <td data-label="Address" className="mono">{x.ip}</td>
              <td data-label="Used for">{x.role}</td>
              <td data-label="Route" className="mono">{x.prefix ?? '–'}</td>
              <td data-label="Origin" className="mono">{x.asn ? `AS${x.asn}` : '–'}</td>
              <td data-label="RPKI">{RPKI_LABEL[x.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function NcscView({ r }: { r: Report }) {
  return (
    <div className="dh-ncsc">
      <p className="lk-note">
        Each check mapped to the UK National Cyber Security Centre’s public guidance, in our words. This view is <strong>aligned with</strong> that guidance; it isn’t an NCSC service, and a good result isn’t an NCSC certification.
      </p>
      <div className="table-wrap">
        <table className="result dh-table dh-stack">
          <thead><tr><th>Check</th><th>Your result</th><th>What the guidance asks</th><th>NCSC guidance</th></tr></thead>
          <tbody>
            {NCSC_CATS.map((cat) => {
              const c = r.grade.cats.find((x) => x.cat === cat)!
              const st = catState(c)
              return (
                <tr key={cat}>
                  <td data-label="Check"><strong>{CATEGORIES[cat].label}</strong></td>
                  <td data-label="Your result" style={{ color: st.color }}>{st.icon} {st.label}</td>
                  <td data-label="What the guidance asks">{NCSC[cat].note}</td>
                  <td data-label="NCSC guidance">{NCSC[cat].refs.length ? NCSC[cat].refs.map((x, i) => <span key={x.url}>{i ? <br /> : null}<a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a></span>) : <span className="muted">None</span>}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Badge({ r, sample }: { r: Report; sample: boolean }) {
  const svg = useMemo(() => badgeSvg(r.grade.letter, r.checkedAt), [r.grade.letter, r.checkedAt])
  const snip = useMemo(() => badgeSnippets(r.domain, r.grade.letter, r.checkedAt), [r.domain, r.grade.letter, r.checkedAt])
  return (
    <details className="ca-section dh-badge">
      <summary><span>Share your grade: badge for your site or README</span></summary>
      <div className="ca-section-body">
        {/* eslint-disable-next-line @next/next/no-img-element -- a data: URL preview of the SVG we just built */}
        <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`} alt={`Domain health: ${r.grade.letter}, checked ${fmtDate(r.checkedAt)}`} height={20} />
        <p className="lk-note">
          The badge is self-reported: it shows the grade and the date you checked. Its link opens this tool for <span className="mono">{r.domain}</span>, so anyone clicking it can run the check again live.
          {sample && ' (This is sample data. Check your own domain to make a real badge.)'}
        </p>
        <div className="dh-grade-actions">
          <button type="button" className="btn sm" disabled={sample} onClick={() => { downloadText('domain-health.svg', svg, 'image/svg+xml'); track('app_use', { app: TOOL, action: 'badge_download' }) }}>Download SVG</button>
          <CopyButton text={snip.html} label="Copy HTML" />
          <CopyButton text={snip.markdown} label="Copy Markdown" />
        </div>
        <p className="muted lk-note">Upload <span className="mono">domain-health.svg</span> next to the page, then paste the snippet. The image is hosted by you; nothing loads from Techies Help.</p>
      </div>
    </details>
  )
}

function WhatYouSee({ r }: { r: Report }) {
  const [os, setOs] = useState<Os>('powershell')
  const [server, setServer] = useState('')
  const [paste, setPaste] = useState('')
  const [done, setDone] = useState(false)
  const script = useMemo(() => combinedScript(os, r.domain, r.zone, server.trim() || undefined), [os, r.domain, r.zone, server])
  const results = useMemo(() => {
    if (!done) return []
    return splitCombined(paste).map(({ section, body }) => {
      const local = parseLocal(body)
      const pub = r.pub[`${section.type} ${section.name}`] ?? null
      return { section, local, cmp: compare(section.name, section.type, local, pub) }
    })
  }, [done, paste, r.pub])
  return (
    <details className="ca-section dh-local">
      <summary><span>Seeing something different in the office? Compare with your own DNS</span></summary>
      <div className="ca-section-body">
        <p className="lk-note">Run this on a computer in the office, then paste the whole output. It checks MX, SPF and other TXT records, DMARC and the name servers. The output stays in this page: it’s never sent, stored or put in the link.</p>
        <Segmented label="Your computer" value={os} onChange={(v) => { setOs(v); setDone(false) }} options={(Object.keys(OS_LABELS) as Os[]).map((k) => ({ value: k, label: OS_LABELS[k] }))} />
        <Field label="Ask a specific DNS server (optional)" hint="Leave empty to use the computer’s normal DNS server.">
          {(id) => <input id={id} className="mono" value={server} onChange={(e) => setServer(e.target.value.replace(/[^0-9a-fA-F.:]/g, '').slice(0, 45))} placeholder="10.0.0.5" />}
        </Field>
        <div className="dh-script">
          <pre className="mono">{script}</pre>
          <CopyButton text={script} label="Copy commands" />
        </div>
        <textarea className="mono" rows={8} value={paste} maxLength={MAX_PASTE} onChange={(e) => { setPaste(e.target.value); setDone(false) }} placeholder="Paste the output here" aria-label="Pasted output" spellCheck={false} />
        <button type="button" className="btn sm" disabled={!paste.trim()} onClick={() => { setDone(true); track('app_use', { app: TOOL, action: 'local_compare' }) }}>Compare</button>
        {done && !results.length && <p className="err-card" role="alert">We couldn’t find the section markers (lines starting ### TH). Paste the whole output, including those lines.</p>}
        {results.map(({ section, local, cmp }) => (
          <section key={`${section.type} ${section.name}`} className="dh-cmp">
            <h4 className="mono">{section.type} {section.name}</h4>
            {local.server && <p className="muted lk-note">Answered by {local.serverName ? `${local.serverName} (${local.server})` : local.server}{isInternalIp(local.server) ? ', your internal DNS' : ''}.</p>}
            <p><strong>{cmp.title}</strong> {cmp.detail}</p>
            {cmp.rows.length > 0 && (
              <div className="table-wrap">
                <table className="result dh-table">
                  <thead><tr><th>What you see</th><th>What the internet sees</th><th>TTL (you / internet)</th></tr></thead>
                  <tbody>
                    {cmp.rows.map((row, i) => (
                      <tr key={i}>
                        <td className="mono">{row.local.join('\n') || '–'}</td>
                        <td className="mono">{row.public.join('\n') || '–'}</td>
                        <td className="mono">{row.localTtl !== undefined ? fmtTtl(row.localTtl) : '–'} / {row.publicTtl !== undefined ? fmtTtl(row.publicTtl) : '–'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>
    </details>
  )
}

function HowGraded() {
  const cats = (Object.keys(CATEGORIES) as Cat[]).filter((c) => CATEGORIES[c].weight > 0).sort((a, b) => CATEGORIES[b].weight - CATEGORIES[a].weight)
  return (
    <details className="ca-section dh-how">
      <summary><span>How the grade works</span></summary>
      <div className="ca-section-body">
        <p className="lk-note">Each check scores its full weight with no problems, half with a warning, and nothing with a failure. Checks that couldn’t run (for example when RIPEstat or the security.txt file can’t be reached from your browser) or don’t apply (DKIM and MTA-STS for a domain that never receives mail) are left out, and the score is scaled to 100.</p>
        <div className="table-wrap">
          <table className="result dh-table">
            <thead><tr><th>Check</th><th>Weight</th><th>What it looks at</th></tr></thead>
            <tbody>{cats.map((c) => <tr key={c}><td>{CATEGORIES[c].label}</td><td className="mono">{CATEGORIES[c].weight}</td><td>{CATEGORIES[c].what}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="lk-note"><strong>Grades:</strong> A is 90 or more, B 80, C 70, D 60, and F below 60. Two caps apply: an A needs DMARC at quarantine or reject, and a domain with no SPF or no DMARC record can’t score better than D, because anyone can send mail as it.</p>
        <p className="muted lk-note">BIMI is shown but not graded. Only twelve common host names are checked for dangling aliases, because a zone’s other names can’t be listed from outside.</p>
      </div>
    </details>
  )
}

type Claim = { status: 'pending'; domain: string; record: string } | { status: 'listed'; domain: string }

/** Opt-in Hall of Fame (competitive improvements §3): get a TXT record to prove ownership. Verification runs later in GitHub Actions. */
function JoinHallOfFame({ domain, provider }: { domain: string; provider: Provider }) {
  const [claim, setClaim] = useState<Claim | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [found, setFound] = useState<boolean | null>(null)
  const join = async () => {
    setBusy(true)
    setErr(null)
    try {
      const res = await fetch('/api/domain-health/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ domain }) })
      const j = (await res.json()) as Claim & { error?: string }
      if (!res.ok || j.error) setErr(j.error ?? 'Something went wrong. Please try again.')
      else {
        setClaim(j)
        track('app_use', { app: TOOL, action: 'hall_of_fame_claim' })
      }
    } catch {
      setErr('Couldn’t reach Techies Help. Please try again.')
    }
    setBusy(false)
  }
  const verify = async () => {
    if (!claim || claim.status !== 'pending') return
    const r = await query(provider, domain, 'TXT')
    setFound(r.ok ? r.answers.some((a) => a.type === 'TXT' && txtValueOf(a.data) === claim.record) : false)
  }
  return (
    <section className="callout dh-hof" aria-labelledby="dh-hof-title">
      <h4 id="dh-hof-title">An A: join the Hall of Fame</h4>
      {!claim && (
        <>
          <p className="lk-note">List <span className="mono">{domain}</span> on the <Link href="/domain-health/hall-of-fame">Domain Health Hall of Fame</Link>. You prove you own it by adding one TXT record; a daily check confirms it and grades the domain again. We store only the domain, its grade, dates and the code.</p>
          <button type="button" className="btn sm" onClick={() => void join()} disabled={busy}>{busy ? 'Getting your code…' : 'Join the Hall of Fame'}</button>
          {err && <p className="err-card" role="alert">{err}</p>}
        </>
      )}
      {claim?.status === 'listed' && <p className="lk-note"><span className="mono">{domain}</span> is already listed. It’s re-checked every week.</p>}
      {claim?.status === 'pending' && (
        <>
          <p className="lk-note">Add this TXT record at your DNS host, on the domain itself (host <span className="mono">@</span>, not a subdomain):</p>
          <p className="mono mf-rec">{domain} TXT {claim.record}</p>
          <div className="dh-grade-actions">
            <CopyButton text={claim.record} label="Copy value" />
            <button type="button" className="btn ghost sm" onClick={() => void verify()}>Check my record</button>
            {found === true && <span className="lk-note" style={{ color: 'var(--lime)' }} role="status">✓ Found. The next daily check will list you if the grade is still A.</span>}
            {found === false && <span className="lk-note" style={{ color: 'var(--amber)' }} role="status">Not visible yet. DNS changes can take a while; check again later.</span>}
          </div>
          <p className="muted lk-note">The code expires if it isn’t found within 14 days. To leave the Hall of Fame later, delete the record.</p>
        </>
      )}
    </section>
  )
}
