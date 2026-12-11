'use client'
import { useEffect, useMemo, useState } from 'react'
import { useDebounced, downloadBlob } from '@/apps/kit'
import { useLocalDraft } from '@/apps/kit/local'
import CopyButton from '@/components/CopyButton'
import { track } from '@/lib/track'
import type { Scene } from '@/walkthroughs/types'
import { checkValue, effectiveValues, fill } from '../template'
import { checklistMarkdown } from '../markdown'
import { sceneSteps, sceneWithValues } from '../diagram'
import { stepAnchor, type PublicGuide, type PublicStep } from '../public'
import { SHELL_LANG, type Shell } from '../types'
import GuidePlayer from './GuidePlayer'
import ReportStep from './ReportStep'
import Inline from './Inline'

type Method = 'portal' | 'cli' | 'powershell' | 'bicep' | 'terraform'
const METHOD_LABEL: Record<Method, string> = { portal: 'Portal', cli: 'CLI', powershell: 'PowerShell', bicep: 'Bicep', terraform: 'Terraform' }
const methodsOf = (s: PublicStep): Method[] =>
  ([['portal', !!(s.portal?.breadcrumb?.length || s.portal?.settings?.length)], ['cli', !!s.cli?.code], ['powershell', !!s.powershell], ['bicep', !!s.bicep], ['terraform', !!s.terraform]] as [Method, boolean][]).filter(([, on]) => on).map(([m]) => m)

function Code({ code, lang, label }: { code: string; lang: string; label?: string }) {
  return (
    <div className="codeblock gd-code">
      <div className="codeblock-bar"><span>{label ?? lang}</span><CopyButton text={code} /></div>
      <pre tabIndex={0} aria-label={`${label ?? lang} code`}><code className={`language-${lang}`}>{code}</code></pre>
    </div>
  )
}

/**
 * The interactive part of a guide: "Your values", the steps (method tabs, checks, undo, Done ticks), the
 * diagram that follows the open step, and the exports. Everything is server-rendered with the default values,
 * and every tab stays in the DOM, so it reads fine without JavaScript and for crawlers. The reader's values
 * and progress live only in this browser (useLocalDraft); they are never sent anywhere.
 */
export default function GuideClient({ guide, scene, url }: { guide: PublicGuide; scene?: Scene; url: string }) {
  const vars = useMemo(() => guide.variables ?? [], [guide.variables])
  const [values, setValues, forgetValues] = useLocalDraft<Record<string, string>>(`guide:${guide.slug}:values`, {})
  const [progress, setProgress, resetProgress] = useLocalDraft<{ done: string[] }>(`guide:${guide.slug}:progress`, { done: [] })
  const [pref, setPref] = useLocalDraft<{ method: Method }>('guide:method', { method: 'cli' })
  const [js, setJs] = useState(false)
  const [open, setOpen] = useState<string>(guide.steps[0]?.key ?? '')
  const [busy, setBusy] = useState('')
  /** The diagram shows the finished build until the reader picks a step to follow. */
  const [follow, setFollow] = useState(false)
  useEffect(() => setJs(true), [])

  const eff = useMemo(() => effectiveValues(vars, values), [vars, values])
  const debounced = useDebounced(eff, 300)
  const f = (t: string | null | undefined, sh: Shell = 'text') => fill(t, vars, eff, sh)
  const done = new Set(progress.done)
  const total = guide.steps.length
  const count = guide.steps.filter((s) => done.has(s.key)).length

  const filledScene = useMemo(() => (scene ? sceneWithValues(scene, vars, debounced) : undefined), [scene, vars, debounced])
  const map = useMemo(() => (scene ? sceneSteps(scene, guide.steps) : []), [scene, guide.steps])
  const openIndex = Math.max(0, guide.steps.findIndex((s) => s.key === open))
  const lastScene = scene ? scene.steps.length - 1 : 0
  const focus = follow ? guide.steps[openIndex]?.diagramFocus ?? [] : []
  const sceneStep = follow ? map[openIndex] ?? 0 : lastScene
  const showOnDiagram = (key: string) => {
    setOpen(key)
    setFollow(true)
    document.getElementById('what-youll-build')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }

  // Open the step in the URL hash (#step-4) on arrival.
  useEffect(() => {
    const m = /^#step-(\d+)$/.exec(window.location.hash)
    const s = m ? guide.steps[Number(m[1]) - 1] : undefined
    if (s) { setOpen(s.key); setFollow(true) }
  }, [guide.steps])

  const toggleDone = (key: string, on: boolean) => {
    setProgress((p) => {
      const next = new Set(p.done)
      if (on) next.add(key); else next.delete(key)
      const list = guide.steps.map((s) => s.key).filter((k) => next.has(k))
      if (on && list.length === total) track('guide_complete', { item_type: 'guide' })
      return { done: list }
    })
    if (on) {
      const i = guide.steps.findIndex((s) => s.key === key)
      const nextStep = guide.steps.slice(i + 1).find((s) => !done.has(s.key))
      if (nextStep) setOpen(nextStep.key)
    }
  }

  const exportRunbook = async () => {
    setBusy('runbook')
    try {
      const { runbookBlob } = await import('../export/runbook')
      downloadBlob(`${guide.slug}-runbook.docx`, await runbookBlob(guide, eff, url))
      track('app_use', { app: `guide:${guide.slug}`, action: 'export_docx' })
    } finally { setBusy('') }
  }
  const exportScripts = async () => {
    setBusy('scripts')
    try {
      const { scriptsZip } = await import('../export/scripts')
      downloadBlob(`${guide.slug}-scripts.zip`, await scriptsZip(guide, eff, url))
      track('app_use', { app: `guide:${guide.slug}`, action: 'export_zip' })
    } finally { setBusy('') }
  }
  const hasScripts = guide.steps.some((s) => s.cli?.code || s.powershell || s.bicep || s.terraform)

  return (
    <div className={`gd-body${js ? ' gd-js' : ''}`}>
      <div className="gd-main">
        {filledScene && scene && (
          <section className="gd-diagram" aria-labelledby="what-youll-build">
            <h2 className="sub" id="what-youll-build">What you’ll build</h2>
            <GuidePlayer scene={filledScene} sceneStep={sceneStep} focus={focus} title={guide.title}
              status={follow ? `Showing step ${openIndex + 1}: ${f(guide.steps[openIndex]?.title)}` : 'Showing the finished build. Open a step to see where it fits.'}
              onReset={follow ? () => setFollow(false) : undefined} />
          </section>
        )}

        {vars.length > 0 && (
          <section className="gd-values card" aria-labelledby="your-values">
            <h2 id="your-values" className="sub">Your values</h2>
            <p className="muted">Every command below fills these in. They’re saved only in this browser, never sent to us or put in the link. Never enter passwords or keys here.</p>
            <div className="gd-values-grid">
              {vars.map((v) => {
                const err = checkValue(v, values[v.key] ?? '')
                const id = `var-${v.key}`
                return (
                  <div className="field" key={v.key}>
                    <label htmlFor={id}>{v.label}</label>
                    <input id={id} className="mono" value={values[v.key] ?? ''} placeholder={v.default} spellCheck={false} autoComplete="off" maxLength={256} aria-invalid={!!err} aria-describedby={`${id}-help`} onChange={(e) => setValues((p) => ({ ...p, [v.key]: e.target.value }))} />
                    <small id={`${id}-help`} className={err ? 'err' : ''}>{err ?? v.help ?? `Default: ${v.default}`}</small>
                  </div>
                )
              })}
            </div>
            <button type="button" className="btn ghost sm" onClick={forgetValues}>Forget my values</button>
          </section>
        )}

        <div className="gd-progress" role="group" aria-label="Your progress">
          <div className="gd-progress-bar" aria-hidden="true"><span style={{ width: `${total ? (count / total) * 100 : 0}%` }} /></div>
          <span className="mono" aria-live="polite">{count} of {total} steps done</span>
          {count > 0 && <button type="button" className="chip-btn" onClick={resetProgress}>Reset</button>}
        </div>

        <h2 className="sub" id="steps">Steps</h2>
        <ol className="gd-steps">
          {guide.steps.map((s, i) => {
            const methods = methodsOf(s)
            const active = methods.includes(pref.method) ? pref.method : methods[0]
            const isDone = done.has(s.key)
            return (
              <li key={s.key} id={stepAnchor(i)} className={`gd-step${isDone ? ' done' : ''}`} data-key={s.key}>
                <details open={!js || open === s.key} onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) setOpen(s.key) }}
                  onClick={(e) => { if ((e.target as HTMLElement).closest('summary')?.parentElement === e.currentTarget) setFollow(true) }}>
                  <summary>
                    <span className="gd-step-n mono" aria-hidden="true">{isDone ? '✓' : i + 1}</span>
                    <h3>{f(s.title)}{isDone && <span className="sr-only"> (done)</span>}</h3>
                  </summary>
                  <div className="gd-step-body">
                    {s.notice && (
                      <p className={`callout ${s.notice.tone === 'warn' ? 'warning' : 'info'} gd-notice`}>
                        {s.notice.text}{s.notice.href && <> <a href={s.notice.href} rel="noopener" target="_blank">Official documentation ↗</a></>}
                      </p>
                    )}
                    <p className="gd-why"><strong>Why: </strong><Inline text={f(s.why)} /></p>

                    {methods.length > 0 && (
                      <div className="gd-methods">
                        {methods.length > 1 && (
                          <div className="seg gd-tabs" role="tablist" aria-label={`How to do step ${i + 1}`}>
                            {methods.map((m) => (
                              <button key={m} type="button" role="tab" id={`${stepAnchor(i)}-tab-${m}`} aria-controls={`${stepAnchor(i)}-${m}`} aria-selected={m === active} className={m === active ? 'on' : ''} onClick={() => setPref({ method: m })}>{METHOD_LABEL[m]}</button>
                            ))}
                          </div>
                        )}
                        {methods.map((m) => (
                          <div key={m} id={`${stepAnchor(i)}-${m}`} role={methods.length > 1 ? 'tabpanel' : undefined} aria-labelledby={methods.length > 1 ? `${stepAnchor(i)}-tab-${m}` : undefined} className="gd-panel" data-active={m === active ? '' : undefined}>
                            <h4 className="gd-panel-title">{METHOD_LABEL[m]}</h4>
                            {m === 'portal' && (
                              <>
                                {!!s.portal?.breadcrumb?.length && <p className="gd-crumbs"><span className="muted">Go to </span>{s.portal.breadcrumb.map((b, k) => <span key={k}>{k > 0 && <span aria-hidden="true"> → </span>}<b>{f(b.item)}</b></span>)}</p>}
                                {!!s.portal?.settings?.length && (
                                  <div className="table-wrap" tabIndex={0} role="region" aria-label="Settings">
                                    {(() => {
                                      const notes = s.portal.settings.some((r) => r.note?.trim())
                                      return (
                                        <table className="result gd-settings">
                                          <thead><tr><th scope="col">Setting</th><th scope="col">Value</th>{notes && <th scope="col">Notes</th>}</tr></thead>
                                          <tbody>{s.portal.settings.map((r, k) => <tr key={k}><th scope="row">{f(r.setting)}</th><td className="mono">{f(r.value)}</td>{notes && <td>{f(r.note)}</td>}</tr>)}</tbody>
                                        </table>
                                      )
                                    })()}
                                  </div>
                                )}
                              </>
                            )}
                            {m === 'cli' && <Code code={f(s.cli?.code, 'bash')} lang="bash" label={s.cli?.tool && s.cli.tool !== 'other' ? `${s.cli.tool} (bash)` : 'bash'} />}
                            {m === 'powershell' && <Code code={f(s.powershell, 'powershell')} lang="powershell" label="PowerShell" />}
                            {m === 'bicep' && <Code code={f(s.bicep, 'bicep')} lang="bicep" label="Bicep" />}
                            {m === 'terraform' && <Code code={f(s.terraform, 'terraform')} lang="hcl" label="Terraform" />}
                          </div>
                        ))}
                      </div>
                    )}

                    {s.watchOut && <p className="callout warning"><strong>Watch out</strong><Inline text={f(s.watchOut)} /></p>}
                    <div className="gd-check">
                      <h4>Check it worked</h4>
                      {s.verify.code && <Code code={f(s.verify.code, s.verify.shell ?? 'bash')} lang={SHELL_LANG[s.verify.shell ?? 'bash']} />}
                      <p><span className="muted">Expected: </span><Inline text={f(s.verify.expected)} /></p>
                    </div>
                    <div className="gd-undo">
                      <h4>If it went wrong / undo</h4>
                      <p><Inline text={f(s.rollback)} /></p>
                    </div>
                    {!!s.sources?.length && (
                      <p className="gd-sources muted">Sources: {s.sources.map((x, k) => <span key={x.url}>{k > 0 && ' · '}<a href={x.url} rel="noopener" target="_blank">{x.title}</a></span>)}</p>
                    )}
                    <div className="gd-step-foot">
                      <label className="gd-done">
                        <input type="checkbox" checked={isDone} onChange={(e) => toggleDone(s.key, e.target.checked)} /> Done
                      </label>
                      {scene && js && <button type="button" className="chip-btn" onClick={() => showOnDiagram(s.key)}>Show on diagram ↑</button>}
                      <ReportStep guide={guide.slug} step={s.key} stepTitle={f(s.title)} />
                    </div>
                  </div>
                </details>
              </li>
            )
          })}
        </ol>

        <div className="gd-exports" role="group" aria-label="Take it with you">
          <button type="button" className="btn ghost sm" onClick={() => void exportRunbook()} disabled={!!busy}>{busy === 'runbook' ? 'Building…' : 'Download as runbook (.docx)'}</button>
          <CopyButton text={checklistMarkdown(guide, eff, done)} label="Copy as checklist" className="btn ghost sm" />
          {hasScripts && <button type="button" className="btn ghost sm" onClick={() => void exportScripts()} disabled={!!busy}>{busy === 'scripts' ? 'Zipping…' : 'Download scripts (.zip)'}</button>}
          <span className="muted gd-exports-note">Made in your browser with your values filled in.</span>
        </div>
      </div>
    </div>
  )
}
