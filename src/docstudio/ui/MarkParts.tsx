'use client'
/** The controls that go with marks, shared by Fill, annotate and sign and by Images and screenshots. */
import { cssColor, MARK_COLORS, MARK_LABEL, type Mark, type MarkColor } from '../marks'

export const INKS: MarkColor[] = ['black', 'blue']
const ALL = Object.keys(MARK_COLORS) as MarkColor[]

/** Ask before throwing away work that hasn't been made into a file. True when it's fine to leave. */
export const leaving = (unsaved: number) => !unsaved || window.confirm('Leave without making the file? What you’ve added here will be lost.')

/** Every mark in a list, and the settings of the chosen one. */
export function MarksPanel({ marks, setMarks, selected, onSelect, pages = 1 }: { marks: Mark[]; setMarks: (f: (m: Mark[]) => Mark[]) => void; selected: string | null; onSelect: (id: string | null) => void; pages?: number }) {
  const current = marks.find((m) => m.id === selected) ?? null
  const edit = (p: Partial<Mark>) => setMarks((ms) => ms.map((m) => (m.id === selected ? ({ ...m, ...p } as Mark) : m)))
  const name = (m: Mark) => (m.kind === 'step' ? `${MARK_LABEL.step} ${m.n}` : `${MARK_LABEL[m.kind]}${'text' in m && m.text ? `: ${m.text.slice(0, 24)}` : ''}`)
  const plain = current && ['image', 'redact', 'crop'].includes(current.kind)
  return (
    <>
      <h3>Marks</h3>
      {!marks.length && <p className="muted small">Nothing added yet.</p>}
      {marks.length > 0 && <ul className="dm-list">{marks.map((m) => (
        <li key={m.id} className={m.id === selected ? 'on' : undefined}>
          <button type="button" className="linkish small" aria-pressed={m.id === selected} onClick={() => { onSelect(m.id); document.querySelector(`[data-mark="${m.id}"]`)?.scrollIntoView({ block: 'center' }) }}>{name(m)}</button>
          {pages > 1 && <span className="muted small">page {m.page}</span>}
          <button type="button" className="linkish small" aria-label={`Delete ${name(m)}${pages > 1 ? ` on page ${m.page}` : ''}`} onClick={() => { setMarks((ms) => ms.filter((x) => x.id !== m.id)); if (selected === m.id) onSelect(null) }}>Delete</button>
        </li>
      ))}</ul>}
      {current && !(plain && pages === 1) && <div className="dm-edit">
        <h4>{MARK_LABEL[current.kind]}</h4>
        {(current.kind === 'text' || current.kind === 'callout') && <>
          <label className="ds-field">Text <textarea rows={3} value={current.text} onChange={(e) => edit({ text: e.target.value })} /></label>
          <label className="ds-field">Text size <input type="number" min={6} max={96} value={Math.round(current.size)} onChange={(e) => { const n = Number(e.target.value); if (n >= 6 && n <= 96) edit({ size: n }) }} /></label>
        </>}
        {current.kind === 'stamp' && <>
          <label className="ds-field">Text <input value={current.text} maxLength={30} onChange={(e) => edit({ text: e.target.value })} /></label>
          <label className="ds-field">Second line <input value={current.sub ?? ''} maxLength={40} onChange={(e) => edit({ sub: e.target.value || undefined })} /></label>
        </>}
        {!plain && <Colours value={current.color} onChange={(c) => edit({ color: c })} options={current.kind === 'ink' ? INKS : ALL} name="dm-edit-colour" />}
        {pages > 1 && <label className="ds-field">Page <input type="number" min={1} max={pages} value={current.page} onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= pages) edit({ page: n }) }} /></label>}
      </div>}
    </>
  )
}

export function Colours({ value, onChange, options, label = 'Colour', name = 'dm-colour' }: { value: MarkColor; onChange: (c: MarkColor) => void; options: MarkColor[]; label?: string; name?: string }) {
  return (
    <fieldset className="dm-colours">
      <legend>{label}</legend>
      {options.map((c) => <label key={c} title={MARK_COLORS[c].label} className={value === c ? 'on' : ''}><input type="radio" name={`${name}-${label}`} checked={value === c} onChange={() => onChange(c)} /><span style={{ background: cssColor(c) }} aria-hidden="true" /><span className="sr-only">{MARK_COLORS[c].label}</span></label>)}
    </fieldset>
  )
}

/** How to place the chosen thing by pointer, and a button that does it without one. */
export function PlaceHelp({ hint, pages, target, setTarget, onPlace }: { hint: string; pages: number; target: number; setTarget: (n: number) => void; onPlace: () => void }) {
  return (
    <div className="dm-place">
      <p><b>{hint}.</b></p>
      <p className="dr-actions small">Or <button type="button" className="btn ghost sm" onClick={onPlace}>{pages > 1 ? `add it to page ${target}` : 'add it in the middle'}</button>
        {pages > 1 && <label>Page <input type="number" min={1} max={pages} value={target} onChange={(e) => { const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= pages) setTarget(n) }} /></label>} and move it with the arrow keys.</p>
    </div>
  )
}
