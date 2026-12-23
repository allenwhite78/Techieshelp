'use client'
/** Spreadsheet workbench: pieces its screens share. */
import { excelValue, type Table } from '../sheet/table'

export const XLSX = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const PAGE = 100
export const num = (x: number) => x.toLocaleString('en-GB')
export const rowsText = (x: number) => `${num(x)} row${x === 1 ? '' : 's'}`
/** Excel's limit for one cell. */
export const tooLong = (t: Table) => t.rows.some((r) => r.some((v) => v.length > 32767))

/** Tables as an Excel file, one sheet each, with real numbers and dates. */
export async function workbook(sheets: { name: string; table: Table }[], source: string): Promise<Uint8Array> {
  const [{ buildXlsx }, { default: JSZip }] = await Promise.all([import('@/itcal/export/xlsx'), import('jszip')])
  const out = await buildXlsx(sheets.map(({ name, table }) => ({
    name, rows: table.rows.map((r) => r.map(excelValue)),
    columns: table.columns.map((header, c) => ({ header, width: Math.min(50, Math.max(header.length + 4, 10, ...table.rows.slice(0, 200).map((r) => r[c].length + 2))) })),
  })), JSZip, { title: source.replace(/\.[^.]+$/, ''), creator: 'Techies Help Document Studio' })
  return out instanceof Uint8Array ? out : new Uint8Array(await out.arrayBuffer())
}

/** A table, 100 rows at a time. `changed` marks cells by `row:column`. */
export function Preview({ columns, rows, page, onPage, changed, label = 'Table preview' }: { columns: string[]; rows: string[][]; page: number; onPage: (n: number) => void; changed?: Set<string>; label?: string }) {
  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  const at = Math.min(page, pages - 1)
  return (
    <>
      <div className="dv-table-wrap" tabIndex={0} role="region" aria-label={label}>
        <table className="dv-table sh-table">
          <thead><tr><th scope="col"><span className="sr-only">Row</span></th>{columns.map((c) => <th key={c} scope="col">{c}</th>)}</tr></thead>
          <tbody>{rows.slice(at * PAGE, (at + 1) * PAGE).map((r, i) => { const n = at * PAGE + i; return <tr key={n}><th scope="row">{num(n + 1)}</th>{r.map((v, c) => <td key={c} className={changed?.has(`${n}:${c}`) ? 'sh-ch' : undefined}>{v}</td>)}</tr> })}</tbody>
        </table>
      </div>
      {pages > 1 && <p className="sh-pager"><button type="button" className="btn ghost sm" disabled={at === 0} onClick={() => onPage(at - 1)}>Previous</button> <span>Rows {num(at * PAGE + 1)} to {num(Math.min(rows.length, (at + 1) * PAGE))} of {num(rows.length)}</span> <button type="button" className="btn ghost sm" disabled={at >= pages - 1} onClick={() => onPage(at + 1)}>Next</button></p>}
    </>
  )
}

/** Tick columns, or every column at once. */
export function Columns({ columns, value, onChange, label = 'Columns', every = false }: { columns: string[]; value: string[] | null; onChange: (v: string[] | null) => void; label?: string; every?: boolean }) {
  return (
    <fieldset className="sh-cols">
      <legend>{label}</legend>
      {every && <label className="dr-inline"><input type="checkbox" checked={value === null} onChange={(e) => onChange(e.target.checked ? null : [])} /> Every column</label>}
      {value !== null && <div className="sh-cols-list">{columns.map((c) => (
        <label key={c} className="dr-inline"><input type="checkbox" checked={value.includes(c)} onChange={(e) => onChange(e.target.checked ? columns.filter((x) => x === c || value.includes(x)) : value.filter((x) => x !== c))} /> <span>{c}</span></label>
      ))}</div>}
    </fieldset>
  )
}
export function Column({ columns, value, onChange, label = 'Column' }: { columns: string[]; value: string; onChange: (v: string) => void; label?: string }) {
  return <label className="ds-field">{label}<select value={value} onChange={(e) => onChange(e.target.value)}><option value="">Choose a column</option>{columns.map((c) => <option key={c}>{c}</option>)}</select></label>
}
export const Tick = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) => <label className="dr-inline"><input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} /> <span>{children}</span></label>
