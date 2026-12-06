import { describe, expect, it } from 'vitest'
import { archType, csvParse, EL, fromJson, fromSheets, guessKind, index, parseText, relAllowed, relKey, toCsvFiles, toJson, toSheets, toText, validate } from './Archi.model'
import { layout } from './Archi.layout'
import { crossings, labelAt, route, simplify } from './Archi.route'
import { icon, plan, renderSvg, wrap } from './Archi.svg'
import { c4Model, c4PlantUml, decodeShare, drawioXml, encodeShare, exchangeXml, idMaker, mermaidC4, plantumlArchimate } from './Archi.export'
import { crc32, readXlsx, unzip, writeXlsx, zip } from './Archi.zip'
import { SAMPLE_TEXT } from './Archi.sample'

const sample = () => parseText(SAMPLE_TEXT).model
const routed = (() => {
  const m = sample()
  const L = layout(m)
  const P = plan(m, L)
  return { m, L, P, R: route(P) }
})()

describe('text format', () => {
  it('parses the sample cleanly at the brief’s scale', () => {
    const { model, errors } = parseText(SAMPLE_TEXT)
    expect(errors).toEqual([])
    expect(model.groups).toHaveLength(8)
    expect(model.components.length).toBeGreaterThanOrEqual(20)
    expect(model.actors).toHaveLength(4)
    expect(model.relationships.filter((r) => r.type === 'Flow').length).toBeGreaterThanOrEqual(40)
    expect(model.relationships.some((r) => r.type === 'Serving')).toBe(true)
    expect(model.relationships.some((r) => r.type === 'Realization')).toBe(true)
    expect(validate(model)).toEqual([])
  })
  it('nests by indentation', () => {
    const { model } = parseText('group g "G" row=2 order=3 per-row=1\n  component c "C" #FF0000 columns=2\n    service s "S"\n  node n "Server"\nnode h "Host"\n  system-software os "OS"\nactor a "Ann" near=g\nc -> s "data"\nh serving c')
    expect(model.groups[0]).toMatchObject({ row: 2, order: 3, componentsPerRow: 1 })
    expect(model.components).toEqual([{ id: 'c', name: 'C', group: 'g', functionColumns: 2, colour: '#FF0000', type: undefined }, { id: 'n', name: 'Server', group: 'g', functionColumns: undefined, colour: undefined, type: 'Node' }])
    expect(model.functions[0]).toMatchObject({ component: 'c', type: 'Service' })
    expect(model.technology[1]).toMatchObject({ id: 'os', parent: 'h', type: 'System Software' })
    expect(model.relationships).toEqual([{ from: 'c', to: 's', type: 'Flow', label: 'data' }, { from: 'h', to: 'c', type: 'Serving', label: undefined }])
  })
  it('reports bad lines with line numbers', () => {
    const { errors } = parseText('component x "No group"\nfunction f "Orphan"\nbanana split')
    expect(errors.map((e) => e.line)).toEqual([1, 2, 3])
  })
  it('round-trips through text', () => {
    const m = sample()
    expect(parseText(toText(m)).model).toEqual(m)
  })
  it('accepts JSON pasted into the text box', () => {
    expect(parseText(toJson(sample())).model.components).toHaveLength(sample().components.length)
    expect(parseText('{ bad').errors[0].msg).toMatch(/Invalid JSON/)
  })
})

describe('Chalkimate formats', () => {
  it('reads JSON with any key casing and fills defaults', () => {
    const m = fromJson({ Diagram: { Title: 'T' }, groups: [{ ID: 'g', Name: 'G', 'Components Per Row': '3' }], components: [{ id: 'c', name: 'C', group: 'g' }], relationships: [{ from: 'c', to: 'c' }] })
    expect(m.diagram.title).toBe('T')
    expect(m.groups[0].componentsPerRow).toBe(3)
    const j = JSON.parse(toJson(m))
    expect(j.components[0]).toEqual({ id: 'c', name: 'C', group: 'g', functionColumns: 1, colour: '', type: '' })
    expect(j.relationships[0].type).toBe('Flow')
  })
  it('round-trips through sheets, CSV and Excel', async () => {
    const m = sample()
    expect(fromSheets(toSheets(m))).toEqual(fromJson(JSON.parse(toJson(m))))
    const csv = Object.fromEntries(toCsvFiles(m).map((f) => [f.name.replace('.csv', ''), csvParse(f.text)]))
    expect(fromSheets(csv)).toEqual(fromSheets(toSheets(m)))
    const xl = await readXlsx(writeXlsx(toSheets(m)))
    expect(Object.keys(xl)).toEqual(['Instructions', 'Diagram', 'Groups', 'Components', 'Functions', 'Actors', 'Technology', 'Relationships'])
    expect(fromSheets(xl)).toEqual(fromSheets(toSheets(m)))
  })
  it('treats missing 1.1 columns as blank', () => {
    const m = fromSheets({ Components: [['ID', 'Name', 'Group'], ['a', 'A', 'g']], Actors: [['ID', 'Name'], ['p', 'P']] })
    expect(m.components[0].type).toBeUndefined()
    expect(archType('actor', m.actors[0].type)).toBe('business-actor')
  })
  it('parses quoted CSV with a BOM', () => {
    expect(csvParse('﻿a,"b, c","d ""e"""\r\n1,2,3')).toEqual([['a', 'b, c', 'd "e"'], ['1', '2', '3']])
  })
  it('writes ZIPs that unzip, with correct CRCs', async () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926)
    const z = zip([{ name: 'a.txt', data: 'hello' }, { name: 'b/c.txt', data: 'world' }])
    const e = await unzip(z)
    expect(e.map((x) => [x.name, new TextDecoder().decode(x.data)])).toEqual([['a.txt', 'hello'], ['b/c.txt', 'world']])
  })
  it('reads deflated workbooks with shared strings', async () => {
    const files = [
      { name: 'xl/workbook.xml', data: '<workbook xmlns:r="r"><sheets><sheet name="Groups" sheetId="1" r:id="rId1"/></sheets></workbook>' },
      { name: 'xl/_rels/workbook.xml.rels', data: '<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>' },
      { name: 'xl/sharedStrings.xml', data: '<sst><si><t>ID</t></si><si><t>Name</t></si><si><r><t>Sales </t></r><r><t>&amp; Ops</t></r></si></sst>' },
      { name: 'xl/worksheets/sheet1.xml', data: '<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="s"><v>1</v></c></row><row r="2"><c r="A2" t="inlineStr"><is><t>g1</t></is></c><c r="B2" t="s"><v>2</v></c></row></sheetData></worksheet>' },
    ]
    // Deflate each entry to make sure the DecompressionStream path is used.
    const enc = new TextEncoder()
    const deflated = await Promise.all(files.map(async (f) => ({ name: f.name, raw: enc.encode(f.data), data: new Uint8Array(await new Response(new Blob([enc.encode(f.data)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()) })))
    const z = zip(deflated.map((d) => ({ name: d.name, data: d.data })))
    // Patch method to 8 (deflate) and sizes in local and central headers.
    const v = new DataView(z.buffer)
    let p = 0
    for (const d of deflated) { v.setUint16(p + 8, 8, true); v.setUint32(p + 14, crc32(d.raw), true); v.setUint32(p + 22, d.raw.length, true); p += 30 + d.name.length + d.data.length }
    for (const d of deflated) { v.setUint16(p + 10, 8, true); v.setUint32(p + 16, crc32(d.raw), true); v.setUint32(p + 24, d.raw.length, true); p += 46 + d.name.length }
    const xl = await readXlsx(z)
    expect(xl.Groups).toEqual([['ID', 'Name'], ['g1', 'Sales & Ops']])
  })
})

describe('ArchiMate rules', () => {
  it('maps model kinds to ArchiMate types', () => {
    expect(archType('component')).toBe('application-component')
    expect(archType('component', 'System Software')).toBe('system-software')
    expect(archType('function', 'Data Object')).toBe('data-object')
    expect(archType('actor', 'Role')).toBe('business-role')
    expect(archType('tech')).toBe('node')
    expect(archType('tech', 'Network')).toBe('communication-network')
    expect(archType('tech', 'Group')).toBe('grouping')
    expect(relKey('serves')).toBe('serving')
    expect(relKey('')).toBe('flow')
    expect(relKey('loves')).toBeNull()
  })
  it('checks relationships against the table', () => {
    expect(relAllowed('flow', EL['application-function'], EL['application-function'])).toBe(true)
    expect(relAllowed('serving', EL['node'], EL['application-component'])).toBe(true)
    expect(relAllowed('access', EL['application-function'], EL['data-object'])).toBe(true)
    expect(relAllowed('flow', EL['application-component'], EL['data-object'])).toBe(false)
    expect(relAllowed('specialization', EL['node'], EL['device'])).toBe(false)
    expect(relAllowed('assignment', EL['data-object'], EL['application-function'])).toBe(false)
  })
  it('flags unknown IDs, duplicates and invalid pairs', () => {
    const m = parseText('group g "G"\n  component a "A"\n    data-object d "D"\n  component a "Again"\nx -> a\na -> d\na -> d').model
    const msgs = validate(m).map((i) => i.msg).join('\n')
    expect(msgs).toMatch(/“a” is used twice/)
    expect(msgs).toMatch(/from “x”: no element/)
    expect(msgs).toMatch(/Flow from Application Component “A” to Data Object “D” isn’t allowed/)
    expect(msgs).toMatch(/Duplicate relationship a → d/)
  })
  it('lets a group and a system share an ID, as Chalkimate does', () => {
    const m = parseText('group fin "Finance"\n  component fin "Finance System"\nactor u "User" near=fin\nfin serving u').model
    expect(index(m).get('fin')?.kind).toBe('component')
    expect(validate(m).every((i) => i.level === 'warn')).toBe(true)
  })
  it('guesses element types from captions', () => {
    expect(guessKind('Store colleagues')).toBe('actor')
    expect(guessKind('Orders database')).toBe('node')
    expect(guessKind('Warehouse handheld')).toBe('device')
    expect(guessKind('Hub VNet')).toBe('network')
    expect(guessKind('Payments API')).toBe('component')
  })
})

describe('layout and routing', () => {
  it('stacks bands: business, application, technology, legend', () => {
    const { L } = routed
    const band = (n: string) => L.boxes.find((b) => b.id === `_band_${n}`)!
    expect(band('business').y).toBeLessThan(band('application').y)
    expect(band('application').y + band('application').h).toBeLessThan(band('technology').y)
    expect(band('technology').y + band('technology').h).toBeLessThanOrEqual(L.legend.y)
  })
  it('places groups by Row and Order', () => {
    const { L } = routed
    const g = (id: string) => L.byId.get(`_group_${id}`)!
    expect(g('sales').x).toBeLessThan(g('stores').x)
    expect(g('stores').x).toBeLessThan(g('pay').x)
    expect(g('sales').y).toBeLessThan(g('supply').y)
  })
  it('keeps every box inside its parent and boxes from overlapping', () => {
    const { L } = routed
    for (const b of L.boxes) {
      if (!b.parent) continue
      const p = L.byId.get(b.parent)!
      expect(b.x >= p.x && b.y >= p.y && b.x + b.w <= p.x + p.w + 0.5 && b.y + b.h <= p.y + p.h + 0.5).toBe(true)
    }
    const leaves = L.boxes.filter((b) => ['function', 'actor', 'tech'].includes(b.kind))
    for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
      const a = leaves[i], b = leaves[j]
      expect(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y).toBe(true)
    }
  })
  it('lists only the element and relationship types used in the legend', () => {
    const { L } = routed
    expect(L.legend.elements).toEqual(expect.arrayContaining(['business-actor', 'application-component', 'application-function', 'application-service', 'application-interface', 'node', 'device', 'system-software', 'communication-network', 'artifact', 'grouping']))
    expect(L.legend.elements).not.toContain('business-function')
    expect(L.legend.relations).toEqual(['flow', 'serving', 'realization'])
    const withBf = layout(parseText('group g "G"\n  component c "C"\nbusiness-function bf "Sell"\nc serving bf').model)
    expect(withBf.legend.elements).toContain('business-function')
  })
  it('routes the sample with no failed lines and no line through a box', () => {
    const { R, L, P } = routed
    expect(R.filter((r) => !r.ok)).toEqual([])
    expect(crossings(R, L.obstacles, P.ends)).toBe(0)
    for (const r of R) for (let k = 1; k < r.points.length; k++) {
      const [a, b] = [r.points[k - 1], r.points[k]]
      expect(Math.abs(a[0] - b[0]) < 0.01 || Math.abs(a[1] - b[1]) < 0.01).toBe(true) // orthogonal
    }
  })
  it('glues line ends to the box edges', () => {
    const { R, P, L } = routed
    for (const r of R) {
      const rel = P.rels.find((x) => x.id === r.id)!
      const a = L.byId.get(rel.from)!, s = r.points[0]
      const onEdge = (Math.abs(s[0] - a.x) < 0.5 || Math.abs(s[0] - a.x - a.w) < 0.5) && s[1] >= a.y && s[1] <= a.y + a.h || (Math.abs(s[1] - a.y) < 0.5 || Math.abs(s[1] - a.y - a.h) < 0.5) && s[0] >= a.x && s[0] <= a.x + a.w
      expect(onEdge).toBe(true)
    }
  })
  it('merges collinear points and puts labels on the middle segment', () => {
    expect(simplify([[0, 0], [5, 0], [10, 0], [10, 5], [10, 10]])).toEqual([[0, 0], [10, 0], [10, 10]])
    expect(labelAt([[0, 0], [200, 0], [200, 10]])).toEqual({ x: 100, y: 0 })
  })
  it('falls back to a Z route when there is no path', () => {
    const r = route({ width: 400, height: 200, step: 5, clearance: 5, obstacles: [{ x: 10, y: 10, w: 40, h: 40 }, { x: 300, y: 10, w: 40, h: 40 }, { x: 150, y: 0, w: 20, h: 200 }], edges: [{ id: 'e', from: { x: 10, y: 10, w: 40, h: 40 }, to: { x: 300, y: 10, w: 40, h: 40 } }] })
    expect(r[0].ok).toBe(false)
    expect(r[0].points.length).toBeGreaterThanOrEqual(2)
  })
})

describe('drawing', () => {
  it('draws the notation for every element type', () => {
    for (const e of Object.keys(EL)) if (e !== 'grouping') expect(icon(e, 0, 0, '#fff')).toMatch(/<g transform/)
  })
  it('wraps long names and adds an ellipsis', () => {
    expect(wrap('Manage Schedules & Timetables', 100, 11)).toEqual(['Manage Schedules', '& Timetables'])
    expect(wrap('a b c d e f g h i j k l m n o p', 10, 11, 2)[1]).toMatch(/…$/)
  })
  it('renders both styles with the right line ends', () => {
    const { m, L, P, R } = routed
    const svg = renderSvg(m, L, R, P, { style: 'archimate', palette: 'standard', showLabels: true })
    expect(svg).toMatch(/^<svg/)
    expect(svg).toContain('marker-end="url(#mk-fill)"') // flow
    expect(svg).toContain('marker-end="url(#mk-tri)"') // realization
    expect(svg).toContain('#B5FFFF') // application colour
    expect(svg).toContain('Card payment')
    expect(svg).toContain('registered trademark of The Open Group')
    const col = renderSvg(m, L, R, P, { style: 'coloured', palette: 'chalkimate', showLabels: false })
    expect(col).toContain('#1E6FD9')
    expect(col).not.toContain('Card payment')
  })
})

describe('exports', () => {
  it('writes Exchange XML with nested nodes and bendpoints', () => {
    const { m, L, P, R } = routed
    const x = exchangeXml(m, L, R, P, 'standard')
    expect(x).toContain('xmlns="http://www.opengroup.org/xsd/archimate/3.0/"')
    expect(x).toContain('xsi:type="ApplicationComponent"')
    expect(x).toContain('xsi:type="Grouping"')
    expect(x).toMatch(/<relationship identifier="id-r0" source="id-web_bask" target="id-psp_auth" xsi:type="Flow"><name xml:lang="en">Card payment<\/name>/)
    expect(x).toContain('<bendpoint x=')
    expect((x.match(/<node /g) ?? []).length).toBe((x.match(/<\/node>/g) ?? []).length)
    // identifiers are unique
    const ids = [...x.matchAll(/identifier="([^"]+)"/g)].map((r) => r[1])
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('writes draw.io with ArchiMate shapes, nesting and waypoints', () => {
    const { m, L, P, R } = routed
    const d = drawioXml(m, L, R, P, 'standard', 'archimate')
    expect(d).toContain('shape=mxgraph.archimate3.application;appType=comp')
    expect(d).toMatch(/<mxCell id="c_web_cat"[^>]*parent="c_web"/)
    expect(d).toContain('<Array as="points">')
    expect(d).toMatch(/^<mxfile/)
  })
  it('writes PlantUML and C4', () => {
    const { m, P } = routed
    const pu = plantumlArchimate(m, P)
    expect(pu).toContain('!include <archimate/Archimate>')
    expect(pu).toContain('Application_Component(web, "Web Shop")')
    expect(pu).toContain('Rel_Flow(web_bask, psp_auth, "Card payment")')
    expect(pu).toContain('Rel_Serving(web, customer)')
    const c = c4Model(m, P)
    expect(c.rels.find((r) => r.from === 'customer' && r.to === 'web')?.label).toBe('Uses')
    expect(c.rels.find((r) => r.from === 'web' && r.to === 'psp')?.label).toBe('Card payment')
    const mm = mermaidC4(m, P, 'container')
    expect(mm).toMatch(/^C4Container/)
    expect(mm).toContain('System_Boundary(b_sales, "Online Sales") {')
    expect(mm).toContain('ContainerDb(dwh, "Data Warehouse"')
    expect(mermaidC4(m, P, 'context')).toMatch(/^C4Context[\s\S]*System\(web,/)
    expect(c4PlantUml(m, P, 'container')).toContain('!include <C4/C4_Container>')
  })
  it('makes unique safe identifiers', () => {
    const id = idMaker()
    expect([id('a-b'), id('a_b'), id('1x'), id('a-b')]).toEqual(['a_b', 'a_b_2', '_1x', 'a_b'])
  })
  it('round-trips share links through the URL fragment', async () => {
    const frag = await encodeShare(SAMPLE_TEXT)
    expect(frag).toMatch(/^m=[A-Za-z0-9_-]+$/)
    expect(frag.length).toBeLessThan(SAMPLE_TEXT.length)
    expect(await decodeShare(`#${frag}`)).toBe(SAMPLE_TEXT)
    expect(await decodeShare('#m=!!!')).toBeNull()
    expect(await decodeShare('#nothing')).toBeNull()
  })
})
