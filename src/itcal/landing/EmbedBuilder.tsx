'use client'

import { useMemo, useState } from 'react'
import { track } from '@/lib/track'
import { WIDGET_DEFAULTS, WIDGET_KINDS, widgetHeight, widgetQuery, type WidgetOptions } from '../widget'
import { KIND_LABEL, type Category, type EventKind } from '../model'

type Props = { site: string; categories: { id: Category; name: string }[]; products: { id: string; name: string }[] }

/** Builds the iframe snippet for the "upcoming deadlines" widget, with a live preview. Measures copies only. */
export default function EmbedBuilder({ site, categories, products }: Props) {
  const [o, setO] = useState<WidgetOptions>(WIDGET_DEFAULTS)
  const [theme, setTheme] = useState<'light' | 'dark'>('light')
  const [copied, setCopied] = useState(false)
  const src = `${site}/embed/it-calendar?${widgetQuery(o, theme)}`
  const snippet = useMemo(() => `<iframe src="${src}" title="Upcoming IT deadlines" width="100%" height="${widgetHeight(o.n)}" style="border:0;max-width:640px" loading="lazy"></iframe>`, [src, o.n])
  const set = (p: Partial<WidgetOptions>) => { setO((x) => ({ ...x, ...p })); setCopied(false) }
  const toggleKind = (k: EventKind) => set({ kinds: o.kinds.includes(k) ? (o.kinds.length > 1 ? o.kinds.filter((x) => x !== k) : o.kinds) : [...o.kinds, k] })
  const copy = async () => {
    try { await navigator.clipboard.writeText(snippet); setCopied(true) } catch { setCopied(false) }
    track('itcal_embed_copied', { kinds: o.kinds.join(','), filtered: o.products.length ? 'products' : o.categories.length ? 'category' : 'none' })
  }
  return (
    <div className="itcal-embed-builder">
      <div className="itcal-embed-form">
        <label>Category
          <select value={o.categories[0] ?? ''} onChange={(e) => set({ categories: e.target.value ? [e.target.value as Category] : [] })}>
            <option value="">All categories</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        <label>Products (optional; Ctrl or ⌘ to pick several)
          <select multiple size={5} value={o.products} onChange={(e) => set({ products: [...e.target.selectedOptions].map((x) => x.value).slice(0, 20) })}>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <fieldset>
          <legend>Kinds of date</legend>
          {WIDGET_KINDS.map((k) => <label key={k} className="inline"><input type="checkbox" checked={o.kinds.includes(k)} onChange={() => toggleKind(k)} /> {KIND_LABEL[k]}</label>)}
        </fieldset>
        <div className="itcal-embed-row">
          <label>Show <input type="number" min={1} max={20} value={o.n} onChange={(e) => set({ n: Math.min(20, Math.max(1, Number(e.target.value) || 1)) })} /> dates</label>
          <label>within <input type="number" min={7} max={1830} value={o.days} onChange={(e) => set({ days: Math.min(1830, Math.max(7, Number(e.target.value) || 365)) })} /> days</label>
        </div>
        <div className="itcal-embed-row">
          <label className="inline"><input type="checkbox" checked={o.expected} onChange={(e) => set({ expected: e.target.checked })} /> Include unconfirmed dates</label>
          <label>Theme <select value={theme} onChange={(e) => { setTheme(e.target.value as 'light' | 'dark'); setCopied(false) }}><option value="light">Light</option><option value="dark">Dark</option></select></label>
        </div>
        <label>Code to paste into your page
          <textarea readOnly rows={4} value={snippet} onFocus={(e) => e.currentTarget.select()} />
        </label>
        <button type="button" className="btn" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
      </div>
      <iframe className="itcal-embed-preview" src={src} title="Preview of the widget" height={widgetHeight(o.n)} loading="lazy" />
    </div>
  )
}
