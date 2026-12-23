'use client'
/** Mail merge's own layouts: the text boxes for each kind, label sheet settings, and their previews. */
import { useRef } from 'react'
import { labelLines, labelSize, LAYOUTS, type Certificate, type Email, type LabelOptions, type LabelText, type Layout, type Letter } from '../merge/designs'
import type { RowValues } from '../merge/fields'
import { Tick } from './sheet-parts'

export type Kind = 'word' | 'letter' | 'certificate' | 'labels' | 'email'
export const KINDS: Record<Kind, string> = { word: 'Letters from my own Word template', letter: 'Letters from a ready-made layout', certificate: 'Certificates', labels: 'Address labels', email: 'Email drafts' }
export type Texts = { letter: Letter; certificate: Certificate; labels: LabelText; email: Email }

const BOXES: { [K in keyof Texts]: { key: keyof Texts[K] & string; label: string; rows: number }[] } = {
  letter: [{ key: 'from', label: 'From (top right)', rows: 4 }, { key: 'to', label: 'To', rows: 5 }, { key: 'date', label: 'Date', rows: 1 }, { key: 'body', label: 'Letter', rows: 12 }],
  certificate: [{ key: 'heading', label: 'Heading', rows: 1 }, { key: 'before', label: 'Before the name', rows: 1 }, { key: 'name', label: 'Name', rows: 1 }, { key: 'after', label: 'After the name', rows: 3 }, { key: 'foot', label: 'At the bottom, such as a date or who it’s from', rows: 2 }],
  labels: [{ key: 'text', label: 'On each label', rows: 6 }],
  email: [{ key: 'to', label: 'To', rows: 1 }, { key: 'subject', label: 'Subject', rows: 1 }, { key: 'body', label: 'Message', rows: 10 }],
}

function Box({ label, rows, value, columns, onChange }: { label: string; rows: number; value: string; columns: string[]; onChange: (v: string) => void }) {
  const ref = useRef<HTMLTextAreaElement & HTMLInputElement>(null)
  const insert = (c: string) => {
    const el = ref.current
    const a = el?.selectionStart ?? value.length, b = el?.selectionEnd ?? a
    onChange(`${value.slice(0, a)}{{${c}}}${value.slice(b)}`)
    const at = a + c.length + 4
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(at, at) })
  }
  const same = { ref, value, onChange: (e: React.ChangeEvent<HTMLTextAreaElement | HTMLInputElement>) => onChange(e.target.value) }
  return (
    <div className="mm-box">
      <label className="ds-field">{label}{rows === 1 ? <input maxLength={500} {...same} /> : <textarea rows={rows} maxLength={20000} {...same} />}</label>
      <label className="mm-insert"><span className="sr-only">Insert a column in {label}</span><select value="" onChange={(e) => { if (e.target.value) insert(e.target.value) }}><option value="">Insert a column</option>{columns.map((c) => <option key={c}>{c}</option>)}</select></label>
    </div>
  )
}

export function DesignForm<K extends keyof Texts>({ kind, text, columns, onText }: { kind: K; text: Texts[K]; columns: string[]; onText: (t: Texts[K]) => void }) {
  return <>{BOXES[kind].map((b) => <Box key={b.key} label={b.label} rows={b.rows} value={String(text[b.key])} columns={columns} onChange={(v) => onText({ ...text, [b.key]: v })} />)}</>
}

/* ---------- labels ---------- */

const MEASURES: { key: keyof Layout; label: string }[] = [
  { key: 'across', label: 'Labels across' }, { key: 'down', label: 'Labels down' }, { key: 'w', label: 'Label width, mm' }, { key: 'h', label: 'Label height, mm' },
  { key: 'left', label: 'Left margin, mm' }, { key: 'top', label: 'Top margin, mm' }, { key: 'px', label: 'Left edge to next left edge, mm' }, { key: 'py', label: 'Top edge to next top edge, mm' },
]
const mm = (n: number) => String(Math.round(n * 10) / 10)

export function LabelSettings({ sheet, o, onSheet, onChange }: { sheet: string; o: LabelOptions; onSheet: (id: string) => void; onChange: (o: LabelOptions) => void }) {
  const number = (label: string, v: number, set: (n: number) => void, step: number, min?: number, max?: number) => (
    <label className="ds-field">{label}<input type="number" step={step} min={min} max={max} value={Number.isFinite(v) ? v : ''} onChange={(e) => set(e.target.value === '' ? NaN : Number(e.target.value))} /></label>
  )
  const each = o.layout.across * o.layout.down
  return <>
    <label className="ds-field">Label sheet (A4)<select value={sheet} onChange={(e) => onSheet(e.target.value)}>
      {Object.entries(LAYOUTS).map(([n, l]) => <option key={n} value={n}>{n} to a sheet: {mm(l.w)} × {mm(l.h)} mm</option>)}<option value="own">My own measurements</option>
    </select></label>
    {sheet === 'own' && <div className="mm-measures">{MEASURES.map((m) => <div key={m.key}>{number(m.label, o.layout[m.key], (n) => onChange({ ...o, layout: { ...o.layout, [m.key]: n } }), m.key === 'across' || m.key === 'down' ? 1 : 0.01, 0)}</div>)}</div>}
    {number(`First label to use, 1 to ${each}`, o.start, (n) => onChange({ ...o, start: n }), 1, 1, each)}
    <label className="ds-field">Largest text size<select value={o.size} onChange={(e) => onChange({ ...o, size: Number(e.target.value) })}>{[8, 9, 10, 11, 12, 14, 16, 20, 24].map((s) => <option key={s} value={s}>{s} pt</option>)}</select></label>
    <Tick checked={o.centre} onChange={(centre) => onChange({ ...o, centre })}>Centre the text</Tick>
    <Tick checked={o.outlines} onChange={(outlines) => onChange({ ...o, outlines })}>Print the label outlines, to test on plain paper first</Tick>
    <details className="small"><summary>Printing slightly off?</summary>
      {number('Move right, mm (minus for left)', o.dx, (n) => onChange({ ...o, dx: n }), 0.5, -10, 10)}
      {number('Move down, mm (minus for up)', o.dy, (n) => onChange({ ...o, dy: n }), 0.5, -10, 10)}
    </details>
  </>
}

/** One sheet to scale. Positions are percentages of the page, and text uses container units so it shrinks with it. */
export function LabelSheet({ text, rows, o, sheet, measure }: { text: string; rows: RowValues[]; o: LabelOptions; sheet: number; measure: (t: string) => number }) {
  const l = o.layout, each = l.across * l.down
  return (
    <div className="mm-sheet" role="img" aria-label={`Sheet ${sheet + 1}: ${l.across} labels across and ${l.down} down`}>
      {Array.from({ length: each }, (_, i) => {
        const v = rows[sheet * each + i - (o.start - 1)]
        const lines = v ? labelLines(text, v) : []
        const size = labelSize(lines, l, o.size, measure) ?? 6
        return (
          <div key={i} className={o.centre ? 'mm-label mm-centre' : 'mm-label'} style={{ left: `${((l.left + o.dx + (i % l.across) * l.px) / 210) * 100}%`, top: `${((l.top + o.dy + Math.floor(i / l.across) * l.py) / 297) * 100}%`, width: `${(l.w / 210) * 100}%`, height: `${(l.h / 297) * 100}%`, fontSize: `${(size / 595.3) * 100}cqw`, paddingInline: `${((Math.min(l.w, l.h) < 25 ? 1.5 : 3) / 210) * 100}cqw` }}>
            {lines.map((t, k) => <span key={k}>{t || '\u00a0'}</span>)}
          </div>
        )
      })}
    </div>
  )
}
