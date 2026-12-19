'use client'
import { useMemo, useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, ToolBar, useDebounced, type ToolProps } from './kit'
import { MAX_CHARS, redact, sample, scan, summary } from './SecretsScanner.logic'

const TOOL = 'secrets-scanner'

export default function SecretsScanner(_: ToolProps) {
  // Pasted text may contain live secrets: plain component state only, never the URL or storage.
  const [text, setText] = useState('')
  const [showPlaceholders, setShowPlaceholders] = useState(false)
  const [fileErr, setFileErr] = useState<string | null>(null)
  const t = useDebounced(text, 250)
  const { findings, truncated } = useMemo(() => scan(t), [t])
  const sum = summary(findings)
  const shown = findings.filter((f) => showPlaceholders || !f.placeholder)
  const redacted = useMemo(() => (t ? redact(t, findings) : ''), [t, findings])

  const onFile = async (f: File | undefined) => {
    setFileErr(null)
    if (!f) return
    if (f.size > MAX_CHARS) { setFileErr('That file is over 2 MB. Scan the relevant part instead.'); return }
    setText(await f.text())
  }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setText(sample())} onClear={() => setText('')} />
      <Field label="Code, config or logs to scan" hint="Checked in your browser. Nothing is uploaded, saved or put in the URL." error={fileErr}>
        {(id) => <textarea id={id} className="mono" rows={12} value={text} onChange={(e) => setText(e.target.value)} spellCheck={false} placeholder="Paste a file, a diff or a log here" />}
      </Field>
      <div className="tool-actions">
        <label className="btn ghost sm">
          Open a file…
          <input type="file" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        </label>
      </div>

      <div className="stat-row" aria-live="polite">
        <div className="stat"><span className="stat-label">High</span><span className="stat-value mono">{sum.high}</span></div>
        <div className="stat"><span className="stat-label">Medium</span><span className="stat-value mono">{sum.medium}</span></div>
        <div className="stat"><span className="stat-label">Placeholders ignored</span><span className="stat-value mono">{sum.placeholders}</span></div>
      </div>
      {truncated && <p className="alert">Only the first 2 MB was scanned.</p>}
      {t && sum.high + sum.medium === 0 && <p className="status good">No secrets found. This checks known formats and obvious assignments, so it can’t prove a file is clean.</p>}
      {sum.high > 0 && <p className="status bad">Treat every high finding as compromised if this text has been committed, shared or logged: rotate first, then clean up.</p>}

      {shown.length > 0 && (
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>Severity</th><th>What</th><th>Where</th><th>Value</th><th>What to do</th></tr></thead>
            <tbody>
              {shown.map((f, k) => (
                <tr key={k} className={f.placeholder ? 'dim' : f.rule.severity === 'high' ? 'bad' : ''}>
                  <td>{f.placeholder ? 'placeholder' : f.rule.severity}</td>
                  <td>{f.rule.name}</td>
                  <td className="mono">line {f.line}:{f.col}</td>
                  <td className="mono">{f.placeholder ? f.secret.slice(0, 40) : f.masked}</td>
                  <td>{f.placeholder ? 'Looks like a placeholder; no action needed.' : f.rule.fix}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Check label="Show placeholders and example values" checked={showPlaceholders} onChange={setShowPlaceholders} />
      <OutputBox tool={TOOL} label="Redacted copy (safe to share)" value={sum.high + sum.medium ? redacted : ''} placeholder="A redacted copy appears here when secrets are found" filename="redacted.txt" minRows={6} />
      <p className="note">Removing a secret from the latest version of a file doesn’t remove it from Git history. Rotate it, then use git filter-repo or BFG if it must be purged. To stop it happening again, add a pre-commit hook such as gitleaks and turn on push protection in GitHub or GitLab. To redact or clean whole PDF, Word or Excel files in your browser, use <Link href="/document-studio">Document Studio</Link>.</p>
    </div>
  )
}
