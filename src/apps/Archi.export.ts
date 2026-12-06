/**
 * Exports that keep the layout where the format allows: Open Group Exchange Format (Archi,
 * BiZZdesign, Sparx), draw.io, PlantUML ArchiMate, and C4 as Mermaid and C4-PlantUML.
 */
import { EL, REL, index, relKey, type Landscape } from './Archi.model'
import type { Box, Layout } from './Archi.layout'
import type { RouteOut } from './Archi.route'
import { PALETTES, esc, type Palette, type Plan, type Style } from './Archi.svg'

const r0 = (n: number) => Math.round(n)
/** A safe identifier: letters, digits and underscores, unique within one export. */
export function idMaker(prefix = '') {
  const used = new Map<string, string>()
  const taken = new Set<string>()
  return (id: string) => {
    if (used.has(id)) return used.get(id)!
    let s = prefix + id.replace(/[^A-Za-z0-9_]/g, '_')
    if (!/^[A-Za-z_]/.test(s)) s = `_${s}`
    let u = s, n = 2
    while (taken.has(u)) u = `${s}_${n++}`
    taken.add(u); used.set(id, u)
    return u
  }
}
const rgb = (hex: string) => { const n = parseInt(hex.slice(1), 16); return `r="${n >> 16}" g="${(n >> 8) & 255}" b="${n & 255}"` }

// ---------- Open Group Exchange Format ----------

export function exchangeXml(m: Landscape, L: Layout, routes: RouteOut[] | null, p: Plan, palette: Palette): string {
  const idx = index(m)
  const id = idMaker('id-')
  const lines: string[] = []
  const name = (s: string) => `<name xml:lang="en">${esc(s)}</name>`
  lines.push('<?xml version="1.0" encoding="UTF-8"?>')
  lines.push('<model xmlns="http://www.opengroup.org/xsd/archimate/3.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.opengroup.org/xsd/archimate/3.0/ http://www.opengroup.org/xsd/archimate/3.1/archimate3_Diagram.xsd" identifier="id-model">')
  lines.push(`  ${name(m.diagram.title || 'Architecture landscape')}`)
  if (m.diagram.subtitle) lines.push(`  <documentation xml:lang="en">${esc(m.diagram.subtitle)}</documentation>`)
  lines.push('  <elements>')
  const groupBoxes = L.boxes.filter((b) => b.kind === 'group')
  for (const g of groupBoxes) lines.push(`    <element identifier="${id(g.id)}" xsi:type="Grouping">${name(g.name)}</element>`)
  for (const it of idx.values()) if (it.kind !== 'group') lines.push(`    <element identifier="${id(it.id)}" xsi:type="${EL[it.el].xsi}">${name(it.name)}</element>`)
  lines.push('  </elements>')
  lines.push('  <relationships>')
  const comp: string[] = []
  for (const f of m.functions) if (idx.has(f.component)) comp.push(`    <relationship identifier="${id(`comp_${f.component}_${f.id}`)}" source="${id(f.component)}" target="${id(f.id)}" xsi:type="Composition"/>`)
  for (const t of m.technology) if (t.parent && idx.has(t.parent) && idx.get(t.parent)!.el !== 'grouping') comp.push(`    <relationship identifier="${id(`comp_${t.parent}_${t.id}`)}" source="${id(t.parent)}" target="${id(t.id)}" xsi:type="${EL[idx.get(t.id)!.el].aspect === 'active' && idx.get(t.parent)!.el === 'node' ? 'Composition' : 'Aggregation'}"/>`)
  for (const r of p.rels) lines.push(`    <relationship identifier="${id(r.id)}" source="${id(r.from)}" target="${id(r.to)}" xsi:type="${REL[r.key].xsi}"${r.key === 'access' ? ' accessType="Write"' : ''}>${r.label ? name(r.label) : ''}</relationship>`)
  lines.push(...comp)
  lines.push('  </relationships>')
  lines.push('  <views>', '    <diagrams>', `      <view identifier="id-view-main" xsi:type="Diagram">`, `        ${name(m.diagram.title || 'Landscape')}`)
  const fill = (b: Box) => {
    const def = EL[b.el]
    if (!def || b.el === 'grouping') return ''
    const c = PALETTES[palette][def.layer]
    return `<style><fillColor ${rgb(c)}/><lineColor r="92" g="92" b="92"/><font name="Segoe UI" size="9"><color r="0" g="0" b="0"/></font></style>`
  }
  const nodeId = (b: Box) => id(`n_${b.id}`)
  const kidsOf = (pid: string) => L.boxes.filter((b) => b.parent === pid)
  const node = (b: Box, depth: number): string[] => {
    const pad = '  '.repeat(depth + 4)
    const geom = `x="${r0(b.x)}" y="${r0(b.y)}" w="${r0(b.w)}" h="${r0(b.h)}"`
    const kids = kidsOf(b.id)
    const open = `${pad}<node identifier="${nodeId(b)}" elementRef="${id(b.id)}" xsi:type="Element" ${geom}>`
    return [open + (fill(b) ? `\n${pad}  ${fill(b)}` : ''), ...kids.flatMap((k) => node(k, depth + 1)), `${pad}</node>`]
  }
  for (const band of L.boxes.filter((b) => b.kind === 'band')) {
    lines.push(`        <node identifier="${id(`band_${band.band}`)}" xsi:type="Container" x="${r0(band.x)}" y="${r0(band.y)}" w="${r0(band.w)}" h="${r0(band.h)}"><label xml:lang="en">${esc(band.name)}</label><style><fillColor ${rgb(band.band === 'business' ? '#FFFDE6' : band.band === 'technology' ? '#F3F9EE' : '#F4FBFC')}/></style></node>`)
  }
  for (const b of L.boxes.filter((b) => b.kind !== 'band' && !b.parent)) lines.push(...node(b, 0))
  if (routes) {
    const relOf = new Map(p.rels.map((r) => [r.id, r]))
    for (const r of routes) {
      if (!r) continue
      const rel = relOf.get(r.id)!
      const bends = r.points.slice(1, -1).map((pt) => `<bendpoint x="${r0(pt[0])}" y="${r0(pt[1])}"/>`).join('')
      lines.push(`        <connection identifier="${id(`c_${r.id}`)}" relationshipRef="${id(r.id)}" xsi:type="Relationship" source="${id(`n_${rel.from}`)}" target="${id(`n_${rel.to}`)}">${bends}</connection>`)
    }
  }
  lines.push('      </view>', '    </diagrams>', '  </views>', '</model>')
  return lines.join('\n') + '\n'
}

// ---------- draw.io ----------

export function drawioXml(m: Landscape, L: Layout, routes: RouteOut[] | null, p: Plan, palette: Palette, style: Style): string {
  const id = idMaker('c_')
  const cells: string[] = []
  const v = (s: string) => esc(s)
  const absOf = new Map<string, Box>(L.boxes.map((b) => [b.id, b]))
  const rel = (b: Box) => { const par = b.parent ? absOf.get(b.parent) : undefined; return par ? { x: b.x - par.x, y: b.y - par.y } : { x: b.x, y: b.y } }
  const fillFor = (b: Box) => PALETTES[palette][EL[b.el]?.layer ?? 'application']
  for (const b of L.boxes) {
    let st: string
    const parent = b.parent ? id(b.parent) : '1'
    const hasKids = L.boxes.some((k) => k.parent === b.id)
    if (b.kind === 'band') st = `rounded=1;arcSize=2;dashed=1;fillColor=${b.band === 'business' ? '#FFFDE6' : b.band === 'technology' ? '#F3F9EE' : '#F4FBFC'};strokeColor=${b.band === 'business' ? '#E2D98C' : b.band === 'technology' ? '#A9CF95' : '#9BD3DC'};verticalAlign=top;align=left;spacingLeft=10;fontStyle=1;fontColor=${b.band === 'business' ? '#8A7F1E' : b.band === 'technology' ? '#4C7A33' : '#2D7C88'};`
    else if (b.kind === 'group' || (b.kind === 'techframe' && b.el === 'grouping')) st = `rounded=1;arcSize=3;dashed=1;fillColor=none;strokeColor=${b.kind === 'group' ? '#8C8C8C' : '#4C7A33'};verticalAlign=top;align=left;spacingLeft=10;fontStyle=1;container=1;collapsible=0;`
    else if (style === 'coloured' && b.kind === 'component') st = `rounded=1;arcSize=6;fillColor=${b.colour ?? '#5B8DB8'};strokeColor=#333333;fontColor=#FFFFFF;fontStyle=1;${hasKids ? 'verticalAlign=top;align=left;spacingLeft=8;container=1;collapsible=0;' : ''}`
    else if (style === 'coloured' && b.kind === 'function') st = 'rounded=1;arcSize=10;fillColor=#FFFFFF;strokeColor=#D0D7DE;'
    else st = `${EL[b.el]?.drawio ?? ''}fillColor=${fillFor(b)};strokeColor=#5C5C5C;${hasKids ? 'verticalAlign=top;align=left;spacingLeft=8;fontStyle=1;container=1;collapsible=0;' : ''}`
    const { x, y } = rel(b)
    cells.push(`<mxCell id="${id(b.id)}" value="${v(b.name)}" style="html=1;whiteSpace=wrap;outlineConnect=0;fontSize=${b.kind === 'band' || b.kind === 'group' ? 13 : 11};${st}" vertex="1" parent="${parent}"><mxGeometry x="${r0(x)}" y="${r0(y)}" width="${r0(b.w)}" height="${r0(b.h)}" as="geometry"/></mxCell>`)
  }
  if (routes) {
    const relOf = new Map(p.rels.map((r) => [r.id, r]))
    for (const r of routes) {
      if (!r) continue
      const rl = relOf.get(r.id)!
      const a = absOf.get(rl.from)!, b = absOf.get(rl.to)!
      const s = r.points[0], t = r.points[r.points.length - 1]
      const c = (n: number) => Math.min(1, Math.max(0, Math.round(n * 1000) / 1000))
      const st = `edgeStyle=none;html=1;rounded=0;fontSize=10;labelBackgroundColor=#FFFFFF;exitX=${c((s[0] - a.x) / a.w)};exitY=${c((s[1] - a.y) / a.h)};exitDx=0;exitDy=0;exitPerimeter=0;entryX=${c((t[0] - b.x) / b.w)};entryY=${c((t[1] - b.y) / b.h)};entryDx=0;entryDy=0;entryPerimeter=0;${REL[rl.key].drawio}`
      const pts = r.points.slice(1, -1).map((pt) => `<mxPoint x="${r0(pt[0])}" y="${r0(pt[1])}"/>`).join('')
      cells.push(`<mxCell id="${id(`e_${r.id}`)}" value="${v(rl.label ?? '')}" style="${st}" edge="1" parent="1" source="${id(rl.from)}" target="${id(rl.to)}"><mxGeometry relative="1" as="geometry">${pts ? `<Array as="points">${pts}</Array>` : ''}</mxGeometry></mxCell>`)
    }
  }
  const title = m.diagram.title || 'Landscape'
  if (m.diagram.title) cells.unshift(`<mxCell id="title" value="${v(title)}" style="text;html=1;fontSize=22;fontStyle=1;align=left;verticalAlign=top;" vertex="1" parent="1"><mxGeometry x="58" y="58" width="900" height="34" as="geometry"/></mxCell>`)
  return `<mxfile host="techieshelp.com" type="device"><diagram name="${v(title)}" id="landscape"><mxGraphModel dx="0" dy="0" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0"><root><mxCell id="0"/><mxCell id="1" parent="0"/>${cells.join('')}</root></mxGraphModel></diagram></mxfile>\n`
}

// ---------- PlantUML (ArchiMate stdlib) ----------

const pq = (s: string) => `"${s.replace(/"/g, "'").replace(/\n/g, ' ')}"`
export function plantumlArchimate(m: Landscape, p: Plan): string {
  const idx = index(m)
  const id = idMaker()
  const out = ['@startuml', '!include <archimate/Archimate>', '']
  if (m.diagram.title) out.push(`title ${m.diagram.title}`, '')
  for (const a of m.actors) out.push(`${EL[idx.get(a.id)!.el].puml}(${id(a.id)}, ${pq(a.name)})`)
  if (m.actors.length) out.push('')
  const groupIds = new Set(m.groups.map((g) => g.id))
  for (const g of m.groups) {
    const comps = m.components.filter((c) => c.group === g.id)
    out.push(`Grouping(${id(`g_${g.id}`)}, ${pq(g.name)}) {`)
    for (const c of comps) {
      out.push(`  ${EL[idx.get(c.id)!.el].puml}(${id(c.id)}, ${pq(c.name)})`)
      for (const f of m.functions.filter((f) => f.component === c.id)) out.push(`  ${EL[idx.get(f.id)!.el].puml}(${id(f.id)}, ${pq(f.name)})`)
    }
    out.push('}')
  }
  for (const c of m.components.filter((c) => !groupIds.has(c.group))) {
    out.push(`${EL[idx.get(c.id)!.el].puml}(${id(c.id)}, ${pq(c.name)})`)
    for (const f of m.functions.filter((f) => f.component === c.id)) out.push(`${EL[idx.get(f.id)!.el].puml}(${id(f.id)}, ${pq(f.name)})`)
  }
  if (m.technology.length) out.push('')
  for (const t of m.technology) {
    const el = idx.get(t.id)!.el
    out.push(el === 'grouping' ? `Grouping(${id(t.id)}, ${pq(t.name)}) {\n}` : `${EL[el].puml}(${id(t.id)}, ${pq(t.name)})`)
  }
  out.push('')
  for (const f of m.functions) if (idx.has(f.component)) out.push(`Rel_Composition(${id(f.component)}, ${id(f.id)})`)
  for (const t of m.technology) if (t.parent && idx.has(t.parent) && idx.get(t.parent)!.el !== 'grouping') out.push(`Rel_Composition(${id(t.parent)}, ${id(t.id)})`)
  for (const r of p.rels) out.push(`${REL[r.key].puml}(${id(r.from)}, ${id(r.to)}${r.label ? `, ${pq(r.label)}` : ''})`)
  out.push('', '@enduml')
  return out.join('\n') + '\n'
}

// ---------- C4 (Mermaid and C4-PlantUML) ----------

export type C4Level = 'context' | 'container'
type C4 = { people: { id: string; name: string; descr: string }[]; groups: { id: string; name: string; items: { id: string; name: string; tech: string; descr: string; db?: boolean }[] }[]; tech: { id: string; name: string; tech: string }[]; rels: { from: string; to: string; label: string }[] }

/** C4 ↔ ArchiMate: Person = Business Actor, System or Container = Application Component, Component = Application Function, Deployment node = Node or Device. */
export function c4Model(m: Landscape, p: Plan): C4 {
  const idx = index(m)
  const compOf = (id: string) => { const it = idx.get(id); if (!it) return undefined; if (it.kind === 'function') return m.functions.find((f) => f.id === id)?.component; return id }
  const fns = (c: string) => m.functions.filter((f) => f.component === c).map((f) => f.name)
  const groupIds = new Set(m.groups.map((g) => g.id))
  const groups = [...m.groups.map((g) => ({ id: g.id, name: g.name })), ...(m.components.some((c) => !groupIds.has(c.group)) ? [{ id: '_other', name: 'Other systems' }] : [])].map((g) => ({
    ...g,
    items: m.components.filter((c) => (groupIds.has(c.group) ? c.group : '_other') === g.id).map((c) => ({ id: c.id, name: c.name, tech: c.type ?? '', descr: fns(c.id).join(', '), db: /\b(database|warehouse|sql|data ?lake|db)\b/i.test(c.name) })),
  })).filter((g) => g.items.length)
  const roots = m.technology.filter((t) => idx.get(t.id)?.el !== 'grouping')
  const tech = roots.map((t) => ({ id: t.id, name: t.name, tech: EL[idx.get(t.id)!.el].label }))
  const people = m.actors.map((a) => ({ id: a.id, name: a.name, descr: EL[idx.get(a.id)!.el].label === 'Business Actor' ? '' : EL[idx.get(a.id)!.el].label }))
  const merged = new Map<string, { from: string; to: string; labels: string[] }>()
  for (const r of p.rels) {
    let a = compOf(r.from), b = compOf(r.to)
    if (!a || !b || a === b) continue
    let label = r.label ?? ''
    // Serving a person reads better in C4 the other way round: the person uses the system.
    if (r.key === 'serving' && idx.get(b)?.kind === 'actor') { [a, b] = [b, a]; label = label || 'Uses' }
    else if (r.key === 'serving') label = label || 'Serves'
    else if (r.key === 'realization') label = label || 'Realises'
    const k = `${a}|${b}`
    if (!merged.has(k)) merged.set(k, { from: a, to: b, labels: [] })
    if (label && !merged.get(k)!.labels.includes(label)) merged.get(k)!.labels.push(label)
  }
  const rels = [...merged.values()].map((x) => ({ from: x.from, to: x.to, label: x.labels.length > 3 ? `${x.labels.slice(0, 3).join(', ')} +${x.labels.length - 3}` : x.labels.join(', ') }))
  return { people, groups, tech, rels }
}

const mq = (s: string) => `"${s.replace(/"/g, "'")}"`
export function mermaidC4(m: Landscape, p: Plan, level: C4Level): string {
  const c = c4Model(m, p)
  const id = idMaker()
  const out = [level === 'context' ? 'C4Context' : 'C4Container']
  if (m.diagram.title) out.push(`  title ${m.diagram.title.replace(/[\n"]/g, ' ')}`)
  for (const x of c.people) out.push(`  Person(${id(x.id)}, ${mq(x.name)}${x.descr ? `, ${mq(x.descr)}` : ''})`)
  for (const g of c.groups) {
    out.push(`  ${level === 'context' ? 'Enterprise_Boundary' : 'System_Boundary'}(${id(`b_${g.id}`)}, ${mq(g.name)}) {`)
    for (const it of g.items) out.push(level === 'context' ? `    System(${id(it.id)}, ${mq(it.name)}, ${mq(it.descr)})` : `    ${it.db ? 'ContainerDb' : 'Container'}(${id(it.id)}, ${mq(it.name)}, ${mq(it.tech)}, ${mq(it.descr)})`)
    out.push('  }')
  }
  if (c.tech.length && level === 'container') {
    out.push(`  Boundary(${id('b_tech')}, "Technology") {`)
    for (const t of c.tech) out.push(`    Container_Ext(${id(t.id)}, ${mq(t.name)}, ${mq(t.tech)})`)
    out.push('  }')
  }
  const known = new Set([...c.people.map((x) => x.id), ...c.groups.flatMap((g) => g.items.map((i) => i.id)), ...(level === 'container' ? c.tech.map((t) => t.id) : [])])
  for (const r of c.rels) if (known.has(r.from) && known.has(r.to)) out.push(`  Rel(${id(r.from)}, ${id(r.to)}, ${mq(r.label || 'Uses')})`)
  return out.join('\n') + '\n'
}

export function c4PlantUml(m: Landscape, p: Plan, level: C4Level): string {
  const c = c4Model(m, p)
  const id = idMaker()
  const out = ['@startuml', level === 'context' ? '!include <C4/C4_Context>' : '!include <C4/C4_Container>', '']
  if (m.diagram.title) out.push(`title ${m.diagram.title}`, '')
  for (const x of c.people) out.push(`Person(${id(x.id)}, ${mq(x.name)}${x.descr ? `, ${mq(x.descr)}` : ''})`)
  for (const g of c.groups) {
    out.push(`${level === 'context' ? 'Enterprise_Boundary' : 'System_Boundary'}(${id(`b_${g.id}`)}, ${mq(g.name)}) {`)
    for (const it of g.items) out.push(level === 'context' ? `  System(${id(it.id)}, ${mq(it.name)}, ${mq(it.descr)})` : `  ${it.db ? 'ContainerDb' : 'Container'}(${id(it.id)}, ${mq(it.name)}, ${mq(it.tech)}, ${mq(it.descr)})`)
    out.push('}')
  }
  if (c.tech.length && level === 'container') {
    out.push('Boundary(b_tech, "Technology") {')
    for (const t of c.tech) out.push(`  Container_Ext(${id(t.id)}, ${mq(t.name)}, ${mq(t.tech)})`)
    out.push('}')
  }
  const known = new Set([...c.people.map((x) => x.id), ...c.groups.flatMap((g) => g.items.map((i) => i.id)), ...(level === 'container' ? c.tech.map((t) => t.id) : [])])
  out.push('')
  for (const r of c.rels) if (known.has(r.from) && known.has(r.to)) out.push(`Rel(${id(r.from)}, ${id(r.to)}, ${mq(r.label || 'Uses')})`)
  out.push('', 'SHOW_LEGEND()', '@enduml')
  return out.join('\n') + '\n'
}

// ---------- Share links: the whole model, compressed, in the URL fragment ----------

const b64url = (b: Uint8Array) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode(...b.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') }
const unb64url = (s: string) => { const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(bin, (ch) => ch.charCodeAt(0)) }
async function pipe(data: Uint8Array, t: CompressionStream | DecompressionStream) { return new Uint8Array(await new Response(new Blob([data as BlobPart]).stream().pipeThrough(t)).arrayBuffer()) }

/** Text → "m=…" fragment (gzip + base64url). It never reaches the server, logs or analytics. */
export async function encodeShare(text: string): Promise<string> {
  return `m=${b64url(await pipe(new TextEncoder().encode(text), new CompressionStream('gzip')))}`
}
export async function decodeShare(hash: string): Promise<string | null> {
  const m = hash.replace(/^#/, '').match(/(?:^|&)m=([A-Za-z0-9_-]+)/)
  if (!m) return null
  try { return new TextDecoder().decode(await pipe(unb64url(m[1]), new DecompressionStream('gzip'))) } catch { return null }
}

/** Which relationship and element types are used, with counts (for the summary). */
export function stats(m: Landscape) {
  const idx = index(m)
  const els = new Map<string, number>()
  for (const it of idx.values()) if (it.kind !== 'group') els.set(it.el, (els.get(it.el) ?? 0) + 1)
  const rels = new Map<string, number>()
  for (const r of m.relationships) { const k = relKey(r.type); if (k) rels.set(k, (rels.get(k) ?? 0) + 1) }
  return { els, rels }
}
