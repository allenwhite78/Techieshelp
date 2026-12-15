'use client'
/**
 * The studios' command palette and keyboard help (Cost Explorer quality bar §2, "matching Diagram Studio"): one
 * shared component, so every studio gets the same look and keys. Ctrl/⌘ K opens the palette, ? opens the help.
 * Commands are plain objects; the studio decides what they do. Nothing here is studio-specific.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'

export type Command = { id: string; label: string; group: string; keys?: string; run: () => void }
export type Shortcut = { keys: string; does: string }

const NOT_TEXT = /^(button|checkbox|radio|file|range|color|submit|reset|image)$/
/** True when a key press is going into a text box, so single-key shortcuts should leave it alone. */
export const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(TEXTAREA|SELECT)$/.test(t.tagName) || (t instanceof HTMLInputElement && !NOT_TEXT.test(t.type)))

/** Opens the palette on Ctrl/⌘ K and the help on ?, and hands other single keys to `onKey` (not while typing). */
export function useStudioKeys(opts: { onPalette: () => void; onHelp: () => void; onKey?: (key: string, e: KeyboardEvent) => boolean | void }) {
  const ref = useRef(opts)
  useEffect(() => { ref.current = opts })
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); ref.current.onPalette(); return }
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      if (document.querySelector('[data-studio-dialog]')) return
      if (e.key === '?') { e.preventDefault(); ref.current.onHelp(); return }
      if (ref.current.onKey?.(e.key, e) === true) e.preventDefault()
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
}

function useDialog(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null)
  const back = useRef<HTMLElement | null>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) { back.current = document.activeElement as HTMLElement | null; d.showModal() }
    if (!open && d.open) { d.close(); back.current?.focus?.() }
  }, [open])
  useEffect(() => {
    const d = ref.current
    if (!d) return
    const c = () => onClose()
    d.addEventListener('close', c)
    return () => d.removeEventListener('close', c)
  }, [onClose])
  return ref
}

export function CommandPalette({ open, onClose, commands, title = 'Commands' }: { open: boolean; onClose: () => void; commands: Command[]; title?: string }) {
  const [q, setQ] = useState('')
  const [at, setAt] = useState(0)
  const listId = useId()
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return commands.filter((c) => words.every((w) => `${c.label} ${c.group}`.toLowerCase().includes(w))).slice(0, 40)
  }, [q, commands])
  const ref = useDialog(open, useCallback(() => { setQ(''); setAt(0); onClose() }, [onClose]))
  const run = (c: Command | undefined) => { if (!c) return; setQ(''); setAt(0); onClose(); setTimeout(c.run, 0) }
  return (
    <dialog ref={ref} className="sd-cmdk" aria-label={title} data-studio-dialog={open ? '' : undefined}>
      <input
        type="text" role="combobox" aria-expanded="true" aria-controls={listId} aria-activedescendant={shown[at] ? `${listId}-${at}` : undefined}
        aria-label="Search commands" placeholder="Type a command…" value={q}
        onChange={(e) => { setQ(e.target.value); setAt(0) }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, shown.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, 0)) }
          else if (e.key === 'Enter') { e.preventDefault(); run(shown[at]) }
        }}
      />
      <ul id={listId} role="listbox" aria-label={title}>
        {shown.map((c, i) => {
          const head = i === 0 || shown[i - 1]!.group !== c.group ? c.group : null
          return (
            <li key={c.id} id={`${listId}-${i}`} role="option" aria-selected={i === at} className={i === at ? 'on' : ''} onMouseMove={() => setAt(i)} onClick={() => run(c)}>
              {head && <span className="sd-cmdk-group" aria-hidden="true">{head}</span>}
              <span>{c.label}</span>{c.keys && <kbd>{c.keys}</kbd>}
            </li>
          )
        })}
        {!shown.length && <li className="muted small" role="option" aria-selected="false" aria-disabled="true">No matching command.</li>}
      </ul>
      <p className="sd-cmdk-foot muted small">↑ ↓ to choose, Enter to run, Esc to close</p>
    </dialog>
  )
}

export function ShortcutHelp({ open, onClose, shortcuts, title = 'Keyboard shortcuts' }: { open: boolean; onClose: () => void; shortcuts: Shortcut[]; title?: string }) {
  const ref = useDialog(open, onClose)
  return (
    <dialog ref={ref} className="sd-keys" aria-labelledby="sd-keys-h" data-studio-dialog={open ? '' : undefined}>
      <h2 id="sd-keys-h">{title}</h2>
      <table>
        <tbody>{shortcuts.map((s) => <tr key={s.keys}><th scope="row"><kbd>{s.keys}</kbd></th><td>{s.does}</td></tr>)}</tbody>
      </table>
      <form method="dialog"><button className="btn sm">Close</button></form>
    </dialog>
  )
}
