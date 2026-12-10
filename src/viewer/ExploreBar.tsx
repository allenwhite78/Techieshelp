'use client'
/**
 * Explore mode controls, shared by the walkthrough player and the diagram generator (Diagram Studio §3):
 * focus, upstream/downstream reach, route trace, impact ("if this fails"), search and keyboard help.
 * The host draws the result; this component only edits the ExploreState.
 */
import { useId, useMemo, useState } from 'react'
import { downloadText } from '@/apps/kit'
import { track } from '@/lib/track'
import { impactCsv, kindName, litFor, searchNodes, type Depth, type Dir, type ExploreState, type Graph } from './graph'

export const SHORTCUTS: [string, string][] = [
  ['Click or Enter on a shape', 'Focus it and its connections'],
  ['U / D / B', 'Upstream, downstream or both'],
  ['1 / 2 / 0', 'Depth: 1, 2 or all'],
  ['R', 'Trace a route from the focused shape: then pick another'],
  ['I', 'If this fails: what’s affected'],
  ['/', 'Find a shape'],
  ['Esc', 'Clear'],
  ['P', 'Present full screen'],
  ['?', 'This help'],
]

type Props = {
  g: Graph
  state: ExploreState
  set: (s: ExploreState) => void
  app: string
  searchRef?: React.RefObject<HTMLInputElement | null>
  showHelp: boolean
  setShowHelp: (v: boolean) => void
}

/** Turn a key into a new state, or null if the key isn't ours. */
export function exploreKey(key: string, s: ExploreState): ExploreState | 'help' | 'search' | null {
  const id = s.mode === 'focus' || s.mode === 'reach' || s.mode === 'impact' ? s.id : s.mode === 'route' ? s.from : null
  const k = key.toLowerCase()
  if (key === '?') return 'help'
  if (key === '/') return 'search'
  if (key === 'Escape') return s.mode === 'off' ? null : { mode: 'off' }
  if (!id) return null
  const depth: Depth = s.mode === 'reach' ? s.depth : 'all'
  if (k === 'u' || k === 'd' || k === 'b') return { mode: 'reach', id, dir: k === 'u' ? 'up' : k === 'd' ? 'down' : 'both', depth }
  if ((key === '1' || key === '2' || key === '0') && s.mode === 'reach') return { ...s, depth: key === '1' ? 1 : key === '2' ? 2 : 'all' }
  if (k === 'r') return { mode: 'route', from: id, index: 0 }
  if (k === 'i') return { mode: 'impact', id }
  return null
}

export default function ExploreBar({ g, state, set, app, searchRef, showHelp, setShowHelp }: Props) {
  const uid = useId()
  const [q, setQ] = useState('')
  const hits = useMemo(() => searchNodes(g, q), [g, q])
  const result = useMemo(() => litFor(g, state), [g, state])
  const id = state.mode === 'focus' || state.mode === 'reach' || state.mode === 'impact' ? state.id : state.mode === 'route' ? state.from : null
  const node = id ? g.nodes.get(id) : null
  const go = (s: ExploreState, action: string) => {
    set(s)
    track('app_use', { app, action: `explore_${action}` })
  }
  const dir = state.mode === 'reach' ? state.dir : null
  const depth: Depth = state.mode === 'reach' ? state.depth : 'all'
  const reachBtn = (d: Dir, label: string) => (
    <button type="button" className={`chip-btn${dir === d ? ' on' : ''}`} aria-pressed={dir === d} onClick={() => id && go({ mode: 'reach', id, dir: d, depth }, d)}>{label}</button>
  )

  return (
    <div className="vx-bar" role="group" aria-label="Explore the diagram">
      <div className="vx-row">
        <div className="vx-search">
          <label htmlFor={`${uid}-q`} className="sr-only">Find a shape</label>
          <input
            id={`${uid}-q`}
            ref={searchRef}
            type="search"
            placeholder="Find a shape…"
            value={q}
            onChange={(e) => setQ(e.target.value.slice(0, 60))}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && hits[0]) {
                go({ mode: 'focus', id: hits[0].id }, 'search')
                setQ('')
              }
              if (e.key === 'Escape') setQ('')
            }}
            autoComplete="off"
            spellCheck={false}
          />
          {q && (
            <ul className="vx-hits" role="listbox" aria-label="Matching shapes">
              {hits.length ? hits.map((h) => (
                <li key={h.id} role="option" aria-selected={false}>
                  <button type="button" onClick={() => { go(state.mode === 'route' && !state.to && h.id !== state.from ? { ...state, to: h.id, index: 0 } : { mode: 'focus', id: h.id }, 'search'); setQ('') }}>
                    {h.label} <span className="muted">{kindName(h.kind)}</span>
                  </button>
                </li>
              )) : <li className="muted">No match</li>}
            </ul>
          )}
        </div>
        {!node && <span className="muted vx-hint">Click a shape to explore its connections, or press ? for keys.</span>}
        {node && (
          <>
            <span className="vx-chip">
              <span className="muted">{state.mode === 'route' ? 'Route from' : state.mode === 'impact' ? 'If this fails:' : 'Focused:'}</span> <b>{node.label}</b>
              <button type="button" className="vx-x" aria-label="Clear (Esc)" title="Clear (Esc)" onClick={() => set({ mode: 'off' })}>✕</button>
            </span>
            <span className="vx-group" role="group" aria-label="Show">
              <button type="button" className={`chip-btn${state.mode === 'focus' ? ' on' : ''}`} aria-pressed={state.mode === 'focus'} onClick={() => go({ mode: 'focus', id: node.id }, 'focus')}>Connections</button>
              {reachBtn('up', '↑ Upstream')}
              {reachBtn('down', '↓ Downstream')}
              {reachBtn('both', '↕ Both')}
              {state.mode === 'reach' && (
                <select aria-label="Depth" value={String(depth)} onChange={(e) => go({ ...state, depth: e.target.value === '1' ? 1 : e.target.value === '2' ? 2 : 'all' }, 'depth')}>
                  <option value="1">Depth 1</option>
                  <option value="2">Depth 2</option>
                  <option value="all">All</option>
                </select>
              )}
              <button type="button" className={`chip-btn${state.mode === 'route' ? ' on' : ''}`} aria-pressed={state.mode === 'route'} onClick={() => go({ mode: 'route', from: node.id, index: 0 }, 'route')}>Route to…</button>
              <button type="button" className={`chip-btn${state.mode === 'impact' ? ' on' : ''}`} aria-pressed={state.mode === 'impact'} onClick={() => go({ mode: 'impact', id: node.id }, 'impact')}>If this fails</button>
            </span>
          </>
        )}
        <button type="button" className="icon-btn vx-help-btn" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" aria-expanded={showHelp} onClick={() => setShowHelp(!showHelp)}>?</button>
      </div>

      <div className="vx-detail" aria-live="polite">
        {state.mode === 'route' && !state.to && <p className="muted">Now click the shape to trace a route to, or find it above.</p>}
        {state.mode === 'route' && state.to && (
          result.paths?.length ? (
            <p>
              <span className="muted">{result.paths.length === 1 ? 'One route' : `${result.paths.length} routes`} to <b>{g.nodes.get(state.to)?.label}</b>:</span>{' '}
              {result.paths.map((p, i) => (
                <button key={i} type="button" className={`chip-btn${i === state.index ? ' on' : ''}`} aria-pressed={i === state.index} onClick={() => set({ ...state, index: i })}>
                  {i === 0 ? 'Shortest' : `Route ${i + 1}`} · {p.edges.length} hop{p.edges.length === 1 ? '' : 's'}
                </button>
              ))}
            </p>
          ) : <p className="muted">No route between these two shapes at this step.</p>
        )}
        {state.mode === 'reach' && result.lit && <p className="muted">{result.lit.nodes.size - 1} shape{result.lit.nodes.size === 2 ? '' : 's'} {state.dir === 'up' ? 'lead to' : state.dir === 'down' ? 'follow from' : 'connect to'} {node?.label}{depth !== 'all' ? ` within ${depth} hop${depth === 1 ? '' : 's'}` : ''}.</p>}
        {state.mode === 'impact' && result.impact && (
          <div className="vx-impact">
            {result.impact.affected.length ? (
              <>
                <p>
                  <b>{result.impact.affected.length}</b> shape{result.impact.affected.length === 1 ? '' : 's'} would be affected
                  {result.impact.business.length > 0 && <>, including <b>{result.impact.business.map((n) => n.label).join(', ')}</b></>}.
                </p>
                <ol className="vx-affected">
                  {result.impact.affected.slice(0, 12).map((n) => <li key={n.id}>{n.label} <span className="muted">{kindName(n.kind)} · {result.impact!.depth.get(n.id)} hop{result.impact!.depth.get(n.id) === 1 ? '' : 's'}</span></li>)}
                </ol>
                <button type="button" className="btn ghost sm" onClick={() => { downloadText(`impact-${node?.label.replace(/[^\w-]+/g, '-').toLowerCase() ?? 'report'}.csv`, impactCsv(g, state.id, result.impact!), 'text/csv'); track('app_use', { app, action: 'export_csv' }) }}>Download impact CSV</button>
              </>
            ) : <p className="muted">Nothing in this view depends on {node?.label}.</p>}
            <p className="muted vx-note">Follows serving, realisation, assignment, flow and triggering forwards, and composition, aggregation and access back to the whole or the user. Shapes hidden at this step aren’t counted.</p>
          </div>
        )}
      </div>

      {showHelp && (
        <div className="vx-help" role="dialog" aria-label="Keyboard shortcuts">
          <div className="vx-help-head"><b>Explore: keys</b><button type="button" className="vx-x" aria-label="Close" onClick={() => setShowHelp(false)}>✕</button></div>
          <dl>{SHORTCUTS.map(([k, v]) => <div key={k}><dt><kbd>{k}</kbd></dt><dd>{v}</dd></div>)}</dl>
          <p className="muted">Space plays or pauses, ← → step. Keys only work while the diagram has focus.</p>
        </div>
      )}
    </div>
  )
}
