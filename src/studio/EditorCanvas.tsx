'use client'

import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import type { StudioProject } from './model'
import { moveNodes, resizeNode } from './edit'
import { renderView, viewBounds } from './render'
import type { PaletteItem } from './palette'

export const PALETTE_MIME = 'application/x-techieshelp-shape'

type Drag =
  | { kind: 'move'; ids: string[]; sx: number; sy: number; base: StudioProject; moved: boolean; solo: string }
  | { kind: 'resize'; id: string; sx: number; sy: number; w: number; h: number; base: StudioProject }
  | { kind: 'connect'; from: string; x: number; y: number; target: string | null }

type Props = {
  project: StudioProject
  viewId: string
  zoom: 'fit' | '100'
  selected: string[]
  selectedRel: string | null
  armed: PaletteItem | null
  /** Another tab is editing: select and look, but no changes. */
  readOnly?: boolean
  onSelect: (ids: string[], rel?: string | null) => void
  /** A finished drag: the project before it and after it (one undo step). */
  onChange: (next: StudioProject, before: StudioProject) => void
  onPlace: (item: PaletteItem, x: number, y: number) => void
  onConnect: (from: string, to: string, clientX: number, clientY: number) => void
  onRename: (id: string) => void
  onKeyDown: (e: KeyboardEvent<HTMLDivElement>, centre: { x: number; y: number }) => void
}

/**
 * The editable canvas (D3). Draws the view with renderView and handles pointer work: select, move (with the
 * contents of containers), resize from the corner handle, connect by dragging the blue handle onto another
 * shape, and placing shapes from the palette by click or drag-and-drop. Keyboard editing is passed up.
 */
export default function EditorCanvas(p: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<Drag | null>(null)
  const [draft, setDraft] = useState<StudioProject | null>(null)
  const shown = draft ?? p.project
  const view = p.project.views.find((v) => v.id === p.viewId) ?? p.project.views[0]

  // The viewBox follows the saved project, not the drag, so the canvas holds still while you move things.
  const bounds = useMemo(() => {
    const b = view ? viewBounds(view, 80) : { x: 0, y: 0, w: 900, h: 560 }
    const w = Math.max(b.w, 900), h = Math.max(b.h, 560)
    return { x: b.x - (w - b.w) / 2, y: b.y - (h - b.h) / 2, w, h }
  }, [view])

  const svg = useMemo(
    () => renderView(shown, p.viewId, { bounds, edit: { selected: p.readOnly ? [] : p.selected, selectedRel: p.selectedRel, preview: drag?.kind === 'connect' ? { from: drag.from, x: drag.x, y: drag.y } : null, target: drag?.kind === 'connect' ? drag.target : null } }),
    [shown, p.viewId, bounds, p.selected, p.selectedRel, drag],
  )

  const toModel = (cx: number, cy: number) => {
    const s = ref.current?.querySelector('svg')
    const m = s?.getScreenCTM()
    if (!s || !m) return { x: 0, y: 0 }
    const pt = new DOMPoint(cx, cy).matrixTransform(m.inverse())
    return { x: pt.x, y: pt.y }
  }
  const elementAt = (cx: number, cy: number) => document.elementFromPoint(cx, cy)?.closest('[data-el]')?.getAttribute('data-el') ?? null

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return
    // preventDefault below stops the browser focusing the canvas, so focus it here for keyboard editing.
    ref.current?.focus({ preventScroll: true })
    const t = e.target as Element
    const at = toModel(e.clientX, e.clientY)
    if (p.readOnly) {
      const rel0 = t.closest('[data-rel]')?.getAttribute('data-rel')
      const id0 = t.closest('[data-el]')?.getAttribute('data-el')
      if (rel0) p.onSelect([], rel0); else p.onSelect(id0 ? [id0] : [])
      return
    }
    const handle = t.closest('[data-handle]')?.getAttribute('data-handle')
    const one = p.selected.length === 1 ? p.selected[0]! : null
    if (handle === 'resize' && one) {
      const n = view?.nodes.find((x) => x.element === one)
      if (!n) return
      ref.current?.setPointerCapture(e.pointerId)
      setDrag({ kind: 'resize', id: one, sx: at.x, sy: at.y, w: n.w, h: n.h, base: p.project })
      e.preventDefault()
      return
    }
    if (handle === 'connect' && one) {
      ref.current?.setPointerCapture(e.pointerId)
      setDrag({ kind: 'connect', from: one, x: at.x, y: at.y, target: null })
      e.preventDefault()
      return
    }
    // A shape picked in the palette goes where you click, including inside a frame or group.
    if (p.armed) { p.onPlace(p.armed, at.x, at.y); return }
    const rel = t.closest('[data-rel]')?.getAttribute('data-rel')
    if (rel) { p.onSelect([], rel); return }
    const id = t.closest('[data-el]')?.getAttribute('data-el')
    if (id) {
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        p.onSelect(p.selected.includes(id) ? p.selected.filter((x) => x !== id) : [...p.selected, id])
        return
      }
      const ids = p.selected.includes(id) ? [id, ...p.selected.filter((x) => x !== id)] : [id]
      if (!p.selected.includes(id)) p.onSelect(ids)
      ref.current?.setPointerCapture(e.pointerId)
      setDrag({ kind: 'move', ids, sx: at.x, sy: at.y, base: p.project, moved: false, solo: id })
      e.preventDefault()
      return
    }
    p.onSelect([])
  }

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag) return
    const at = toModel(e.clientX, e.clientY)
    if (drag.kind === 'move') {
      const dx = at.x - drag.sx, dy = at.y - drag.sy
      if (!drag.moved && Math.hypot(dx, dy) < 3) return
      if (!drag.moved) setDrag({ ...drag, moved: true })
      setDraft(moveNodes(drag.base, p.viewId, drag.ids, dx, dy, !e.altKey))
    } else if (drag.kind === 'resize') {
      setDraft(resizeNode(drag.base, p.viewId, drag.id, drag.w + at.x - drag.sx, drag.h + at.y - drag.sy, !e.altKey))
    } else {
      const over = elementAt(e.clientX, e.clientY)
      setDrag({ ...drag, x: at.x, y: at.y, target: over && over !== drag.from ? over : null })
    }
  }

  const up = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag) return
    if (ref.current?.hasPointerCapture(e.pointerId)) ref.current.releasePointerCapture(e.pointerId)
    if (drag.kind === 'connect') {
      const to = elementAt(e.clientX, e.clientY)
      if (to && to !== drag.from) p.onConnect(drag.from, to, e.clientX, e.clientY)
    } else if (draft && draft !== drag.base) {
      p.onChange(draft, drag.base)
    } else if (drag.kind === 'move' && !drag.moved && p.selected.length > 1) {
      p.onSelect([drag.solo])
    }
    setDrag(null)
    setDraft(null)
  }

  return (
    <div
      ref={ref}
      className={`sd-canvas sd-editing${p.zoom === 'fit' ? ' fit' : ''}${p.armed ? ' armed' : ''}`}
      tabIndex={0}
      role="application"
      aria-label="Diagram canvas. Arrow keys move the selection, Alt and arrow keys resize it, Delete removes it from this view. Use the Properties panel to connect shapes."
      aria-describedby="sd-canvas-help"
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => { setDrag(null); setDraft(null) }}
      onDoubleClick={(e) => { if (p.readOnly) return; const id = (e.target as Element).closest('[data-el]')?.getAttribute('data-el'); if (id) p.onRename(id) }}
      onKeyDown={(e) => p.onKeyDown(e, { x: bounds.x + bounds.w / 2, y: bounds.y + bounds.h / 2 })}
      onDragOver={(e) => { if (!p.readOnly && e.dataTransfer.types.includes(PALETTE_MIME)) e.preventDefault() }}
      onDrop={(e) => {
        const raw = e.dataTransfer.getData(PALETTE_MIME)
        if (!raw) return
        e.preventDefault()
        try {
          const item = JSON.parse(raw) as PaletteItem
          const at = toModel(e.clientX, e.clientY)
          p.onPlace(item, at.x, at.y)
        } catch { /* not ours */ }
      }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  )
}
