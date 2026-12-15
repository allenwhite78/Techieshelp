'use client'
/**
 * Review boards (Cost Explorer quality bar §2): the reader's own dashboard of pinned cards. Cards regenerate for
 * whichever month is chosen, can be dragged (or moved with buttons) and resized, and a project can have several
 * boards. The board is what the board pack, workbook, team PDFs and HTML dashboard are built from.
 */
import { useEffect, useState } from 'react'
import type { SqlEngine } from '@/engines/sql/engine'
import { track } from '@/lib/track'
import { cryptoId, type CostProject } from '../project'
import {
  WIDGETS, WIDGET_KINDS, addWidget, boardsOf, budgetWord, defaultBoard, formatMoney, headline, moveWidget, removeWidget, resizeWidget, reviewData, saveBoard,
  type Board, type ReviewData, type Widget, type WidgetKind, type WidgetSize,
} from '../review'
import { cardTitle } from '../export/pack'
import { monthName } from './format'
import { download } from './SqlConsole'
import TrendChart from './charts/TrendChart'
import Waterfall from './charts/Waterfall'

const DRAG_TYPE = 'application/x-th-board-card'

type Props = { engine: SqlEngine; project: CostProject; onProject: (p: CostProject) => void; period: string; periods: string[]; version: number }

export default function Boards({ engine, project, onProject, period, periods, version }: Props) {
  const boards = boardsOf(project)
  const board = boards.find((b) => b.id === project.activeBoard) ?? boards[0]!
  const [data, setData] = useState<ReviewData | null>(null)
  const [busy, setBusy] = useState('')
  const [status, setStatus] = useState('')
  const [dragging, setDragging] = useState<string | null>(null)

  useEffect(() => {
    let live = true
    void reviewData(engine, project, period, periods).then((d) => { if (live) setData(d) })
    return () => { live = false }
  }, [engine, version, period, periods.join(), JSON.stringify(project.filters), JSON.stringify(project.settings), JSON.stringify(project.maps), project.activeMap, JSON.stringify(project.budgets), JSON.stringify(project.tagRules), JSON.stringify(project.annotations), JSON.stringify(project.commitmentEnds), project.compareTo, project.sensitivity]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = (b: Board) => onProject(saveBoard(project, b))
  const say = (s: string) => { setStatus(s); setTimeout(() => setStatus((x) => (x === s ? '' : x)), 6000) }

  const newBoard = () => {
    const name = window.prompt('Name the new board', boards.length ? 'Platform team' : 'Board pack')?.trim()
    if (!name) return
    const b: Board = { id: cryptoId(), name, widgets: [] }
    onProject({ ...saveBoard(project, b), activeBoard: b.id })
    track('cost_board_created')
  }
  const rename = () => { const name = window.prompt('Rename this board', board.name)?.trim(); if (name) save({ ...board, name }) }
  const remove = () => {
    if (!window.confirm(`Delete the board “${board.name}”? Its cards go; your bills and rules stay.`)) return
    const rest = boards.filter((b) => b.id !== board.id)
    onProject({ ...project, boards: rest, activeBoard: rest[0]?.id })
  }

  const exportAs = async (type: 'pptx' | 'xlsx' | 'pdf' | 'html') => {
    if (!data) return
    setBusy(type)
    try {
      const { exportStem } = await import('../review')
      if (type === 'pptx') {
        const [{ buildBoardPack }, { packPptx }, JSZip] = await Promise.all([import('../export/pack'), import('../../apps/kit/export/pptx'), import('jszip').then((m) => m.default)])
        const blob = await packPptx(await buildBoardPack(board, data), JSZip, 'blob')
        saveBlob(`${exportStem(data, 'board-pack')}.pptx`, blob)
      } else if (type === 'xlsx') {
        const [{ buildWorkbook }, JSZip] = await Promise.all([import('../export/workbook'), import('jszip').then((m) => m.default)])
        saveBlob(`${exportStem(data, 'workbook')}.xlsx`, (await buildWorkbook(data, JSZip)) as Blob)
      } else if (type === 'pdf') {
        const [{ buildTeamPdfs }, L, JSZip] = await Promise.all([import('../export/teams'), import('pdf-lib'), import('jszip').then((m) => m.default)])
        const out = await buildTeamPdfs(data, L, JSZip)
        if (!out) { say('There are no teams yet: map accounts, services or tags to teams in the Teams view first.'); return }
        saveBlob(`${exportStem(data, 'team-showback')}.zip`, out.zip as Blob)
        say(`${out.count} team PDF${out.count === 1 ? '' : 's'} in one zip.`)
      } else {
        const { buildDashboardHtml } = await import('../export/html')
        const months: ReviewData[] = []
        for (const m of periods) months.push(m === period ? data : await reviewData(engine, project, m, periods))
        download(`${exportStem(data, 'dashboard')}.html`, buildDashboardHtml(board, months), 'text/html;charset=utf-8')
      }
      track('cost_report_exported', { type })
    } catch { say('That export didn’t work in this browser. Try again, or try another format.') } finally { setBusy('') }
  }

  const drop = (id: string, targetId: string) => {
    setDragging(null)
    if (id === targetId || !board.widgets.some((w) => w.id === id)) return
    save(moveWidget(board, id, board.widgets.findIndex((w) => w.id === targetId)))
  }

  return (
    <>
      <section className="ce-card ce-board-bar" aria-label="Review boards">
        <div className="ce-controls">
          <label>Board <select value={board.id} onChange={(e) => onProject({ ...project, boards: boards, activeBoard: e.target.value })}>
            {boards.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select></label>
          <button type="button" className="btn ghost sm" onClick={newBoard}>New board</button>
          <button type="button" className="btn ghost sm" onClick={rename}>Rename</button>
          {boards.length > 1 && <button type="button" className="btn ghost sm" onClick={remove}>Delete</button>}
          <label>Add a card <select value="" onChange={(e) => { if (e.target.value) { save(addWidget(board, e.target.value as WidgetKind)); track('cost_card_pinned') } }}>
            <option value="">Choose…</option>
            {WIDGET_KINDS.map((k) => <option key={k} value={k} disabled={board.widgets.some((w) => w.kind === k)}>{WIDGETS[k].label}{board.widgets.some((w) => w.kind === k) ? ' (on the board)' : ''}</option>)}
          </select></label>
          <details className="ce-more" style={{ marginLeft: 'auto' }}>
            <summary className="btn sm">Export this board</summary>
            <div className="ce-menu" onClick={(e) => { if ((e.target as HTMLElement).closest('button')) (e.currentTarget.parentElement as HTMLDetailsElement).open = false }}>
              <button type="button" className="btn ghost sm" disabled={!!busy || !board.widgets.length} onClick={() => void exportAs('pptx')}>Board pack (PowerPoint)</button>
              <button type="button" className="btn ghost sm" disabled={!!busy} onClick={() => void exportAs('xlsx')}>Workbook (Excel)</button>
              <button type="button" className="btn ghost sm" disabled={!!busy} onClick={() => void exportAs('pdf')}>Team showback PDFs (zip)</button>
              <button type="button" className="btn ghost sm" disabled={!!busy || !board.widgets.length} onClick={() => void exportAs('html')}>Interactive dashboard (HTML)</button>
            </div>
          </details>
        </div>
        <p className="muted small" style={{ margin: '8px 0 0' }}>
          This board shows {monthName(period)}; pick another month above and every card follows. Drag cards by their handle, or use the arrows. Exports are built here in your browser from what’s on the board.
        </p>
        {(busy || status) && <p className="small" role="status" style={{ margin: '6px 0 0' }}>{busy ? 'Building the file…' : status}</p>}
      </section>

      {!board.widgets.length && (
        <section className="ce-card"><p>This board is empty. Add a card above, or use <b>Pin to board</b> in any view. <button type="button" className="linkish" onClick={() => save({ ...defaultBoard(board.name, board.id) })}>Start from the monthly review</button></p></section>
      )}

      <div className="ce-board" aria-busy={!data}>
        {board.widgets.map((w, i) => (
          <article
            key={w.id}
            className={`ce-card ce-widget s${w.size}${dragging === w.id ? ' dragging' : ''}`}
            aria-labelledby={`ce-w-${w.id}`}
            onDragOver={(e) => { if (e.dataTransfer.types.includes(DRAG_TYPE)) { e.preventDefault(); e.dataTransfer.dropEffect = 'move' } }}
            onDrop={(e) => { const id = e.dataTransfer.getData(DRAG_TYPE); if (id) { e.preventDefault(); drop(id, w.id) } }}
          >
            <div className="ce-widget-head">
              <span className="ce-handle" draggable onDragStart={(e) => { setDragging(w.id); e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData(DRAG_TYPE, w.id) }} onDragEnd={() => setDragging(null)} title="Drag to move" aria-hidden="true">⠿</span>
              <h2 id={`ce-w-${w.id}`}>{data ? cardTitle(w, data) : WIDGETS[w.kind].label}</h2>
              <div className="ce-widget-tools">
                <button type="button" className="btn ghost xs" disabled={i === 0} onClick={() => save(moveWidget(board, w.id, i - 1))} aria-label={`Move ${WIDGETS[w.kind].label} earlier`}>↑</button>
                <button type="button" className="btn ghost xs" disabled={i === board.widgets.length - 1} onClick={() => save(moveWidget(board, w.id, i + 1))} aria-label={`Move ${WIDGETS[w.kind].label} later`}>↓</button>
                <select value={w.size} onChange={(e) => save(resizeWidget(board, w.id, Number(e.target.value) as WidgetSize))} aria-label={`Width of ${WIDGETS[w.kind].label}`}>
                  <option value={1}>Narrow</option><option value={2}>Wide</option><option value={3}>Full</option>
                </select>
                <button type="button" className="btn ghost xs" onClick={() => save(removeWidget(board, w.id))} aria-label={`Remove ${WIDGETS[w.kind].label} from the board`}>✕</button>
              </div>
            </div>
            {data ? <Card w={w} d={data} /> : <p className="muted small">Working it out…</p>}
          </article>
        ))}
      </div>
    </>
  )
}

function saveBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function Bars({ items, label }: { items: { name: string; value: number; text: string; tone?: 'up' | 'down' }[]; label: string }) {
  const max = Math.max(1e-9, ...items.map((x) => Math.abs(x.value)))
  return (
    <ul className="ce-wbars" aria-label={label}>
      {items.map((x) => (
        <li key={x.name}>
          <span className="ce-bar-name" title={x.name}>{x.name}</span>
          <span className="ce-bar-track" aria-hidden="true"><i className={x.tone ?? ''} style={{ width: `${Math.max(1, (Math.abs(x.value) / max) * 100)}%` }} /></span>
          <span className="ce-bar-value">{x.text}</span>
        </li>
      ))}
    </ul>
  )
}

function Table({ head, rows, num, label }: { head: string[]; rows: string[][]; num: number[]; label: string }) {
  return (
    <div className="ce-table-wrap" tabIndex={0} role="region" aria-label={label}>
      <table className="ce-table">
        <thead><tr>{head.map((h, i) => <th key={h} scope="col" className={num.includes(i) ? 'num' : undefined}>{h}</th>)}</tr></thead>
        <tbody>{rows.map((r, k) => <tr key={k}>{r.map((c, i) => <td key={i} className={num.includes(i) ? 'num' : undefined}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

const Empty = ({ children }: { children: React.ReactNode }) => <p className="muted small">{children}</p>

function Card({ w, d }: { w: Widget; d: ReviewData }) {
  const money = formatMoney(d.currency)
  switch (w.kind) {
    case 'headline':
      return <div className="ce-tiles">{headline(d).map((h) => <div key={h.label} className="ce-tile-card"><span className="ce-tile-label">{h.label}</span><b className="ce-tile-number">{h.value}</b><span className="muted small">{h.detail}</span></div>)}</div>
    case 'summary':
      return d.summary.length ? <div className="ce-story">{d.summary.map((p) => <p key={p}>{p}</p>)}</div> : <Empty>Nothing to summarise yet.</Empty>
    case 'trend':
      return d.current.length ? <TrendChart current={d.current} previous={d.previous} forecast={d.forecast} anomalies={d.anomalies} notes={d.notes} currentLabel={monthName(d.period)} previousLabel={d.previousPeriod ? monthName(d.previousPeriod) : undefined} money={money} onDay={() => {}} /> : <Empty>No daily figures for this month.</Empty>
    case 'changes':
      return d.steps.length ? <Waterfall steps={d.steps} summary={d.summary.slice(0, 2)} money={money} dimensionPicker={null} /> : <Empty>Add the month before to see what changed.</Empty>
    case 'services':
    case 'accounts': {
      const items = w.kind === 'services' ? d.services : d.accounts
      return items.length ? <Bars label={WIDGETS[w.kind].label} items={items.map((x) => ({ name: x.name, value: x.cost, text: money(x.cost) }))} /> : <Empty>No spend this month.</Empty>
    }
    case 'unusual':
      return d.anomalies.length ? <Table label="Unusual days" head={['Day', 'Service', 'Spent', 'Usual']} num={[2, 3]} rows={d.anomalies.slice(0, 10).map((a) => [a.day, a.service, money(a.cost), money(a.expected)])} /> : <Empty>No unusual days this month.</Empty>
    case 'teams':
      return d.teams.length ? <Table label="Teams" head={['Team', 'Own spend', 'Shared in', 'Total', 'Last month']} num={[1, 2, 3, 4]} rows={d.teams.map((t) => [t.team, money(t.direct), money(t.shared), money(t.total), t.previous === null ? '–' : money(t.previous)])} /> : <Empty>No mapping yet: set one up in the Teams view.</Empty>
    case 'tags':
      return d.tags.length ? <Bars label="Tag coverage" items={d.tags.map((t) => ({ name: t.key, value: t.share, text: `${Math.round(t.share * 100)}%` }))} /> : <Empty>No tags in this month’s bill.</Empty>
    case 'commitments':
      return d.commitments.length ? <Table label="Commitments" head={['Commitment', 'Type', 'Used', 'Unused', 'Use', 'Ends']} num={[2, 3, 4]} rows={d.commitments.map((c) => [c.name, c.type, money(c.used), money(c.unused), c.utilisation == null ? '–' : `${Math.round(c.utilisation * 100)}%`, c.ends ?? 'Not known'])} /> : <Empty>No reservations or savings plans this month.</Empty>
    case 'budgets':
      return d.budgets.length ? <Table label="Budgets" head={['Budget', 'Monthly', 'Spent', 'Month-end estimate', 'Status']} num={[1, 2, 3]} rows={d.budgets.map((b) => [b.name, money(b.monthly), money(b.spent), money(b.forecast), budgetWord(b)])} /> : <Empty>No budgets yet: add one in the Budgets view.</Empty>
    case 'notes':
      return d.notes.length ? <ul className="ce-notes">{d.notes.map((n) => <li key={n.id}>{n.day}: {n.text}</li>)}</ul> : <Empty>No notes this month. Click a day on the trend to add one.</Empty>
  }
}
