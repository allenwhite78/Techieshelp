'use client'
import Link from '../../../components/Link'
import { useEffect, useRef, useState } from 'react'
import { ITEM_TYPES, ITEM_TYPE_LABELS, itemPath, isItemType } from '@/lib/engage'
import { downloadText } from '@/apps/kit/download'
import { getToolkit, onStorageChange, setToolkit, storageOk, type SavedItem } from '@/components/engage/storage'

/** My toolkit: saved items grouped by type, reorderable (drag, or the ↑ ↓ buttons), removable, exportable. */
export default function Toolkit() {
  const [ok, setOk] = useState<boolean | null>(null)
  const [items, setItems] = useState<SavedItem[]>([])
  const [msg, setMsg] = useState('')
  const drag = useRef<string | null>(null)
  const file = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const yes = storageOk()
    setOk(yes)
    if (!yes) return
    const sync = () => setItems(getToolkit())
    sync()
    return onStorageChange(sync)
  }, [])

  if (ok === null) return null
  if (!ok) return <p className="muted">Your browser isn’t letting this site store anything, so My toolkit isn’t available here.</p>

  const save = (next: SavedItem[]) => {
    setItems(next)
    setToolkit(next)
  }
  const key = (s: SavedItem) => `${s.type}:${s.slug}`
  const move = (k: string, dir: -1 | 1) => {
    const i = items.findIndex((s) => key(s) === k)
    const group = items.filter((s) => s.type === items[i].type)
    const gi = group.findIndex((s) => key(s) === k)
    const target = group[gi + dir]
    if (!target) return
    const j = items.findIndex((s) => key(s) === key(target))
    const next = [...items]
    ;[next[i], next[j]] = [next[j], next[i]]
    save(next)
    setMsg(`Moved ${items[i].title} ${dir < 0 ? 'up' : 'down'}.`)
  }
  const dropOn = (k: string) => {
    const from = drag.current
    drag.current = null
    if (!from || from === k) return
    const a = items.find((s) => key(s) === from)!
    const b = items.find((s) => key(s) === k)!
    if (a.type !== b.type) return
    const next = items.filter((s) => key(s) !== from)
    next.splice(next.findIndex((s) => key(s) === k), 0, a)
    save(next)
  }
  const remove = (k: string) => {
    const it = items.find((s) => key(s) === k)
    save(items.filter((s) => key(s) !== k))
    setMsg(`Removed ${it?.title ?? 'item'}.`)
  }
  const doExport = () => downloadText('techieshelp-toolkit.json', JSON.stringify({ version: 1, items }, null, 2), 'application/json')
  const doImport = async (f: File | undefined) => {
    if (!f) return
    try {
      const data = JSON.parse(await f.text()) as { items?: unknown[] }
      const incoming = (Array.isArray(data.items) ? data.items : []).filter(
        (x): x is SavedItem => Boolean(x) && isItemType((x as SavedItem).type) && /^[a-z0-9-]+$/.test(String((x as SavedItem).slug)) && typeof (x as SavedItem).title === 'string',
      ).map((x) => ({ type: x.type, slug: x.slug, title: x.title.slice(0, 200), id: `${x.type}:${x.slug}`, savedAt: Number(x.savedAt) || Date.now() }))
      const have = new Set(items.map(key))
      const added = incoming.filter((x) => !have.has(key(x)))
      save([...items, ...added])
      setMsg(`Imported ${added.length} item${added.length === 1 ? '' : 's'}.`)
    } catch {
      setMsg('That file isn’t a toolkit export.')
    } finally {
      if (file.current) file.current.value = ''
    }
  }

  return (
    <div className="toolkit">
      <div className="toolkit-actions">
        <button type="button" className="btn ghost sm" onClick={doExport} disabled={!items.length}>Export as JSON</button>
        <label className="btn ghost sm">
          Import JSON
          <input ref={file} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => doImport(e.target.files?.[0])} />
        </label>
      </div>
      <p className="sr-only" role="status" aria-live="polite">{msg}</p>
      {!items.length ? (
        <p className="muted">Nothing saved yet. Use ☆ Save on any tool, walkthrough, template, cheat sheet or article to keep it here. <Link href="/apps">Browse the tools →</Link></p>
      ) : (
        ITEM_TYPES.filter((t) => items.some((s) => s.type === t)).map((t) => (
          <section key={t} aria-labelledby={`tk-${t}`}>
            <h2 className="sub" id={`tk-${t}`}>{ITEM_TYPE_LABELS[t]}</h2>
            <ul className="toolkit-list">
              {items.filter((s) => s.type === t).map((s, i, arr) => (
                <li key={key(s)} draggable onDragStart={() => (drag.current = key(s))} onDragOver={(e) => e.preventDefault()} onDrop={() => dropOn(key(s))}>
                  <span className="tk-grip" aria-hidden="true">⋮⋮</span>
                  <Link href={itemPath(s.type, s.slug)}>{s.title}</Link>
                  <span className="tk-btns">
                    <button type="button" className="uv-skip" disabled={i === 0} onClick={() => move(key(s), -1)} aria-label={`Move ${s.title} up`}>↑</button>
                    <button type="button" className="uv-skip" disabled={i === arr.length - 1} onClick={() => move(key(s), 1)} aria-label={`Move ${s.title} down`}>↓</button>
                    <button type="button" className="uv-skip" onClick={() => remove(key(s))} aria-label={`Remove ${s.title}`}>Remove</button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}
