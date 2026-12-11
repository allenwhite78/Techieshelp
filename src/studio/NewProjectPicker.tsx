'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { blankProject, NOTATION_LABELS, STUDIO_NOTATIONS, type StudioNotation, type StudioProject } from './model'
import { renderView } from './render'
import { pickerEntries, type StudioTemplate } from './templates'

/** Which notations the admin has left switched on (Site settings → Diagram notations; designer only). */
export type EnabledNotations = Record<StudioNotation, boolean> & { archimate4?: boolean }

function fromTemplate(t: StudioTemplate, now = new Date()): StudioProject {
  const base = blankProject(t.notation, t.name, now)
  return { ...base, ...t.build(), id: base.id, createdAt: base.createdAt, updatedAt: base.updatedAt, template: t.id }
}

/**
 * “Which notation?” picker for a new project (decision-studio-multi-notation.md §6): notation tabs, search, live
 * thumbnails, and “Blank diagram” first in every tab. Notations the admin has switched off aren't offered.
 */
export default function NewProjectPicker({ enabled, onCreate, onClose }: { enabled: EnabledNotations; onCreate: (p: StudioProject) => void; onClose?: () => void }) {
  const tabs = STUDIO_NOTATIONS.filter((n) => enabled[n])
  const [tab, setTab] = useState<StudioNotation>(tabs.includes('c4') ? 'c4' : tabs[0] ?? 'c4')
  const [q, setQ] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = dialog.current; if (d && !d.open) d.showModal() }, [])
  const entries = useMemo(() => pickerEntries(tab).filter((e) => !q || `${e.name} ${e.template?.description ?? ''} ${e.template?.tags.join(' ') ?? ''}`.toLowerCase().includes(q.toLowerCase())), [tab, q])
  const ready = entries.filter((e) => e.template).length
  const close = () => { dialog.current?.close(); onClose?.() }

  return (
    <dialog ref={dialog} className="sd-picker" aria-labelledby="sd-picker-title" onCancel={(e) => { e.preventDefault(); close() }}>
      <header>
        <h2 id="sd-picker-title">New diagram</h2>
        {onClose && <button type="button" className="btn ghost sm" onClick={close} aria-label="Close">✕</button>}
      </header>
      <div className="sd-tabs" role="tablist" aria-label="Notation">
        {tabs.map((n) => (
          <button key={n} type="button" role="tab" aria-selected={tab === n} className={`chip-btn${tab === n ? ' on' : ''}`} onClick={() => setTab(n)}>{NOTATION_LABELS[n]}</button>
        ))}
        <input type="search" className="sd-search" placeholder="Search templates" aria-label="Search templates" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <ul className="sd-templates" role="list">
        {!q && (
          <li>
            <button type="button" className="sd-tpl blank" onClick={() => onCreate(blankProject(tab, `Untitled ${NOTATION_LABELS[tab]} diagram`))}>
              <span className="sd-thumb" aria-hidden="true">＋</span>
              <b>Blank diagram</b>
              <span className="muted">Start from an empty {NOTATION_LABELS[tab]} canvas.</span>
            </button>
          </li>
        )}
        {entries.map((e) => (
          <li key={e.name}>
            {e.template ? (
              <button type="button" className="sd-tpl" onClick={() => onCreate(fromTemplate(e.template!))}>
                <span className="sd-thumb" aria-hidden="true" dangerouslySetInnerHTML={{ __html: thumb(e.template) }} />
                <b>{e.name}</b>
                <span className="muted">{e.template.description}</span>
              </button>
            ) : (
              <div className="sd-tpl soon" aria-disabled="true">
                <span className="sd-thumb" aria-hidden="true">…</span>
                <b>{e.name}</b>
                <span className="muted">Coming soon{tab === 'aws' || tab === 'azure' ? ', with the icon palette' : ''}.</span>
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="muted sd-picker-foot">{ready} of {pickerEntries(tab).length} {NOTATION_LABELS[tab]} templates ready. Every template uses made-up names (Contoso, Fabrikam), so you can rename and extend it freely.</p>
    </dialog>
  )
}

const cache = new Map<string, string>()
function thumb(t: StudioTemplate): string {
  if (!cache.has(t.id)) {
    const p = fromTemplate(t, new Date(0))
    cache.set(t.id, renderView(p, p.views[0]!.id, { thumbnail: true }))
  }
  return cache.get(t.id)!
}
