'use client'
import Link from '../components/Link'
import { useMemo, useRef, useState } from 'react'
import { track } from '@/lib/track'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, useDebounced, type ToolProps } from './kit'
import {
  bulkSender, checkDomain, cleanDomain, counts, dohResolver, fixRecords, LAST_CHECKED, SOURCES, ndrMarkdown, parseNdr, reportMarkdown,
  RESOLVERS, SAMPLE_DOMAIN, SAMPLE_NDR, sampleResolver, spfLines, SYMPTOMS, TRIAGE, WHO_LABEL,
  type Level, type Report, type ResolverKey, type Symptom,
} from './MailFlow.logic'

const TOOL = 'mail-flow-troubleshooter'
type Tab = 'triage' | 'ndr' | 'domain'
const LV: Record<Level, { icon: string; label: string; color: string }> = {
  fail: { icon: '✗', label: 'Problem', color: 'var(--rose)' },
  warn: { icon: '!', label: 'Warning', color: 'var(--amber)' },
  ok: { icon: '✓', label: 'OK', color: 'var(--lime)' },
  info: { icon: 'i', label: 'Note', color: 'var(--blue)' },
}
const ORDER: Level[] = ['fail', 'warn', 'info', 'ok']

export default function MailFlow(_: ToolProps) {
  // Nothing here is put in the URL or stored: bounces and domains stay in this page.
  const [tab, setTab] = useState<Tab>('triage')
  const [symptom, setSymptom] = useState<Symptom>('bounce')
  const [ndrText, setNdrText] = useState('')
  const [domainIn, setDomainIn] = useState('')
  const [resolverKey, setResolverKey] = useState<ResolverKey>('cloudflare')
  const [selectors, setSelectors] = useState('')
  const [report, setReport] = useState<Report | null>(null)
  const [fromSample, setFromSample] = useState(false)
  const [running, setRunning] = useState<string | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [hideOk, setHideOk] = useState(false)
  const [out, setOut] = useState<'report' | 'records' | 'ndr'>('report')
  const runId = useRef(0)

  const dNdr = useDebounced(ndrText, 200)
  const ndr = useMemo(() => parseNdr(dNdr), [dNdr])
  const parsed = cleanDomain(domainIn)

  async function run(sample = false) {
    const target = sample ? SAMPLE_DOMAIN : parsed.domain
    if (!sample && parsed.error) { setErr(parsed.error); return }
    const id = ++runId.current
    setErr(null)
    setRunning('Starting')
    try {
      const r = await checkDomain(sample ? sampleResolver : dohResolver(resolverKey), target, selectors.split(/[\s,]+/), (s) => { if (id === runId.current) setRunning(s) })
      if (id !== runId.current) return
      setReport(r)
      setFromSample(sample)
      if (!sample) track('app_use', { app: TOOL, action: 'dns_check' })
    } catch {
      if (id === runId.current) setErr('The check stopped unexpectedly. Try again, or switch resolver.')
    } finally {
      if (id === runId.current) setRunning(null)
    }
  }

  function loadSample() {
    setNdrText(SAMPLE_NDR)
    setDomainIn(SAMPLE_DOMAIN)
    setSymptom('bounce')
    setTab('ndr')
    void run(true)
  }
  function clear() {
    runId.current++
    setNdrText(''); setDomainIn(''); setSelectors(''); setReport(null); setErr(null); setRunning(null); setFromSample(false)
  }
  const goDomain = (domain?: string) => { if (domain) setDomainIn(domain); setTab('domain') }

  const senderDomain = ndrText.match(/sending domain\s+([a-z0-9.-]+\.[a-z]{2,})/i)?.[1] ?? ndrText.match(/^From:.*@([a-z0-9.-]+\.[a-z]{2,})/im)?.[1]

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={loadSample} onClear={clear} />
      <Segmented label="Start with" value={tab} onChange={setTab} options={[{ value: 'triage', label: 'What’s happening?' }, { value: 'ndr', label: 'Decode a bounce' }, { value: 'domain', label: 'Check a domain' }]} />

      {tab === 'triage' && <>
        <div className="mf-symptoms" role="radiogroup" aria-label="Symptom">
          {SYMPTOMS.map((s) => (
            <button key={s.key} type="button" role="radio" aria-checked={symptom === s.key} className={`mf-symptom${symptom === s.key ? ' on' : ''}`} onClick={() => setSymptom(s.key)}>
              <strong>{s.label}</strong><small>{s.hint}</small>
            </button>
          ))}
        </div>
        <ol className="mf-steps">
          {TRIAGE[symptom].map((s, i) => (
            <li key={i}>
              {s.text}
              {s.tab && <> <button type="button" className="btn ghost sm" onClick={() => setTab(s.tab!)}>{s.tab === 'ndr' ? 'Decode a bounce →' : 'Check a domain →'}</button></>}
              {s.tool && <> <Link className="btn ghost sm" href={`/apps/${s.tool.slug}`}>{s.tool.label} →</Link></>}
            </li>
          ))}
        </ol>
      </>}

      {tab === 'ndr' && <>
        <Field label="Bounce message" hint="Paste the whole non-delivery report, or just the line with the error code. Stays in this page.">
          {(id) => <textarea id={id} className="mono" rows={8} value={ndrText} onChange={(e) => setNdrText(e.target.value)} spellCheck={false} placeholder={"Remote server returned '550 5.7.509 Access denied…'"} />}
        </Field>
        {dNdr.trim() && !ndr.codes.length && <div className="err-card" role="alert">No status code found. Look for a line like <code>550 5.1.10</code> or <code>Status: 5.2.2</code> under “Diagnostic information for administrators”.</div>}
        {ndr.codes.length > 0 && <>
          {(ndr.recipient || ndr.reportingMta || ndr.remoteMta) && (
            <div className="stat-row">
              {ndr.recipient && <div className="stat"><span className="stat-label">Recipient</span><span className="stat-value mono mf-small">{ndr.recipient}</span></div>}
              {ndr.reportingMta && <div className="stat"><span className="stat-label">Reported by</span><span className="stat-value mono mf-small">{ndr.reportingMta}</span></div>}
              {ndr.remoteMta && <div className="stat"><span className="stat-label">Receiving server</span><span className="stat-value mono mf-small">{ndr.remoteMta}</span></div>}
            </div>
          )}
          {ndr.codes.map((d) => (
            <div key={d.status} className="mf-code" style={{ '--c': d.permanent ? 'var(--rose)' : 'var(--amber)' } as React.CSSProperties}>
              <div className="mf-code-head">
                <span className="mf-code-num mono">{d.smtp && d.smtp !== d.status ? `${d.smtp} ` : ''}{d.status}</span>
                <h3>{d.specific?.title ?? d.generic}</h3>
                <span className="mf-pill">{d.permanent ? 'Permanent' : 'Temporary'}</span>
                {d.specific?.provider && <span className="mf-pill">{d.specific.provider === 'microsoft' ? 'Exchange Online' : 'Gmail'}</span>}
              </div>
              {!d.specific && <p className="muted mf-rfc">{d.subject}: {d.generic}</p>}
              {d.specific && <>
                <p>{d.specific.meaning}</p>
                <p><strong>Fix:</strong> {d.specific.fix}</p>
                <p className="mf-who">{WHO_LABEL[d.specific.who]}</p>
              </>}
              {!d.specific && <p>{d.permanent ? 'The server gave up: resending won’t help until the cause is fixed.' : 'The sending server will keep retrying, usually for up to two days.'} Read the server text below for the specific reason.</p>}
              {d.text && <p className="mf-text mono">{d.text}</p>}
              {/^5\.7\.(2[0-6]|509|510)$/.test(d.status) && <p><button type="button" className="btn sm" onClick={() => goDomain(senderDomain)}>Check {senderDomain ?? 'the sender’s domain'} →</button></p>}
            </div>
          ))}
        </>}
      </>}

      {tab === 'domain' && <>
        <div className="tool-grid">
          <Field label="Domain" hint="A domain or an email address" error={domainIn && parsed.error ? parsed.error : null}>
            {(id) => <input id={id} value={domainIn} onChange={(e) => setDomainIn(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') void run() }} placeholder="contoso.com" autoComplete="off" spellCheck={false} />}
          </Field>
          <Field label="Extra DKIM selectors" hint="Optional: the s= value from a DKIM-Signature header">
            {(id) => <input id={id} value={selectors} onChange={(e) => setSelectors(e.target.value)} placeholder="s1, mailchimp" spellCheck={false} />}
          </Field>
        </div>
        <Segmented label="DNS resolver" value={resolverKey} onChange={setResolverKey} options={(Object.keys(RESOLVERS) as ResolverKey[]).map((k) => ({ value: k, label: RESOLVERS[k].label }))} />
        <div className="callout info mf-consent">
          <strong>Before you check</strong>
          This look-up runs in your browser. It sends the domain name and DNS names under it (such as _dmarc.{parsed.domain || 'yourdomain'}) to {RESOLVERS[resolverKey].label} using DNS-over-HTTPS. Nothing is sent to Techies Help. See the <a href={RESOLVERS[resolverKey].policy} target="_blank" rel="noopener noreferrer">resolver’s privacy policy</a>.
        </div>
        <button type="button" className="btn" disabled={Boolean(running) || !domainIn.trim()} onClick={() => void run()}>{running ? `Checking: ${running}…` : 'Check domain'}</button>
        {err && <div className="err-card" role="alert">{err}</div>}
      </>}

      {report && (tab === 'domain' || tab === 'ndr') && <DomainReport report={report} sample={fromSample} hideOk={hideOk} setHideOk={setHideOk} />}

      {(report || ndr.codes.length > 0) && <>
        <h3>Export</h3>
        <Segmented label="Export" value={out} onChange={setOut} options={[...(report ? [{ value: 'report' as const, label: 'Domain report' }, { value: 'records' as const, label: 'Suggested DNS records' }] : []), ...(ndr.codes.length ? [{ value: 'ndr' as const, label: 'Bounce summary' }] : [])]} />
        {(() => {
          const o = out === 'ndr' || !report ? 'ndr' : out
          if (o === 'ndr') return ndr.codes.length ? <OutputBox tool={TOOL} label="Markdown" value={ndrMarkdown(ndr)} filename="bounce-decoded.md" mime="text/markdown" minRows={8} /> : null
          if (o === 'records') {
            const recs = fixRecords(report!)
            return <OutputBox tool={TOOL} label="Zone file lines" value={recs.length ? recs.map((r) => `; ${r.why}\n${r.host}. 3600 IN ${r.type} ${r.type === 'TXT' ? `"${r.value}"` : r.value}`).join('\n\n') : '; Nothing to add: no missing records found.'} filename={`${report!.domain}-records.txt`} minRows={6} />
          }
          return <OutputBox tool={TOOL} label="Markdown" value={reportMarkdown(report!)} filename={`${report!.domain}-email-check.md`} mime="text/markdown" minRows={10} />
        })()}
      </>}

      <p className="note">
        Decodes RFC 3463 enhanced status codes plus specific Exchange Online and Gmail codes, and checks MX, SPF (counting every nested lookup), DKIM, DMARC, MTA-STS, TLS-RPT and BIMI.
        DNS answers can be cached for up to an hour after a change. Codes and requirements last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} />
      </p>
    </div>
  )
}

function DomainReport({ report: r, sample, hideOk, setHideOk }: { report: Report; sample: boolean; hideOk: boolean; setHideOk: (v: boolean) => void }) {
  const c = counts(r.findings)
  const areas = [...new Set(r.findings.map((f) => f.area))]
  const lines = r.spf ? spfLines(r.spf.root) : []
  const reqs = bulkSender(r)
  return (
    <section className="mf-report" aria-label={`Results for ${r.domain}`}>
      <h3>Results for <span className="mono">{r.domain}</span>{sample && <span className="mf-pill">Sample data, no network</span>}</h3>
      <div className="stat-row">
        <div className="stat"><span className="stat-label">Problems</span><span className="stat-value mono" style={{ color: c.fail ? 'var(--rose)' : undefined }}>{c.fail}</span></div>
        <div className="stat"><span className="stat-label">Warnings</span><span className="stat-value mono" style={{ color: c.warn ? 'var(--amber)' : undefined }}>{c.warn}</span></div>
        <div className="stat"><span className="stat-label">Mail provider</span><span className="stat-value mf-small">{r.nullMx ? 'Doesn’t receive mail' : r.provider?.label ?? (r.mx.length ? 'Other' : 'None')}</span></div>
        <div className="stat"><span className="stat-label">SPF lookups</span><span className="stat-value mono">{r.spf?.records.length ? `${r.spf.lookups}/10` : '–'}</span></div>
        <div className="stat"><span className="stat-label">DMARC</span><span className="stat-value mono">{r.dmarc ? `p=${(r.dmarc.inherited && r.dmarc.tags.sp) || r.dmarc.tags.p || '?'}` : 'None'}</span></div>
      </div>
      <Check label="Hide passing checks" checked={hideOk} onChange={setHideOk} />
      {areas.map((a) => {
        const fs = r.findings.filter((f) => f.area === a && !(hideOk && f.level === 'ok')).sort((x, y) => ORDER.indexOf(x.level) - ORDER.indexOf(y.level))
        if (!fs.length) return null
        return (
          <div key={a} className="mf-area">
            <h4>{a}</h4>
            <ul className="mf-findings">
              {fs.map((f, i) => (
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
          </div>
        )
      })}

      {r.mx.length > 0 && <details className="ca-section"><summary><span>MX records ({r.mx.length})</span></summary><div className="ca-section-body">
        <div className="table-wrap"><table className="result mf-table"><thead><tr><th>Preference</th><th>Host</th><th>Resolves</th></tr></thead>
          <tbody>{r.mx.map((m) => <tr key={m.host}><td className="mono">{m.pref}</td><td className="mono">{m.host}</td><td>{m.resolves === null ? '?' : m.resolves ? '✓' : '✗ No'}</td></tr>)}</tbody></table></div>
      </div></details>}

      {r.spf?.records[0] && <details className="ca-section" open={Boolean(r.spf.lookups >= 9 || r.spf.errors.length)}><summary><span>SPF, expanded ({r.spf.lookups} lookups)</span></summary><div className="ca-section-body">
        <p className="mono mf-rec">{r.spf.records[0]}</p>
        <ul className="mf-tree">{lines.map((l, i) => <li key={i} style={{ paddingLeft: l.depth * 20 }} className={l.bad ? 'bad' : undefined}><code>{l.text}</code>{l.note && <small className="muted"> {l.note}</small>}</li>)}</ul>
      </div></details>}

      {r.dkim.length > 0 && <details className="ca-section"><summary><span>DKIM selectors</span></summary><div className="ca-section-body">
        <div className="table-wrap"><table className="result mf-table"><thead><tr><th>Selector</th><th>Status</th><th>Key</th></tr></thead>
          <tbody>{r.dkim.map((d) => <tr key={d.selector}><td className="mono">{d.selector}</td><td>{{ found: '✓ Published', missing: '✗ Not found', revoked: 'Revoked', 'cname-only': 'CNAME with no key behind it', error: 'Lookup failed' }[d.status]}{d.target && <><br /><small className="muted mono">→ {d.target}</small></>}</td><td className="mono">{d.status === 'found' ? `${d.keyType}${d.bits ? ` ~${d.bits}-bit` : ''}${d.testing ? ', testing' : ''}` : '–'}</td></tr>)}</tbody></table></div>
      </div></details>}

      <details className="ca-section"><summary><span>Bulk sender requirements (Gmail, Yahoo, Outlook.com)</span></summary><div className="ca-section-body">
        <p className="muted" style={{ marginTop: 0 }}>For domains sending over 5,000 messages a day to personal mailboxes. Some can only be checked from a sent message.</p>
        <ul className="mf-findings">{reqs.map((q) => {
          const lv: Level = q.state === 'pass' ? 'ok' : q.state === 'fail' ? 'fail' : 'info'
          return <li key={q.id} style={{ '--c': LV[lv].color } as React.CSSProperties}><span className="mf-icon">{q.state === 'check' ? '?' : LV[lv].icon}</span><div><strong>{q.text}</strong>{q.note && <p>{q.note}</p>}</div></li>
        })}</ul>
      </div></details>
      <p className="muted mf-small">{sample ? 'Sample results for a fictional domain, served from the page.' : `${r.queries} DNS queries${r.dnssec ? ', DNSSEC validated' : ''}.`}</p>
    </section>
  )
}
