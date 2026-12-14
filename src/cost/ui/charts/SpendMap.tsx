'use client'
/**
 * The zoomable spend map: provider → account → service as a treemap. Click a tile to zoom in (every other view
 * follows the zoom); the breadcrumb zooms back out. Colour is the provider (the first three categorical slots).
 */
import { useId, useMemo, useState } from 'react'
import type { MapNode } from '../../analysis'
import { treemap } from '../../insights'
import ChartFrame, { Tip } from './ChartFrame'

export type Zoom = { provider?: string; account?: string; service?: string }
const W = 760
const H = 380
const GAP = 2

const HEAD = 24

export default function SpendMap({ nodes, zoom, onZoom: zoomTo_, money }: { nodes: MapNode[]; zoom: Zoom; onZoom: (z: Zoom) => void; money: (n: number) => string }) {
  const [hover, setHover] = useState<{ label: string; value: number; x: number; y: number } | null>(null)
  const onZoom = (z: Zoom) => { setHover(null); zoomTo_(z) }
  const uid = useId().replace(/:/g, '')
  const providers = useMemo(() => [...new Set(nodes.map((n) => n.provider))], [nodes])
  const slot = (p: string) => `s${(providers.indexOf(p) % 3) + 1}`
  // Two levels at a time: providers split into accounts; inside a provider, accounts split into services;
  // inside an account, its services.
  const outerKey: keyof MapNode = zoom.account ? 'service' : zoom.provider ? 'account' : 'provider'
  const innerKey: keyof MapNode | null = zoom.account ? null : zoom.provider ? 'service' : 'account'
  const scoped = nodes.filter((n) => (!zoom.provider || n.provider === zoom.provider) && (!zoom.account || n.account === zoom.account))
  const groups = new Map<string, { provider: string; value: number; inner: Map<string, number> }>()
  for (const n of scoped) {
    const k = String(n[outerKey])
    const g = groups.get(k) ?? { provider: n.provider, value: 0, inner: new Map<string, number>() }
    g.value += n.cost
    if (innerKey) g.inner.set(String(n[innerKey]), (g.inner.get(String(n[innerKey])) ?? 0) + n.cost)
    groups.set(k, g)
  }
  const total = [...groups.values()].reduce((a, g) => a + g.value, 0)
  const outer = treemap([...groups].map(([key, g]) => ({ item: { key, ...g }, value: g.value })), { x: 0, y: 0, w: W, h: H })
  const zoomTo = (outerK: string, innerK?: string): Zoom => {
    if (outerKey === 'provider') return innerK ? { provider: outerK, account: innerK } : { provider: outerK }
    if (outerKey === 'account') return innerK ? { provider: zoom.provider, account: outerK, service: innerK } : { provider: zoom.provider, account: outerK }
    return { ...zoom, service: zoom.service === outerK ? undefined : outerK }
  }
  const crumbs: { label: string; z: Zoom }[] = [{ label: 'All spend', z: {} }]
  if (zoom.provider) crumbs.push({ label: zoom.provider, z: { provider: zoom.provider } })
  if (zoom.account) crumbs.push({ label: zoom.account, z: { provider: zoom.provider, account: zoom.account } })
  if (zoom.service) crumbs.push({ label: zoom.service, z: zoom })
  const top = [...groups].sort((a, b) => b[1].value - a[1].value)
  const levelName = outerKey === 'provider' ? 'Provider' : outerKey === 'account' ? 'Account' : 'Service'
  const table = (
    <table className="ce-table">
      <thead><tr><th scope="col">{levelName}</th>{innerKey && <th scope="col">{innerKey === 'account' ? 'Account' : 'Service'}</th>}<th scope="col" className="num">Cost</th><th scope="col" className="num">Share</th></tr></thead>
      <tbody>{top.flatMap(([k, g]) => (innerKey ? [...g.inner].sort((a, b) => b[1] - a[1]).map(([ik, v]) => ({ k, ik, v })) : [{ k, ik: '', v: g.value }])).map(({ k, ik, v }) => (
        <tr key={`${k}/${ik}`}><th scope="row"><button type="button" className="linkish" onClick={() => onZoom(zoomTo(k))}>{k}</button></th>{innerKey && <td><button type="button" className="linkish" onClick={() => onZoom(zoomTo(k, ik))}>{ik}</button></td>}<td className="num">{money(v)}</td><td className="num">{total ? ((v / total) * 100).toFixed(1) : '0'}%</td></tr>
      ))}</tbody>
    </table>
  )
  const summary = <p>{top.length ? `${top[0]![0]} is the largest at ${money(top[0]![1].value)} (${((top[0]![1].value / (total || 1)) * 100).toFixed(0)}% of ${money(total)}).` : 'No spend in this view.'} Choose a tile to look inside it; every other view follows.</p>
  const tip = (label: string, value: number) => (e: React.PointerEvent<SVGGElement>) => { const r = (e.currentTarget.ownerSVGElement as SVGSVGElement).getBoundingClientRect(); setHover({ label, value, x: e.clientX - r.left, y: e.clientY - r.top }) }
  return (
    <ChartFrame title="Where the money goes" summary={summary} table={table}>
      <nav className="ce-crumbs" aria-label="Spend map level">
        {crumbs.map((c, i) => <span key={i}>{i > 0 && ' › '}{i < crumbs.length - 1 ? <button type="button" className="linkish" onClick={() => onZoom(c.z)}>{c.label}</button> : <b>{c.label}</b>}</span>)}
      </nav>
      <div className="ce-plot">
        <svg viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Spend map: choose a tile to zoom in">
          {outer.map((o, oi) => {
            const nested = innerKey && o.item.inner.size > 0 && o.w > 90 && o.h > 70
            const inner = nested ? treemap([...o.item.inner].map(([key, value]) => ({ item: key, value })), { x: o.x + 3, y: o.y + HEAD, w: o.w - 6, h: o.h - HEAD - 3 }) : []
            const selected = outerKey === 'service' && zoom.service === o.item.key
            return (
              <g key={o.item.key} className={`ce-tile ${slot(o.item.provider)}${nested ? ' parent' : ''}${selected ? ' sel' : ''}`}>
                <g role="button" tabIndex={0} aria-label={`${o.item.key} · ${money(o.value)}`} onClick={() => onZoom(zoomTo(o.item.key))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onZoom(zoomTo(o.item.key)) } }} onPointerMove={tip(o.item.key, o.value)} onPointerLeave={() => setHover(null)}>
                  <rect x={o.x + GAP / 2} y={o.y + GAP / 2} width={Math.max(0, o.w - GAP)} height={Math.max(0, o.h - GAP)} rx={4} />
                  <clipPath id={`${uid}-o${oi}`}><rect x={o.x + 4} y={o.y} width={Math.max(0, o.w - 12)} height={Math.max(0, o.h)} /></clipPath>
                  {o.w > 60 && o.h > 20 && <text x={o.x + 8} y={o.y + 17} className="ce-tile-name" clipPath={`url(#${uid}-o${oi})`}>{`${o.item.key} · ${money(o.value)}`}</text>}
                </g>
                {inner.map((t, ti) => (
                  <g key={t.item} className="ce-subtile" role="button" tabIndex={0} aria-label={`${t.item} ${money(t.value)}`} onClick={() => onZoom(zoomTo(o.item.key, t.item))} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onZoom(zoomTo(o.item.key, t.item)) } }} onPointerMove={tip(`${o.item.key} › ${t.item}`, t.value)} onPointerLeave={() => setHover(null)}>
                    <rect x={t.x + GAP / 2} y={t.y + GAP / 2} width={Math.max(0, t.w - GAP)} height={Math.max(0, t.h - GAP)} rx={3} />
                    <clipPath id={`${uid}-o${oi}-${ti}`}><rect x={t.x + 3} y={t.y} width={Math.max(0, t.w - 10)} height={Math.max(0, t.h)} /></clipPath>
                    {t.w > 60 && t.h > 26 && <text x={t.x + 7} y={t.y + 17} className="ce-tile-name" clipPath={`url(#${uid}-o${oi}-${ti})`}>{t.item}</text>}
                    {t.w > 60 && t.h > 42 && <text x={t.x + 7} y={t.y + 33} className="ce-tile-value" clipPath={`url(#${uid}-o${oi}-${ti})`}>{money(t.value)}</text>}
                  </g>
                ))}
              </g>
            )
          })}
        </svg>
        {hover && <Tip x={hover.x} y={hover.y} width={760}><b>{hover.label}</b><div>{money(hover.value)} ({((hover.value / (total || 1)) * 100).toFixed(1)}%)</div></Tip>}
      </div>
    </ChartFrame>
  )
}
