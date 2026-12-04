'use client'
import { useMemo, useState } from 'react'
import { Check, Field, OutputBox, Segmented, ToolBar, useDebounced, type ToolProps } from './kit'
import { MAX_INPUT, SAMPLE, TYPE_LABEL, TYPE_ORDER, asCsv, asJson, asText, defang, extract } from './IocExtractor.logic'

const TOOL = 'ioc-extractor'

export default function IocExtractor(_: ToolProps) {
  // Reports and logs can be sensitive: nothing here goes in the URL or browser storage.
  const [text, setText] = useState('')
  const [excludePrivate, setExcludePrivate] = useState(false)
  const [fromUrls, setFromUrls] = useState(true)
  const [allow, setAllow] = useState('')
  const [defanged, setDefanged] = useState(true)
  const [format, setFormat] = useState<'text' | 'csv' | 'json'>('text')
  const input = useDebounced(text, 150)
  const { iocs, truncated } = useMemo(() => extract(input, { excludePrivate, excludeAllow: allow, includeSubdomainsOfUrls: fromUrls }), [input, excludePrivate, allow, fromUrls])
  const out = format === 'csv' ? asCsv(iocs, defanged) : format === 'json' ? asJson(iocs) : asText(iocs, defanged)

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setText(SAMPLE)} onClear={() => setText('')} />
      <Field label="Paste a log, email, alert or report" hint="Defanged indicators (hxxp, [.], [at]) are recognised too">
        {(id) => <textarea id={id} className="mono" rows={9} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste text containing URLs, IPs, domains, hashes…" spellCheck={false} />}
      </Field>
      {truncated && <p className="err">Only the first {(MAX_INPUT / 1e6).toFixed(0)} MB were scanned.</p>}
      <div className="tool-grid">
        <div className="field">
          <Check label="Leave out private and reserved IPs" checked={excludePrivate} onChange={setExcludePrivate} hint="10.x, 192.168.x, loopback, link-local, documentation ranges" />
          <Check label="List the domains inside URLs too" checked={fromUrls} onChange={setFromUrls} />
        </div>
        <Field label="Ignore these domains (and their subdomains)" hint="Your own and known-good domains, e.g. contoso.com, microsoft.com">
          {(id) => <input id={id} className="mono" value={allow} onChange={(e) => setAllow(e.target.value)} placeholder="contoso.com, microsoft.com" spellCheck={false} />}
        </Field>
      </div>

      {iocs.length > 0 && (
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>Type</th><th>Found</th><th>Example</th></tr></thead>
            <tbody>
              {TYPE_ORDER.filter((t) => iocs.some((i) => i.type === t)).map((t) => {
                const list = iocs.filter((i) => i.type === t)
                return <tr key={t}><td>{TYPE_LABEL[t]}</td><td className="mono">{list.length}</td><td className="mono" style={{ overflowWrap: 'anywhere', whiteSpace: 'normal' }}>{defang(t, list[0].value)}</td></tr>
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="pill-row">
        <Segmented label="Format" value={format} onChange={setFormat} options={[{ value: 'text', label: 'Grouped list' }, { value: 'csv', label: 'CSV' }, { value: 'json', label: 'JSON' }]} />
        {format !== 'json' && <Check label="Defang (safe to paste in tickets and chat)" checked={defanged} onChange={setDefanged} />}
      </div>
      <OutputBox tool={TOOL} label={`${iocs.length} indicator${iocs.length === 1 ? '' : 's'}`} value={out} filename={`iocs.${format === 'text' ? 'txt' : format}`} mime={format === 'json' ? 'application/json' : format === 'csv' ? 'text/csv' : 'text/plain'} minRows={8} wrap />

      <p className="note">
        Pattern matching, not threat intelligence: it finds anything shaped like an indicator, so review the list before blocking. File names such as invoice.xlsm aren’t treated as domains. JSON output is never defanged, for import into other tools. Everything runs in your browser and nothing you paste is stored.
      </p>
    </div>
  )
}
