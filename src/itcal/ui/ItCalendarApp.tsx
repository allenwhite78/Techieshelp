'use client'

import SiteLinks from '@/studio/platform/SiteLinks'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from '@/components/Link'
import { track } from '@/lib/track'
import { requestPersistence } from '@/studio/platform/safeguards'
import { CATEGORIES, CERTAINTY_LABEL, KIND_LABEL, MILESTONE_LABEL, type CalendarData, type Category, type EventKind, type ItEvent, type ProductInfo } from '../model'
import {
  DEFAULT_FILTERS, HORIZON_LABEL, SAMPLE_STACK, deadlineFor, expandStack, riskSummary, stackIcsEvents, timelineRows, displayDate, eventTitle, exportSettings, filterEvents, groupEvents, horizonOf, inStack, isoDay, monthGrid, newId,
  parseImport, productStrip, readSettingsFile, relative, urgency, type Filters, type GroupBy, type ImportResult, type SavedView, type Settings, type Stack, type ViewName, undatedProducts,
} from '../logic'
import { clearAll, deleteCustom, deleteNote, deleteStack, deleteView, getMeta, getPrefs, isPersistent, listCustom, listNotes, listStacks, listViews, saveCustom, saveNote, saveStack, saveView, setMeta, setPrefs, type Prefs } from './store'
import { buildIcs } from '@/lib/ics'
import { EXPORTS, runExport, type ExportType } from '../export/run'
import { lifecyclePageFor } from '../lifecycle'
import type { ExportContext } from '../export/content'
import Timeline from './Timeline'
import { Countdowns, HeatStrip, NoteEditor, OwnDatesPanel, LifecycleNoteText, ProductView, StatusBadge, TableView, UndatedProducts } from './Register'
import { countdowns, customIdOf, customToEvents, heatStrip, isEmptyNote, itemKey, itemKeyOf, readShareHash, shareHash, type CustomEvent, type ItemNote, type Status } from '../register'
import RiskSummary from './RiskSummary'
import './itcal.css'

type Data = CalendarData & { revision?: string; pending?: number; attribution?: string }

const DEADLINE_LABEL = { mainstream: 'end of mainstream support', support: 'end of support', paid: 'end of paid updates' } as const

/** One item per product version in a list of dates (recurring dates left out). */
function uniqueItems(events: ItEvent[]): { product: string; cycle?: string }[] {
  const seen = new Map<string, { product: string; cycle?: string }>()
  for (const e of events) if (e.kind !== 'recurring') { const k = `${e.product}/${e.cycle ?? ''}`; if (!seen.has(k)) seen.set(k, { product: e.product, ...(e.cycle ? { cycle: e.cycle } : {}) }) }
  return [...seen.values()]
}

const VIEW_LABEL: Record<ViewName, string> = { list: 'List', month: 'Month', timeline: 'Timeline', table: 'Table' }

/** Swap views with the View Transitions API where the browser has it, unless the reader prefers less motion. */
function withTransition(fn: () => void) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown }
  if (d.startViewTransition && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) d.startViewTransition(fn)
  else fn()
}

const KIND_SHAPE: Record<EventKind, string> = { ends: '■', arrives: '▲', changes: '◆', recurring: '●', own: '★' }
const PAGE = 120

/**
 * The IT Calendar studio (build-handoff-it-calendar-studio.md, K2): a shared filter bar, "my stack" with a catalogue
 * and import, saved views, the horizon list, the month grid and a detail panel. Data is the static
 * /data/it-calendar/events.json; everything the reader sets is kept in this browser (store.ts) and never sent.
 */
export default function ItCalendarApp() {
  const [data, setData] = useState<Data | null>(null)
  const [loadError, setLoadError] = useState('')
  const [stacks, setStacks] = useState<Stack[]>([])
  const [views, setViews] = useState<SavedView[]>([])
  const [prefs, setPrefsState] = useState<Prefs | null>(null)
  const [view, setView] = useState<ViewName>('list')
  const [month, setMonth] = useState<{ y: number; m: number } | null>(null)
  const [selected, setSelected] = useState<ItEvent | null>(null)
  const [panel, setPanel] = useState<'stack' | 'views' | 'settings' | 'own' | null>(null)
  const [custom, setCustom] = useState<CustomEvent[]>([])
  const [notes, setNotes] = useState<Map<string, ItemNote>>(new Map())
  const [editingOwn, setEditingOwn] = useState<CustomEvent | undefined>()
  const [productView, setProductView] = useState<string | null>(null)
  const [memoryOnly, setMemoryOnly] = useState(false)
  const [status, setStatus] = useState('')
  const [shown, setShown] = useState<Record<string, number>>({})
  const [today, setToday] = useState<string | null>(null)

  // Load data and the reader's own state.
  useEffect(() => {
    let live = true
    fetch('/data/it-calendar/events.json')
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Data) => { if (live) setData(d) })
      .catch(() => { if (live) setLoadError('The calendar data didn’t load. Check your connection and reload the page.') })
    void (async () => {
      const [s, v, p, persistentNow, c, n] = await Promise.all([listStacks(), listViews(), getPrefs(), isPersistent(), listCustom(), listNotes()])
      if (!live) return
      setCustom(c); setNotes(new Map(n.map((x) => [x.key, x])))
      // A share link (#v=…) carries view settings only: apply them, then tidy the address.
      const shared = readShareHash(window.location.hash)
      if (shared) {
        p.filters = { ...shared.filters }
        p.settings = { ...p.settings, groupBy: shared.groupBy }
        setView(shared.view)
        window.history.replaceState(null, '', window.location.pathname + window.location.search)
      }
      const wanted = new URLSearchParams(window.location.search).get('stack')
      const active = (wanted && s.some((x) => x.id === wanted) ? wanted : p.activeStack) ?? s[0]?.id
      setStacks(s); setViews(v); setPrefsState({ ...p, activeStack: active }); setMemoryOnly(!persistentNow)
      const t = isoDay(new Date())
      setToday(t)
      setMonth({ y: Number(t.slice(0, 4)), m: Number(t.slice(5, 7)) - 1 })
      // The return-visit measure (handoff §9): once a day, only when a stack already exists. Action name only.
      if (s.length) {
        const last = await getMeta<string>('lastVisitDay')
        if (last && last !== t) track('itcal_return_with_stack')
        await setMeta('lastVisitDay', t)
      }
    })()
    return () => { live = false }
  }, [])

  const products = useMemo(() => new Map((data?.products ?? []).map((p) => [p.id, p])), [data])
  const stack = stacks.find((s) => s.id === prefs?.activeStack)
  const settings = prefs?.settings
  const filters = prefs?.filters ?? DEFAULT_FILTERS

  const updatePrefs = useCallback((patch: Partial<Prefs>) => {
    setPrefsState((p) => {
      if (!p) return p
      const next = { ...p, ...patch }
      void setPrefs(next)
      return next
    })
  }, [])
  const setFilters = (f: Partial<Filters>) => updatePrefs({ filters: { ...filters, ...f } })
  const setSettings = (s: Partial<Settings>) => settings && updatePrefs({ settings: { ...settings, ...s } })
  const noteChange = () => updatePrefs({ changesSinceBackup: (prefs?.changesSinceBackup ?? 0) + 1 })

  // Our dates plus your own (handoff §5), so every view, filter and export treats them the same.
  const allEvents = useMemo(() => (data && today ? [...data.events, ...customToEvents(custom, today)].sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id)) : []), [data, custom, today])
  const visible = useMemo(() => (today ? filterEvents(allEvents, filters, stack, today, products) : []), [allEvents, filters, stack, today, products])
  const undated = useMemo(() => undatedProducts(data?.products ?? [], filters, stack), [data, filters, stack])
  const statusOf = useCallback((e: ItEvent): Status | undefined => notes.get(itemKey(e))?.status, [notes])
  const heat = useMemo(() => (today ? heatStrip(visible, today) : null), [visible, today])
  const changeView = (v: ViewName) => withTransition(() => setView(v))

  // Risk horizon and timeline rows for the active stack (handoff §6.3, §6.4).
  const stackItems = useMemo(() => (data && stack && today ? expandStack(stack, products, data.events, today) : []), [data, stack, products, today])
  const risk = useMemo(() => (data && today && settings && stackItems.length ? riskSummary(stackItems, data.events, today, settings.deadline) : null), [data, today, settings, stackItems])
  const nextUp = useMemo(() => {
    if (!data || !today || !settings || !stackItems.length) return []
    const own = customToEvents(custom, today, 1)
    return countdowns([...stackItems.map((i) => deadlineFor(i, data.events, settings.deadline)).filter((e): e is ItEvent => Boolean(e)), ...own], today, 4)
  }, [data, today, settings, stackItems, custom])
  const rows = useMemo(() => {
    if (!data || view !== 'timeline') return []
    if (stackItems.length) return timelineRows(stackItems, products, data.events)
    // No stack: the products in the current filtered list, one row per version.
    return timelineRows(uniqueItems(visible), products, data.events, 60)
  }, [data, view, stackItems, visible, products])

  // Exports (handoff §7): whatever is on screen, built in the browser; libraries load only when one is chosen.
  const [exporting, setExporting] = useState<ExportType | null>(null)
  const exportContext = (): ExportContext | null => {
    if (!data || !today || !settings) return null
    const parts = [
      filters.kinds.length ? filters.kinds.map((k) => KIND_LABEL[k]).join(', ') : 'All kinds',
      filters.categories.length ? `${filters.categories.length} categor${filters.categories.length === 1 ? 'y' : 'ies'}` : 'all categories',
      filters.showExpected ? 'including expected dates' : 'confirmed and announced dates',
      filters.stackOnly && stack ? `only ${stack.name || 'this stack'}` : '',
      filters.q ? `matching “${filters.q}”` : '',
      filters.showPast ? 'including past dates' : 'from today',
    ].filter(Boolean)
    return {
      title: stack?.name || 'All products', events: visible, products, today, deadlineLabel: DEADLINE_LABEL[settings.deadline], filters: parts.join(', '), risk,
      register: stack ? stackItems.map((item) => ({ item, e: deadlineFor(item, data.events, settings.deadline), note: notes.get(itemKeyOf(item)) })) : undefined,
      notes,
    }
  }
  const doExport = async (type: ExportType) => {
    const ctx = exportContext()
    if (!ctx || !data) return
    setExporting(type)
    setStatus(`Building your ${EXPORTS.find((x) => x.type === type)?.label ?? 'export'}…`)
    try {
      const tlRows = stackItems.length ? timelineRows(stackItems, products, data.events) : timelineRows(uniqueItems(visible), products, data.events, 60)
      await runExport(type, ctx, tlRows)
      setStatus(type === 'pdf' ? 'The report opened in a new tab: choose “Save as PDF” as the printer.' : 'Export downloaded.')
    } catch {
      setStatus('That export didn’t work. Try again, or choose another format.')
    } finally {
      setExporting(null)
    }
  }

  const downloadIcs = () => {
    if (!data || !stack || !today || !settings) return
    const lead = stack.leadDays ?? settings.leadDays
    const own = customToEvents(custom, today, 3).filter((e) => e.date >= today).map((e) => ({ uid: `${e.id.replace(/[^a-z0-9.-]+/gi, '-')}@techieshelp.com`, title: e.title ?? 'Your date', date: e.date, description: e.notes ?? 'Your own date, from the Techies Help IT Calendar.', url: 'https://techieshelp.com/studio/it-calendar', reminders: [...new Set([lead, 30])].filter((d) => d > 0).map((daysBefore) => ({ daysBefore })) }))
    const ics = buildIcs([...stackIcsEvents(stackItems, data.events, products, today, lead), ...own], { calendarName: `IT Calendar: ${stack.name || 'My stack'}`, now: new Date() })
    const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `${(stack.name || 'my-stack').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-stack'}.ics`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    track('itcal_ics_downloaded')
    setStatus('Calendar file downloaded. Open it to add your stack’s dates, with reminders, to Outlook, Google or Apple Calendar. It’s a one-off copy: download again after you change the stack.')
  }

  const upsertStack = async (s: Stack) => {
    const isNew = !stacks.some((x) => x.id === s.id)
    await saveStack(s)
    setStacks((list) => [...list.filter((x) => x.id !== s.id), s].sort((a, b) => a.name.localeCompare(b.name)))
    updatePrefs({ activeStack: s.id })
    noteChange()
    if (isNew) { track('itcal_stack_created'); void requestPersistence() }
  }
  const startSample = () => {
    const now = new Date().toISOString()
    void upsertStack({ id: newId(), name: 'Contoso sample stack', items: SAMPLE_STACK.filter((i) => products.has(i.product)), createdAt: now, updatedAt: now })
    setFilters({ stackOnly: true })
  }
  // The landing page's "Try it with a sample stack" link (?sample=1): load the sample once, only with no stacks yet.
  const sampleDone = useRef(false)
  useEffect(() => {
    if (sampleDone.current || !data || !prefs) return
    const params = new URLSearchParams(window.location.search)
    if (params.get('sample') !== '1') return
    sampleDone.current = true
    params.delete('sample')
    window.history.replaceState(null, '', `${window.location.pathname}${params.size ? `?${params}` : ''}`)
    queueMicrotask(() => { if (!stacks.length) startSample(); else setFilters({ stackOnly: true }) })
  })
  /** A product with no dates has no event to add it from, so its own button adds it whole. */
  const addProduct = (product: string) => {
    const now = new Date().toISOString()
    const base: Stack = stack ?? { id: newId(), name: 'My stack', items: [], createdAt: now, updatedAt: now }
    if (!base.items.some((i) => i.product === product)) void upsertStack({ ...base, items: [...base.items, { product }], updatedAt: now })
  }
  const toggleInStack = (e: ItEvent) => {
    const now = new Date().toISOString()
    const base: Stack = stack ?? { id: newId(), name: 'My stack', items: [], createdAt: now, updatedAt: now }
    const has = base.items.some((i) => i.product === e.product && (i.cycle ?? '') === (e.cycle ?? ''))
    const items = has ? base.items.filter((i) => !(i.product === e.product && (i.cycle ?? '') === (e.cycle ?? ''))) : [...base.items, { product: e.product, ...(e.cycle ? { cycle: e.cycle } : {}) }]
    void upsertStack({ ...base, items, updatedAt: now })
  }

  const download = () => {
    if (!settings) return
    const file = exportSettings(stacks, views, settings, prefs?.activeStack, new Date(), { custom, notes: [...notes.values()] })
    const url = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = `it-calendar-settings-${isoDay(new Date())}.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1500)
    updatePrefs({ lastBackupAt: new Date().toISOString(), changesSinceBackup: 0 })
    track('itcal_settings_exported')
    setStatus('Settings downloaded. Keep the file somewhere safe, or open it on another device with “Import settings”.')
  }
  const importFile = useRef<HTMLInputElement>(null)
  const onImport = async (f: File) => {
    const r = readSettingsFile(await f.text())
    if (!r.file) { setStatus(r.error ?? 'That file couldn’t be read.'); return }
    for (const s of r.file.stacks) await saveStack(s)
    for (const v of r.file.views) await saveView(v)
    for (const c of r.file.custom ?? []) await saveCustom(c)
    for (const n of r.file.notes ?? []) await saveNote(n)
    setStacks(await listStacks()); setViews(await listViews()); setCustom(await listCustom()); setNotes(new Map((await listNotes()).map((x) => [x.key, x])))
    updatePrefs({ settings: r.file.settings, activeStack: r.file.activeStack ?? r.file.stacks[0]?.id })
    setStatus(`Imported ${r.file.stacks.length} stack${r.file.stacks.length === 1 ? '' : 's'} and ${r.file.views.length} saved view${r.file.views.length === 1 ? '' : 's'}.`)
  }
  const clearEverything = async () => {
    if (!confirm('Delete every stack, saved view, your own dates, notes and settings for the IT Calendar from this browser? This can’t be undone. Download your settings first if you might want them back.')) return
    await clearAll()
    setStacks([]); setViews([]); setCustom([]); setNotes(new Map()); setPrefsState(await getPrefs()); setSelected(null)
    setStatus('All IT Calendar data has been deleted from this browser.')
  }

  const saveOwn = async (c: CustomEvent) => {
    const isNew = !custom.some((x) => x.id === c.id)
    await saveCustom(c)
    setCustom(await listCustom())
    setEditingOwn(undefined)
    noteChange()
    if (isNew) { track('itcal_own_date_added'); void requestPersistence() }
    setStatus(`“${c.title}” ${isNew ? 'added' : 'saved'}.`)
  }
  const removeOwn = async (id: string) => {
    await deleteCustom(id)
    await deleteNote(`own/${id}`)
    setCustom(await listCustom())
    if (selected && customIdOf(selected) === id) setSelected(null)
    noteChange()
  }
  const saveItemNote = async (n: ItemNote) => {
    if (isEmptyNote(n)) await deleteNote(n.key)
    else await saveNote(n)
    setNotes((m) => { const next = new Map(m); if (isEmptyNote(n)) next.delete(n.key); else next.set(n.key, n); return next })
    noteChange()
  }
  const copyShareLink = async () => {
    const url = `${window.location.origin}${window.location.pathname}${shareHash({ filters, view, groupBy: settings?.groupBy ?? 'horizon' })}`
    try { await navigator.clipboard.writeText(url); setStatus('Link copied. It shares your filters and view only: not your stack, notes or own dates.') }
    catch { setStatus(`Copy this link: ${url}`) }
    track('itcal_share_link')
  }
  const pickHeat = (cat: Category, m: string) => {
    setFilters({ categories: [cat] })
    setMonth({ y: Number(m.slice(0, 4)), m: Number(m.slice(5, 7)) - 1 })
    changeView('month')
  }

  const backupDue = (prefs?.changesSinceBackup ?? 0) >= 5

  if (loadError) return <div className="ic-app"><p className="sd-banner" role="alert">{loadError}</p></div>
  if (!data || !prefs || !settings || !today || !month) return <div className="ic-app" aria-busy="true"><p className="ic-loading">Loading the IT Calendar…</p></div>

  return (
    <div className={`ic-app density-${settings.density}`}>
      <header className="sd-bar ic-bar">
        <SiteLinks />
        <span className="sd-name">IT Calendar</span>
        <label className="ic-stack-pick">
          <span className="sr-only">Stack</span>
          <select value={stack?.id ?? ''} onChange={(e) => updatePrefs({ activeStack: e.target.value || undefined })}>
            {!stacks.length && <option value="">No stack yet</option>}
            {stacks.map((s) => <option key={s.id} value={s.id}>{s.name || 'Untitled stack'} ({s.items.length})</option>)}
          </select>
        </label>
        <button type="button" className="btn ghost sm" onClick={() => setPanel(panel === 'stack' ? null : 'stack')} aria-expanded={panel === 'stack'}>{stack ? 'Edit stack' : 'Build my stack'}</button>
        <button type="button" className="btn ghost sm" onClick={() => setPanel(panel === 'views' ? null : 'views')} aria-expanded={panel === 'views'}>Saved views{views.length ? ` (${views.length})` : ''}</button>
        <button type="button" className="btn ghost sm" onClick={() => { setEditingOwn(undefined); setPanel(panel === 'own' ? null : 'own') }} aria-expanded={panel === 'own'}>Your own dates{custom.length ? ` (${custom.length})` : ''}</button>
        <span className="sd-spacer" />
        <details className="ic-more ic-export">
          <summary className="btn primary sm">Export</summary>
          <div className="ic-more-menu" role="menu" aria-label="Export what you’re looking at">
            <p className="muted small ic-export-note">Exports the {visible.length} date{visible.length === 1 ? '' : 's'} in view{stack ? `, for ${stack.name || 'this stack'}` : ''}. Built in your browser.</p>
            {EXPORTS.map((x) => (
              <button key={x.type} type="button" role="menuitem" className="btn ghost sm ic-export-item" disabled={!!exporting || !visible.length} onClick={(e) => { (e.currentTarget.closest('details') as HTMLDetailsElement).open = false; void doExport(x.type) }}>
                <b>{x.label}</b><span className="muted small">{x.hint}</span>
              </button>
            ))}
          </div>
        </details>
        <details className="ic-more">
          <summary className="btn ghost sm">More</summary>
          <div className="ic-more-menu">
            <button type="button" className="btn ghost sm" onClick={(e) => { setPanel('settings'); (e.currentTarget.closest('details') as HTMLDetailsElement).open = false }}>Settings</button>
            <button type="button" className="btn ghost sm" onClick={(e) => { void copyShareLink(); (e.currentTarget.closest('details') as HTMLDetailsElement).open = false }}>Copy a link to this view</button>
            {stack && <button type="button" className="btn ghost sm" onClick={(e) => { downloadIcs(); (e.currentTarget.closest('details') as HTMLDetailsElement).open = false }}>Add my stack to my calendar (.ics)</button>}
            <Link href="/apps/it-deadline-calendar#feeds" className="btn ghost sm">Subscribe to a public feed</Link>
            <button type="button" className="btn ghost sm" onClick={(e) => { download(); (e.currentTarget.closest('details') as HTMLDetailsElement).open = false }}>Download settings</button>
            <button type="button" className="btn ghost sm" onClick={(e) => { importFile.current?.click(); (e.currentTarget.closest('details') as HTMLDetailsElement).open = false }}>Import settings</button>
            <Link href="/studio/projects" className="btn ghost sm">All projects</Link>
          </div>
        </details>
        <input ref={importFile} type="file" accept=".json,application/json" hidden onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void onImport(f) }} />
      </header>

      <p className="ic-privacy">Your stacks, views, own dates and notes stay in this browser. Nothing is uploaded.</p>
      {memoryOnly && <p className="sd-banner" role="alert">This browser isn’t letting us save, so your stack only lasts until you close this tab. Use “Download settings” to keep it.</p>}
      {backupDue && !memoryOnly && <p className="sd-banner" role="status">You’ve made several changes since your last backup. <button type="button" className="linkish" onClick={download}>Download your settings</button> so a cleared browser doesn’t lose them.</p>}
      {status && <p className="ic-status" role="status">{status} <button type="button" className="linkish" onClick={() => setStatus('')}>Dismiss</button></p>}

      {panel === 'stack' && <StackPanel data={data} stacks={stacks} stack={stack} onSave={upsertStack} onDelete={async (id) => { await deleteStack(id); const s = await listStacks(); setStacks(s); updatePrefs({ activeStack: s[0]?.id }) }} onClose={() => setPanel(null)} onSample={startSample} />}
      {panel === 'views' && (
        <ViewsPanel
          views={views}
          onApply={(v) => { updatePrefs({ filters: v.filters, settings: { ...settings, groupBy: v.groupBy } }); changeView(v.view); setPanel(null) }}
          onSave={async (name) => { const v: SavedView = { id: newId(), name, filters, view, groupBy: settings.groupBy, createdAt: new Date().toISOString() }; await saveView(v); setViews(await listViews()); noteChange(); track('itcal_view_saved') }}
          onDelete={async (id) => { await deleteView(id); setViews(await listViews()) }}
          onClose={() => setPanel(null)}
        />
      )}
      {panel === 'own' && <OwnDatesPanel key={editingOwn?.id ?? 'new'} list={custom} editing={editingOwn} today={today} onSave={(c) => void saveOwn(c)} onDelete={(id) => void removeOwn(id)} onClose={() => setPanel(null)} />}
      {panel === 'settings' && <SettingsPanel settings={settings} onChange={setSettings} onClear={clearEverything} onClose={() => setPanel(null)} />}

      <FilterBar filters={filters} setFilters={setFilters} hasStack={Boolean(stack?.items.length)} view={view} setView={changeView} groupBy={settings.groupBy} setGroupBy={(g) => setSettings({ groupBy: g })} count={visible.length} />

      {!stacks.length && (
        <section className="ic-welcome" aria-label="Get started">
          <p><strong>See what’s ending, arriving and changing for the products you run.</strong> {data.products.length} products and {data.events.length.toLocaleString('en-GB')} dates, each with its source.</p>
          <p><button type="button" className="btn primary sm" onClick={startSample}>Try a sample stack</button> <button type="button" className="btn ghost sm" onClick={() => setPanel('stack')}>Build my stack</button></p>
        </section>
      )}

      <Countdowns items={nextUp} products={products} onSelect={setSelected} />
      {risk && <RiskSummary risk={risk} products={products} onSelect={setSelected} />}
      {heat && view !== 'timeline' && <HeatStrip heat={heat} onPick={pickHeat} />}
      {productView && <ProductView product={productView} info={products.get(productView)} events={data.events} today={today} onSelect={setSelected} onClose={() => setProductView(null)} />}

      <div className="ic-main">
        <section className="ic-view" aria-label={view === 'list' ? 'Dates by horizon' : view === 'month' ? 'Month calendar' : view === 'table' ? 'Table of dates' : 'Lifecycle timeline'}>
          {view === 'table' ? (
            <TableView events={visible} products={products} today={today} statusOf={statusOf} onSelect={setSelected} selected={selected?.id} />
          ) : view === 'timeline' ? (
            <>
              {!stackItems.length && rows.length > 0 && <p className="muted small">Showing the first {rows.length} versions in your filtered list. Build a stack to see just yours.</p>}
              <Timeline rows={rows} today={today} onSelect={setSelected} selectedId={selected?.id} />
            </>
          ) : view === 'list' ? (
            <HorizonList events={visible} groupBy={settings.groupBy} today={today} products={products} stack={stack} leadDays={stack?.leadDays ?? settings.leadDays} shown={shown} setShown={setShown} onSelect={setSelected} selected={selected?.id} statusOf={statusOf} />
          ) : (
            <MonthView events={visible} month={month} setMonth={setMonth} weekStart={settings.weekStart} today={today} products={products} stack={stack} onSelect={setSelected} />
          )}
          <UndatedProducts {...undated} inStack={(id) => Boolean(stack?.items.some((i) => i.product === id))} onAdd={addProduct} />
        </section>
        {selected && selected.kind === 'own' && (
          <OwnDetail
            e={selected}
            today={today}
            note={notes.get(itemKey(selected))}
            onSaveNote={(n) => void saveItemNote(n)}
            onEdit={() => { setEditingOwn(custom.find((c) => c.id === customIdOf(selected))); setPanel('own') }}
            onClose={() => setSelected(null)}
          />
        )}
        {selected && selected.kind !== 'own' && (
          <DetailPanel
            e={selected}
            data={data}
            products={products}
            today={today}
            inMyStack={inStack(selected, stack)}
            stackName={stack?.name}
            deadline={settings.deadline}
            onToggleStack={() => toggleInStack(selected)}
            note={notes.get(itemKey(selected))}
            onSaveNote={(n) => void saveItemNote(n)}
            onProductView={() => setProductView(selected.product)}
            onSelect={setSelected}
            onClose={() => setSelected(null)}
          />
        )}
      </div>

      <footer className="ic-foot">
        <p>Dates from vendors’ own pages, checked by Techies Help, and from <a href="https://endoflife.date" rel="noopener">endoflife.date</a> (MIT licence). Confirmed: on the vendor’s or regulator’s page. Announced: said, no page yet. Expected: a pattern only, hidden unless you show it.</p>
      </footer>
    </div>
  )
}

// ---------- filter bar ----------

function FilterBar({ filters, setFilters, hasStack, view, setView, groupBy, setGroupBy, count }: { filters: Filters; setFilters: (f: Partial<Filters>) => void; hasStack: boolean; view: ViewName; setView: (v: ViewName) => void; groupBy: GroupBy; setGroupBy: (g: GroupBy) => void; count: number }) {
  const [cats, setCats] = useState(false)
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v])
  return (
    <div className="ic-filters" role="search">
      <div className="ic-filter-row">
        <label className="ic-search"><span className="sr-only">Search products</span><input type="search" placeholder="Search products, vendors, versions" value={filters.q} onChange={(e) => setFilters({ q: e.target.value })} /></label>
        <div className="sd-tabs" role="tablist" aria-label="View">
          {(['list', 'month', 'timeline', 'table'] as ViewName[]).map((v) => <button key={v} type="button" role="tab" aria-selected={view === v} className={`chip-btn${view === v ? ' on' : ''}`} onClick={() => setView(v)}>{VIEW_LABEL[v]}</button>)}
        </div>
        {view === 'list' && (
          <label className="ic-inline">Group by{' '}
            <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
              <option value="horizon">When</option><option value="vendor">Vendor</option><option value="category">Category</option>
            </select>
          </label>
        )}
        <span className="ic-count" aria-live="polite">{count.toLocaleString('en-GB')} date{count === 1 ? '' : 's'}</span>
      </div>
      <div className="ic-filter-row">
        {(Object.keys(KIND_LABEL) as EventKind[]).map((k) => (
          <button key={k} type="button" className={`chip-btn ic-kind-${k}${filters.kinds.includes(k) ? ' on' : ''}`} aria-pressed={filters.kinds.includes(k)} onClick={() => setFilters({ kinds: toggle(filters.kinds, k) })}><span aria-hidden="true">{KIND_SHAPE[k]}</span> {KIND_LABEL[k]}</button>
        ))}
        <button type="button" className={`chip-btn${filters.categories.length ? ' on' : ''}`} aria-expanded={cats} onClick={() => setCats(!cats)}>Categories{filters.categories.length ? ` (${filters.categories.length})` : ''} ▾</button>
        <label className="ic-inline"><input type="checkbox" checked={filters.stackOnly} disabled={!hasStack} onChange={(e) => setFilters({ stackOnly: e.target.checked })} /> My stack only</label>
        <label className="ic-inline"><input type="checkbox" checked={filters.showExpected} onChange={(e) => setFilters({ showExpected: e.target.checked })} /> Show expected</label>
        <label className="ic-inline"><input type="checkbox" checked={filters.showPast} onChange={(e) => setFilters({ showPast: e.target.checked })} /> Show past</label>
        {(filters.q || filters.kinds.length || filters.categories.length) ? <button type="button" className="linkish" onClick={() => setFilters({ q: '', kinds: [], categories: [] })}>Clear filters</button> : null}
      </div>
      {cats && (
        <div className="ic-cats" role="group" aria-label="Categories">
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <button key={c} type="button" className={`chip-btn${filters.categories.includes(c) ? ' on' : ''}`} aria-pressed={filters.categories.includes(c)} onClick={() => setFilters({ categories: toggle(filters.categories, c) })}>{CATEGORIES[c]}</button>
          ))}
        </div>
      )}
    </div>
  )
}

// ---------- list ----------

function EventRow({ e, today, products, stack, leadDays, onSelect, selected, status }: { e: ItEvent; today: string; products: Map<string, ProductInfo>; stack?: Stack; leadDays: number; onSelect: (e: ItEvent) => void; selected?: boolean; status?: Status }) {
  const mine = inStack(e, stack)
  const u = e.kind === 'ends' ? urgency(e, today, leadDays) : 'fine'
  return (
    <li className={`ic-row kind-${e.kind}${mine ? ' mine' : ''}${selected ? ' selected' : ''} urgency-${u}`}>
      <button type="button" onClick={() => onSelect(e)} aria-current={selected ? 'true' : undefined}>
        <span className="ic-date"><strong>{displayDate(e)}</strong><span className="muted small">{relative(e, today)}</span></span>
        <span className="ic-what">
          <span className="ic-title">{eventTitle(e, products)}</span>
          <span className="muted small"><span aria-hidden="true">{KIND_SHAPE[e.kind]} </span>{MILESTONE_LABEL[e.milestone]} · {e.vendor}</span>
        </span>
        <span className="ic-tags">
          {mine && <span className="ic-tag mine">In your stack</span>}
          <StatusBadge status={status} />
          {e.certainty !== 'confirmed' && <span className={`ic-tag ${e.certainty}`}>{CERTAINTY_LABEL[e.certainty]}</span>}
          {u === 'soon' && mine && <span className="ic-tag soon">Within 90 days</span>}
        </span>
      </button>
    </li>
  )
}

function HorizonList({ events, groupBy, today, products, stack, leadDays, shown, setShown, onSelect, selected, statusOf }: { events: ItEvent[]; groupBy: GroupBy; today: string; products: Map<string, ProductInfo>; stack?: Stack; leadDays: number; shown: Record<string, number>; setShown: (s: Record<string, number>) => void; onSelect: (e: ItEvent) => void; selected?: string; statusOf: (e: ItEvent) => Status | undefined }) {
  const groups = useMemo(() => groupEvents(events, groupBy, today), [events, groupBy, today])
  if (!events.length) return <p className="ic-empty">Nothing matches these filters. Try clearing them, or turn on “Show past” or “Show expected”.</p>
  return (
    <div className="ic-groups">
      {groups.map((g) => {
        const n = shown[g.key] ?? PAGE
        return (
          <section key={g.key} className="ic-group" aria-labelledby={`g-${g.key}`}>
            <h2 id={`g-${g.key}`}>{g.label} <span className="muted small">{g.events.length.toLocaleString('en-GB')}</span></h2>
            <ul className="ic-list">{g.events.slice(0, n).map((e) => <EventRow key={e.id} e={e} today={today} products={products} stack={stack} leadDays={leadDays} onSelect={onSelect} selected={selected === e.id} status={statusOf(e)} />)}</ul>
            {g.events.length > n && <button type="button" className="btn ghost sm" onClick={() => setShown({ ...shown, [g.key]: n + PAGE })}>Show {Math.min(PAGE, g.events.length - n)} more</button>}
          </section>
        )
      })}
    </div>
  )
}

// ---------- month ----------

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function MonthView({ events, month, setMonth, weekStart, today, products, stack, onSelect }: { events: ItEvent[]; month: { y: number; m: number }; setMonth: (m: { y: number; m: number }) => void; weekStart: 0 | 1; today: string; products: Map<string, ProductInfo>; stack?: Stack; onSelect: (e: ItEvent) => void }) {
  const { weeks, undated } = useMemo(() => monthGrid(month.y, month.m, events, weekStart), [events, month, weekStart])
  const step = (d: number) => { const t = new Date(Date.UTC(month.y, month.m + d, 1)); setMonth({ y: t.getUTCFullYear(), m: t.getUTCMonth() }) }
  const title = new Date(Date.UTC(month.y, month.m, 1)).toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  const days = Array.from({ length: 7 }, (_, i) => DOW[(i + weekStart) % 7]!)
  return (
    <div className="ic-month">
      <div className="ic-month-nav">
        <button type="button" className="btn ghost sm" onClick={() => step(-1)} aria-label="Previous month">‹</button>
        <h2>{title}</h2>
        <button type="button" className="btn ghost sm" onClick={() => step(1)} aria-label="Next month">›</button>
        <button type="button" className="btn ghost sm" onClick={() => setMonth({ y: Number(today.slice(0, 4)), m: Number(today.slice(5, 7)) - 1 })}>Today</button>
      </div>
      {undated.length > 0 && (
        <div className="ic-undated"><span className="muted small">Some time this month:</span> {undated.map((e) => <button key={e.id} type="button" className={`ic-chip kind-${e.kind}${inStack(e, stack) ? ' mine' : ''}`} onClick={() => onSelect(e)}>{eventTitle(e, products)}</button>)}</div>
      )}
      <table className="ic-grid">
        <thead><tr>{days.map((d) => <th key={d} scope="col">{d}</th>)}</tr></thead>
        <tbody>
          {weeks.map((w, i) => (
            <tr key={i}>
              {w.map((d) => {
                const mine = d.events.filter((e) => inStack(e, stack))
                const rest = d.events.filter((e) => !inStack(e, stack))
                const list = [...mine, ...rest]
                return (
                  <td key={d.date} className={`${d.inMonth ? '' : 'out'}${d.date === today ? ' today' : ''}`}>
                    <span className="ic-day">{Number(d.date.slice(8))}</span>
                    {list.slice(0, 3).map((e) => <button key={e.id} type="button" className={`ic-chip kind-${e.kind}${inStack(e, stack) ? ' mine' : ''}`} onClick={() => onSelect(e)} title={`${eventTitle(e, products)}: ${MILESTONE_LABEL[e.milestone]}`}><span aria-hidden="true">{KIND_SHAPE[e.kind]} </span>{eventTitle(e, products)}</button>)}
                    {list.length > 3 && <span className="muted small">+{list.length - 3} more</span>}
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">Each day shows items in your stack first. Switch to the list view, grouped by when, to see everything.</p>
    </div>
  )
}

// ---------- detail ----------

function DetailPanel({ e, data, products, today, inMyStack, stackName, deadline, onToggleStack, onSelect, onClose, note, onSaveNote, onProductView }: { e: ItEvent; data: Data; products: Map<string, ProductInfo>; today: string; inMyStack: boolean; stackName?: string; deadline: Settings['deadline']; onToggleStack: () => void; onSelect: (e: ItEvent) => void; onClose: () => void; note?: ItemNote; onSaveNote: (n: ItemNote) => void; onProductView: () => void }) {
  const p = products.get(e.product)
  const strip = useMemo(() => {
    const order = new Map((p?.cycles ?? []).map((c, i) => [c.id, i]))
    return productStrip(e.product, data.events).sort((a, b) => (order.get(a.cycle ?? '') ?? 999) - (order.get(b.cycle ?? '') ?? 999))
  }, [e.product, data.events, p])
  const dl = deadlineFor({ product: e.product, cycle: e.cycle }, data.events, deadline)
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.focus() }, [e.id])
  return (
    <aside className="ic-detail" aria-label="Details" tabIndex={-1} ref={ref} onKeyDown={(k) => { if (k.key === 'Escape') onClose() }}>
      <div className="ic-detail-head">
        <h2>{eventTitle(e, products)}</h2>
        <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close details">✕</button>
      </div>
      <p className="ic-detail-when"><span className={`ic-shape kind-${e.kind}`} aria-hidden="true">{KIND_SHAPE[e.kind]}</span> <strong>{MILESTONE_LABEL[e.milestone]}</strong>: {displayDate(e)} <span className="muted">({relative(e, today)}, {HORIZON_LABEL[horizonOf(e.date, today)].toLowerCase()})</span></p>
      <p className="small"><span className={`ic-tag ${e.certainty}`}>{CERTAINTY_LABEL[e.certainty]}</span> {e.certainty === 'confirmed' ? 'On the vendor’s or regulator’s own page.' : e.certainty === 'announced' ? 'The vendor has said so; there’s no page for it yet.' : 'Worked out from a pattern. Check before you plan around it.'}</p>
      {e.notes && <p>{e.notes}</p>}
      {dl && dl.id !== e.id && <p className="small">Your chosen deadline for this version: <button type="button" className="linkish" onClick={() => onSelect(dl)}>{MILESTONE_LABEL[dl.milestone]}, {displayDate(dl)}</button>.</p>}
      {p?.lifecycleNote && <p className="small"><LifecycleNoteText note={p.lifecycleNote} /></p>}
      {e.help && e.help.length > 0 && (
        <div><h3>Help from Techies Help</h3><ul>{e.help.map((h) => <li key={h.href}><Link href={h.href}>{h.label}</Link></li>)}</ul></div>
      )}
      <p><button type="button" className={`btn sm ${inMyStack ? 'ghost' : 'primary'}`} onClick={onToggleStack}>{inMyStack ? `Remove from ${stackName ?? 'my stack'}` : `Add to ${stackName ?? 'my stack'}`}</button>{e.kind !== 'recurring' && <> <button type="button" className="btn ghost sm" onClick={onProductView}>Every version on one timeline</button></>}{lifecyclePageFor(e.product) && <> <Link className="btn ghost sm" href={`/end-of-support/${lifecyclePageFor(e.product)!.slug}`}>Lifecycle page</Link></>}</p>
      {e.kind !== 'recurring' && <NoteEditor key={itemKey(e)} itemKey={itemKey(e)} label={eventTitle(e, products)} note={note} onSave={onSaveNote} />}
      {strip.length > 0 && (
        <div className="ic-strip"><h3>{p?.name ?? e.product}: whole lifecycle</h3>
          <ul>
            {strip.slice(0, 12).map((c) => (
              <li key={c.cycle ?? '-'}>
                <span className="ic-strip-cycle">{c.cycle ? p?.cycles.find((x) => x.id === c.cycle)?.label ?? c.cycle : 'All'}</span>
                <span className="ic-strip-chips">{c.events.map((x) => <button key={x.id} type="button" className={`ic-chip kind-${x.kind}${x.id === e.id ? ' current' : ''}${x.date < today ? ' past' : ''}`} onClick={() => onSelect(x)}>{MILESTONE_LABEL[x.milestone]} {displayDate(x)}</button>)}</span>
              </li>
            ))}
          </ul>
          {strip.length > 12 && <p className="muted small">{strip.length - 12} older versions not shown.</p>}
        </div>
      )}
      <div className="ic-source small">
        <p>Source: <a href={e.source} rel="noopener" target="_blank">{new URL(e.source).hostname}</a>{e.vendorSource && <> · vendor page: <a href={e.vendorSource} rel="noopener" target="_blank">{new URL(e.vendorSource).hostname}</a></>}. Last checked {displayDate({ date: e.lastChecked, precision: 'day' })}.</p>
        <ReportWrongDate key={e.id} id={e.id} />
      </div>
    </aside>
  )
}

function OwnDetail({ e, today, note, onSaveNote, onEdit, onClose }: { e: ItEvent; today: string; note?: ItemNote; onSaveNote: (n: ItemNote) => void; onEdit: () => void; onClose: () => void }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.focus() }, [e.id])
  return (
    <aside className="ic-detail" aria-label="Details" tabIndex={-1} ref={ref} onKeyDown={(k) => { if (k.key === 'Escape') onClose() }}>
      <div className="ic-detail-head">
        <h2>{e.title}</h2>
        <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close details">✕</button>
      </div>
      <p className="ic-detail-when"><span className="ic-shape kind-own" aria-hidden="true">{KIND_SHAPE.own}</span> <strong>Your own date</strong>: {displayDate(e)} <span className="muted">({relative(e, today)})</span></p>
      {e.notes && <p>{e.notes}</p>}
      <p><button type="button" className="btn ghost sm" onClick={onEdit}>Edit or delete</button></p>
      <NoteEditor key={itemKey(e)} itemKey={itemKey(e)} label="this date" note={note} onSave={onSaveNote} />
      <p className="muted small">Only in this browser. It’s never sent to us.</p>
    </aside>
  )
}

function ReportWrongDate({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [msg, setMsg] = useState('')
  if (!open) return <button type="button" className="linkish" onClick={() => setOpen(true)}>Report a wrong date</button>
  return (
    <form className="ic-report" onSubmit={async (ev) => {
      ev.preventDefault()
      const r = await fetch('/api/itcal-report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event: id, text }) }).catch(() => null)
      const j = r ? await r.json().catch(() => ({})) : {}
      setMsg(r?.ok ? 'Thanks. We’ll check it against the vendor’s page.' : (j as { error?: string }).error ?? 'That didn’t send. Please try again.')
    }}>
      <label htmlFor="ic-report-text">What’s wrong? A link to the vendor’s page helps.</label>
      <textarea id="ic-report-text" rows={3} maxLength={500} value={text} onChange={(e) => setText(e.target.value)} />
      <p className="muted small">We keep only this message and which date it’s about. Don’t include personal details.</p>
      <button type="submit" className="btn sm primary">Send</button> {msg && <span role="status">{msg}</span>}
    </form>
  )
}

// ---------- panels ----------

function StackPanel({ data, stacks, stack, onSave, onDelete, onClose, onSample }: { data: Data; stacks: Stack[]; stack?: Stack; onSave: (s: Stack) => Promise<void>; onDelete: (id: string) => Promise<void>; onClose: () => void; onSample: () => void }) {
  const [q, setQ] = useState('')
  const [pasted, setPasted] = useState('')
  const [result, setResult] = useState<ImportResult | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const products = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data])
  const now = () => new Date().toISOString()
  const current: Stack = stack ?? { id: newId(), name: 'My stack', items: [], createdAt: now(), updatedAt: now() }
  const qq = q.trim().toLowerCase()
  const hits = qq.length < 2 ? [] : data.products.filter((p) => `${p.name} ${p.vendor} ${p.id}`.toLowerCase().includes(qq)).slice(0, 12)
  const add = (product: string, cycle?: string) => {
    if (current.items.some((i) => i.product === product && (i.cycle ?? '') === (cycle ?? ''))) return
    void onSave({ ...current, items: [...current.items, { product, ...(cycle ? { cycle } : {}) }], updatedAt: now() })
  }
  return (
    <section className="ic-panel" aria-label="My stack">
      <div className="ic-panel-head">
        <h2>My stack</h2>
        <button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close stack editor">✕</button>
      </div>
      <div className="ic-panel-cols">
        <div>
          <label className="ic-block">Stack name <input value={current.name} maxLength={80} onChange={(e) => void onSave({ ...current, name: e.target.value.slice(0, 80), updatedAt: now() })} /></label>
          <label className="ic-block">Warn me this many days before a deadline <input type="number" min={7} max={1095} value={current.leadDays ?? 180} onChange={(e) => void onSave({ ...current, leadDays: Math.max(7, Math.min(1095, Number(e.target.value) || 180)), updatedAt: now() })} /></label>
          {current.items.length === 0 ? <p className="muted">No products yet. Search the catalogue, paste a list, or <button type="button" className="linkish" onClick={onSample}>start from the sample</button>.</p> : (
            <ul className="ic-stack-items">
              {current.items.map((i) => {
                const p = products.get(i.product)
                return <li key={`${i.product}/${i.cycle ?? ''}`}>{p?.name ?? i.product}{i.cycle ? ` ${p?.cycles.find((c) => c.id === i.cycle)?.label ?? i.cycle}` : ' (all versions)'} <button type="button" className="linkish" onClick={() => void onSave({ ...current, items: current.items.filter((x) => x !== i), updatedAt: now() })}>Remove</button></li>
              })}
            </ul>
          )}
          <p>
            <button type="button" className="btn ghost sm" onClick={() => void onSave({ id: newId(), name: `Stack ${stacks.length + 1}`, items: [], createdAt: now(), updatedAt: now() })}>New stack</button>{' '}
            {stack && <button type="button" className="btn ghost sm danger" onClick={() => { if (confirm(`Delete “${stack.name}” from this browser?`)) void onDelete(stack.id) }}>Delete this stack</button>}
          </p>
        </div>
        <div>
          <label className="ic-block">Add from the catalogue <input type="search" placeholder="e.g. Windows Server, PostgreSQL, Ubuntu" value={q} onChange={(e) => setQ(e.target.value)} /></label>
          {hits.length > 0 && (
            <ul className="ic-hits">
              {hits.map((p) => (
                <li key={p.id}>
                  <span>{p.name} <span className="muted small">{p.vendor}</span></span>
                  <select aria-label={`Version of ${p.name}`} defaultValue="" onChange={(e) => { const v = e.target.value; if (v) add(p.id, v === '__all' ? undefined : v); e.target.value = '' }}>
                    <option value="">Add…</option>
                    <option value="__all">All versions</option>
                    {p.cycles.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
                  </select>
                </li>
              ))}
            </ul>
          )}
          <label className="ic-block">Or paste a list <span className="muted small">(a CSV of name and version, <code>lsb_release -a</code>, <code>apt list --installed</code>, or one product per line)</span>
            <textarea rows={5} value={pasted} onChange={(e) => setPasted(e.target.value)} placeholder={'Windows Server, 2019\nPostgreSQL 15\nUbuntu 22.04'} />
          </label>
          <p>
            <button type="button" className="btn ghost sm" onClick={() => setResult(parseImport(pasted, data.products))} disabled={!pasted.trim()}>Read the list</button>{' '}
            <button type="button" className="btn ghost sm" onClick={() => file.current?.click()}>Read a file…</button>
            <input ref={file} type="file" accept=".csv,.txt,text/plain,text/csv" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) { const t = await f.text(); setPasted(t); setResult(parseImport(t, data.products)) } }} />
          </p>
          <p className="muted small">The list is read here in your browser and never uploaded.</p>
          {result && (
            <div className="ic-import-result" role="status">
              <p>{result.matched.length} recognised, {result.unmatched.length} not.</p>
              {result.matched.length > 0 && (
                <>
                  <ul>{result.matched.map((m) => <li key={`${m.product}/${m.cycle ?? ''}`}>{products.get(m.product)?.name}{m.cycle ? ` ${products.get(m.product)?.cycles.find((c) => c.id === m.cycle)?.label ?? m.cycle}` : ' (version not matched: all versions)'}</li>)}</ul>
                  <button type="button" className="btn primary sm" onClick={() => { const seen = new Set(current.items.map((i) => `${i.product}/${i.cycle ?? ''}`)); const items = [...current.items, ...result.matched.filter((m) => !seen.has(`${m.product}/${m.cycle ?? ''}`)).map((m) => ({ product: m.product, ...(m.cycle ? { cycle: m.cycle } : {}) }))]; void onSave({ ...current, items, updatedAt: now() }); setResult(null); setPasted('') }}>Add {result.matched.length} to {current.name}</button>
                </>
              )}
              {result.unmatched.length > 0 && <details><summary>Not recognised ({result.unmatched.length})</summary><ul>{result.unmatched.slice(0, 50).map((u, i) => <li key={i}><code>{u}</code></li>)}</ul></details>}
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

function ViewsPanel({ views, onApply, onSave, onDelete, onClose }: { views: SavedView[]; onApply: (v: SavedView) => void; onSave: (name: string) => Promise<void>; onDelete: (id: string) => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState('')
  return (
    <section className="ic-panel" aria-label="Saved views">
      <div className="ic-panel-head"><h2>Saved views</h2><button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close saved views">✕</button></div>
      <form onSubmit={(e) => { e.preventDefault(); if (name.trim()) { void onSave(name.trim().slice(0, 80)); setName('') } }}>
        <label className="ic-inline">Save the current filters and view as <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Microsoft, next 12 months" /></label> <button type="submit" className="btn primary sm" disabled={!name.trim()}>Save view</button>
      </form>
      {views.length === 0 ? <p className="muted">No saved views yet.</p> : (
        <ul className="ic-stack-items">{views.map((v) => <li key={v.id}><button type="button" className="linkish" onClick={() => onApply(v)}>{v.name}</button> <span className="muted small">{VIEW_LABEL[v.view] ?? 'List'}</span> <button type="button" className="linkish" onClick={() => void onDelete(v.id)}>Delete</button></li>)}</ul>
      )}
    </section>
  )
}

function SettingsPanel({ settings, onChange, onClear, onClose }: { settings: Settings; onChange: (s: Partial<Settings>) => void; onClear: () => void; onClose: () => void }) {
  return (
    <section className="ic-panel" aria-label="Settings">
      <div className="ic-panel-head"><h2>Settings</h2><button type="button" className="btn ghost sm" onClick={onClose} aria-label="Close settings">✕</button></div>
      <div className="ic-panel-cols">
        <fieldset><legend>Which date counts as the deadline</legend>
          {([['mainstream', 'End of mainstream support'], ['support', 'End of support (security updates stop)'], ['paid', 'End of paid extended updates, where there are any']] as const).map(([v, l]) => (
            <label key={v} className="ic-block"><input type="radio" name="deadline" checked={settings.deadline === v} onChange={() => onChange({ deadline: v })} /> {l}</label>
          ))}
        </fieldset>
        <div>
          <label className="ic-block">Default warning, in days before a deadline <input type="number" min={7} max={1095} value={settings.leadDays} onChange={(e) => onChange({ leadDays: Math.max(7, Math.min(1095, Number(e.target.value) || 180)) })} /></label>
          <label className="ic-block">Density <select value={settings.density} onChange={(e) => onChange({ density: e.target.value as Settings['density'] })}><option value="comfortable">Comfortable</option><option value="compact">Compact</option></select></label>
          <label className="ic-block">Weeks start on <select value={settings.weekStart} onChange={(e) => onChange({ weekStart: Number(e.target.value) as 0 | 1 })}><option value={1}>Monday</option><option value={0}>Sunday</option></select></label>
          <p><button type="button" className="btn ghost sm danger" onClick={onClear}>Clear all data</button></p>
          <p className="muted small">Deletes your stacks, saved views and settings from this browser.</p>
        </div>
      </div>
    </section>
  )
}
