/**
 * Builds a PowerPoint template (.pptx and .potx, 16:9) from a YAML content file in the house look.
 * Fourteen named layouts with real placeholders; slides fill them by name. Post-processing (jszip) applies
 * the house theme, adds the "TH Grid" table style, template file properties and the .potx content type.
 */
import JSZip from 'jszip'
import PptxGenJS from 'pptxgenjs'
import { HOUSE, patchTheme } from './house'
import { ICONS, iconPoints } from './icons'
import { repack } from './ooxml'

type Bullets = string[]
type Column = { heading: string; bullets: Bullets }
export type DeckSlide =
  | { layout: 'title'; label: string; title: string; subtitle: string; meta: string; notes: string }
  | { layout: 'section'; number: string; title: string; notes: string }
  | { layout: 'content'; title: string; bullets: Bullets; notes: string }
  | { layout: 'two' | 'comparison'; title: string; left: Column; right: Column; notes: string }
  | { layout: 'sidebar'; title: string; bullets: Bullets; sidebar: Column; notes: string }
  | { layout: 'number'; number: string; label: string; bullets: Bullets; notes: string }
  | { layout: 'timeline'; title: string; milestones: { when: string; what: string }[]; notes: string }
  | { layout: 'table'; title: string; columns: string[]; rows: string[][]; notes: string }
  | { layout: 'chart'; title: string; chart: { categories: string[]; series: { name: string; values: number[] }[]; valueTitle?: string }; commentary: Bullets; notes: string }
  | { layout: 'diagram'; title: string; caption: string; notes: string }
  | { layout: 'message'; label: string; message: string; attribution: string; notes: string }
  | { layout: 'agenda'; title: string; items: string[]; notes: string }
  | { layout: 'closing'; title: string; bullets: Bullets; notes: string }
  | { layout: 'toolkit'; title: string; notes: string }
export type DeckTemplate = { slug: string; name: string; format: 'powerpoint'; category: string; version: string; summary: string; slides: DeckSlide[] }

const W = 13.333
const H = 7.5
const X = 0.6
const CW = W - 2 * X
const TITLE_Y = 0.55
const BODY_Y = 1.6
const BODY_H = 5.0
const MILESTONES = 5

/** Layout names as they appear in PowerPoint's Layout menu. */
const L = {
  title: 'TH Title',
  section: 'TH Section divider',
  content: 'TH Title and content',
  two: 'TH Two content',
  comparison: 'TH Comparison',
  sidebar: 'TH Content and sidebar',
  number: 'TH Big number',
  timeline: 'TH Timeline',
  table: 'TH Table',
  chart: 'TH Chart',
  diagram: 'TH Diagram',
  message: 'TH Key message',
  agenda: 'TH Agenda',
  closing: 'TH Closing',
} as const

type Pres = InstanceType<typeof PptxGenJS>
type MasterObject = NonNullable<Parameters<Pres['defineSlideMaster']>[0]['objects']>[number]

function defineLayouts(pres: Pres) {
  const C = pres.SchemeColor
  const ph = (name: string, type: 'title' | 'body' | 'chart' | 'tbl', x: number, y: number, w: number, h: number, text: string, opts: Record<string, unknown> = {}): MasterObject =>
    ({ placeholder: { options: { name, type, x, y, w, h, margin: 0, valign: 'top', align: 'left', color: C.text1, fontSize: 18, ...opts }, text } }) as MasterObject
  const title = (opts: Record<string, unknown> = {}) => ph('title', 'title', X, TITLE_Y, CW, 0.8, 'Slide title', { fontSize: 28, bold: true, fontFace: '+mj-lt', valign: 'bottom', align: 'left', ...opts })
  const rule = (y = TITLE_Y - 0.12, w = 0.6): MasterObject => ({ rect: { x: X, y, w, h: 0.05, fill: { color: C.accent1 }, line: { color: C.accent1, width: 0 } } }) as MasterObject
  const footer: MasterObject[] = [{ text: { text: 'Template: techieshelp.com', options: { x: X, y: H - 0.45, w: 4, h: 0.3, fontSize: 8, color: C.text2, margin: 0, valign: 'middle' } } } as MasterObject]
  const slideNumber = { x: W - X - 0.8, y: H - 0.45, w: 0.8, h: 0.3, fontSize: 9, color: C.text2, align: 'right' as const, margin: 0 }
  const panel = (x: number, y: number, w: number, h: number): MasterObject => ({ rect: { x, y, w, h, fill: { color: C.background2 }, line: { color: C.background2, width: 0 }, rectRadius: 6 / 72 } }) as unknown as MasterObject
  const body = (name: string, x: number, y: number, w: number, h: number, text = 'Click to add text', opts: Record<string, unknown> = {}) => ph(name, 'body', x, y, w, h, text, opts)
  const heading = (name: string, x: number, y: number, w: number) => body(name, x, y, w, 0.45, 'Heading', { fontSize: 16, bold: true, color: C.accent1, fontFace: '+mj-lt' })
  const def = (key: keyof typeof L, objects: MasterObject[], opts: { bg?: string; number?: boolean } = {}) =>
    pres.defineSlideMaster({ title: L[key], background: { color: opts.bg ?? HOUSE.paper }, margin: [0.4, 0.6, 0.6, 0.6], objects: [...objects, ...footer], ...(opts.number === false ? {} : { slideNumber }) })

  def('title', [rule(2.35, 1.2), body('label', X, 2.6, CW, 0.4, 'LABEL', { fontSize: 12, bold: true, color: C.accent1, charSpacing: 3 }), ph('title', 'title', X, 3.0, CW, 1.2, 'Presentation title', { fontSize: 44, bold: true, fontFace: '+mj-lt', valign: 'top' }), body('subtitle', X, 4.25, CW * 0.8, 0.6, 'Subtitle', { fontSize: 20, color: C.text2, fontFace: '+mj-lt' }), body('meta', X, 5.6, CW, 0.4, 'Presenter · Date · Version', { fontSize: 12, color: C.text2 })], { number: false })
  def('section', [rule(2.75, 1.2), body('number', X, 3.0, 3, 1.0, '00', { fontSize: 54, bold: true, color: C.accent1, fontFace: '+mj-lt' }), ph('title', 'title', X, 4.05, CW, 1.0, 'Section title', { fontSize: 36, bold: true, fontFace: '+mj-lt', valign: 'top' })], { bg: HOUSE.panel })
  def('content', [rule(), title(), body('body', X, BODY_Y, CW, BODY_H)])
  const half = (CW - 0.6) / 2
  def('two', [rule(), title(), heading('leftHeading', X, BODY_Y, half), body('left', X, BODY_Y + 0.55, half, BODY_H - 0.55), heading('rightHeading', X + half + 0.6, BODY_Y, half), body('right', X + half + 0.6, BODY_Y + 0.55, half, BODY_H - 0.55)])
  def('comparison', [rule(), title(), panel(X, BODY_Y, half, BODY_H), panel(X + half + 0.6, BODY_Y, half, BODY_H), heading('leftHeading', X + 0.3, BODY_Y + 0.25, half - 0.6), body('left', X + 0.3, BODY_Y + 0.8, half - 0.6, BODY_H - 1.0), heading('rightHeading', X + half + 0.9, BODY_Y + 0.25, half - 0.6), body('right', X + half + 0.9, BODY_Y + 0.8, half - 0.6, BODY_H - 1.0)])
  const side = 3.9
  def('sidebar', [rule(), title(), body('body', X, BODY_Y, CW - side - 0.5, BODY_H), panel(W - X - side, BODY_Y, side, BODY_H), heading('sideHeading', W - X - side + 0.3, BODY_Y + 0.25, side - 0.6), body('side', W - X - side + 0.3, BODY_Y + 0.8, side - 0.6, BODY_H - 1.0, 'Click to add text', { fontSize: 14 })])
  def('number', [rule(1.75, 1.2), body('number', X, 2.0, CW, 1.6, '00', { fontSize: 96, bold: true, color: C.accent1, fontFace: '+mj-lt', valign: 'bottom' }), body('label', X, 3.7, CW, 0.6, 'What the number means', { fontSize: 22, color: C.text1, fontFace: '+mj-lt' }), body('body', X, 4.6, CW * 0.7, 1.6, 'Click to add text', { fontSize: 16, color: C.text2 })])
  const lineY = 3.9
  const step = CW / MILESTONES
  def('timeline', [
    rule(),
    title(),
    { line: { x: X, y: lineY, w: CW, h: 0, line: { color: C.text2, width: 1.5 } } } as MasterObject,
    ...Array.from({ length: MILESTONES }, (_, i) => [
      { rect: { x: X + i * step + 0.02, y: lineY - 0.11, w: 0.22, h: 0.22, fill: { color: C.accent1 }, line: { color: C.background1, width: 2 } } } as MasterObject,
      body(`when${i + 1}`, X + i * step, lineY - 1.0, step - 0.25, 0.6, 'When', { fontSize: 14, bold: true, color: C.accent1, valign: 'bottom' }),
      body(`what${i + 1}`, X + i * step, lineY + 0.35, step - 0.25, 1.6, 'Milestone', { fontSize: 15 }),
    ]).flat(),
  ])
  def('table', [rule(), title(), ph('table', 'tbl', X, BODY_Y, CW, BODY_H, 'Insert a table')])
  const chartW = CW * 0.66
  def('chart', [rule(), title(), ph('chart', 'chart', X, BODY_Y, chartW, BODY_H, 'Insert a chart'), panel(X + chartW + 0.4, BODY_Y, CW - chartW - 0.4, BODY_H), body('commentary', X + chartW + 0.7, BODY_Y + 0.3, CW - chartW - 1.0, BODY_H - 0.6, 'Commentary', { fontSize: 15 })])
  const grid: MasterObject[] = []
  for (let gx = X; gx <= W - X + 0.001; gx += 0.5) grid.push({ line: { x: gx, y: BODY_Y, w: 0, h: 4.5, line: { color: 'E8ECF1', width: 0.5 } } } as MasterObject)
  for (let gy = BODY_Y; gy <= BODY_Y + 4.5 + 0.001; gy += 0.5) grid.push({ line: { x: X, y: gy, w: CW, h: 0, line: { color: 'E8ECF1', width: 0.5 } } } as MasterObject)
  def('diagram', [rule(), title(), ...grid, body('caption', X, BODY_Y + 4.65, CW, 0.4, 'Figure caption', { fontSize: 12, italic: true, color: C.text2 })])
  def('message', [rule(1.95, 1.2), body('label', X, 2.2, CW, 0.4, 'LABEL', { fontSize: 12, bold: true, color: C.accent1, charSpacing: 3 }), body('message', X, 2.7, CW * 0.85, 2.4, 'Key message', { fontSize: 32, fontFace: '+mj-lt', bold: true }), body('attribution', X, 5.3, CW, 0.5, 'Attribution', { fontSize: 16, color: C.text2 })])
  def('agenda', [rule(), title(), body('body', X, BODY_Y, CW * 0.6, BODY_H, 'Agenda item', { fontSize: 20 })])
  def('closing', [rule(), title(), body('body', X, BODY_Y, CW * 0.75, BODY_H - 1.0, 'Next step', { fontSize: 20 }), body('contact', X, BODY_Y + BODY_H - 0.6, CW, 0.4, 'Questions to: [name, email]', { fontSize: 12, color: C.text2 })])
}

/** Text runs: [bracketed prompts] in the accent colour so they stand out until replaced. */
function runs(pres: Pres, text: string, base: Record<string, unknown> = {}) {
  return text
    .split(/(\[[^\]]+\])/g)
    .filter(Boolean)
    .map((t) => ({ text: t, options: { ...base, ...(t.startsWith('[') ? { color: pres.SchemeColor.accent1 } : {}) } }))
}

function bulletRuns(pres: Pres, items: string[], opts: { numbered?: boolean } = {}) {
  const out: { text: string; options: Record<string, unknown> }[] = []
  items.forEach((item, i) => {
    // Paragraph options go on every run of the item, or pptxgenjs splits it into unbulleted paragraphs.
    const para = { bullet: opts.numbered ? { type: 'number' } : { indent: 18 }, paraSpaceAfter: 10 }
    const r: { text: string; options: Record<string, unknown> }[] = runs(pres, item).map((x) => ({ ...x, options: { ...x.options, ...para } }))
    if (i < items.length - 1) r[r.length - 1]!.options = { ...r[r.length - 1]!.options, breakLine: true }
    out.push(...r)
  })
  return out
}

function addSlides(pres: Pres, t: DeckTemplate) {
  const C = pres.SchemeColor
  for (const s of t.slides) {
    if (s.layout === 'toolkit') {
      const slide = pres.addSlide({ masterName: L.diagram })
      slide.addText(s.title, { placeholder: 'title' })
      slide.addText('Editable line icons. Copy, resize, and recolour with Shape Outline.', { placeholder: 'caption' })
      const names = Object.keys(ICONS)
      const cols = 13
      const size = 0.5
      const gapX = CW / cols
      names.forEach((name, i) => {
        const x = X + (i % cols) * gapX + (gapX - size) / 2
        const y = BODY_Y + 0.35 + Math.floor(i / cols) * 1.05
        slide.addShape('custGeom' as never, { x, y, w: size, h: size, points: iconPoints(name, size), line: { color: C.text1, width: 1.5 }, objectName: `Icon: ${name}` } as never)
        slide.addText(name, { x: x - 0.25, y: y + size + 0.08, w: size + 0.5, h: 0.25, fontSize: 8, color: C.text2, align: 'center', margin: 0, isTextBox: true, objectName: `Label: ${name}` })
      })
      slide.addNotes(s.notes)
      continue
    }
    const slide = pres.addSlide({ masterName: L[s.layout] })
    const put = (placeholder: string, text: string | ReturnType<typeof runs>) => slide.addText(typeof text === 'string' ? runs(pres, text) : text, { placeholder })
    switch (s.layout) {
      case 'title':
        put('label', s.label.toUpperCase())
        put('title', s.title)
        put('subtitle', s.subtitle)
        put('meta', s.meta)
        break
      case 'section':
        put('number', s.number)
        put('title', s.title)
        break
      case 'content':
      case 'closing':
        put('title', s.title)
        put('body', bulletRuns(pres, s.bullets))
        break
      case 'agenda':
        put('title', s.title)
        put('body', bulletRuns(pres, s.items, { numbered: true }))
        break
      case 'two':
      case 'comparison':
        put('title', s.title)
        put('leftHeading', s.left.heading)
        put('left', bulletRuns(pres, s.left.bullets))
        put('rightHeading', s.right.heading)
        put('right', bulletRuns(pres, s.right.bullets))
        break
      case 'sidebar':
        put('title', s.title)
        put('body', bulletRuns(pres, s.bullets))
        put('sideHeading', s.sidebar.heading)
        put('side', bulletRuns(pres, s.sidebar.bullets))
        break
      case 'number':
        put('number', s.number)
        put('label', s.label)
        put('body', bulletRuns(pres, s.bullets))
        break
      case 'timeline':
        put('title', s.title)
        if (s.milestones.length > MILESTONES) throw new Error(`${t.slug}: timeline holds ${MILESTONES} milestones`)
        s.milestones.forEach((m, i) => {
          put(`when${i + 1}`, m.when)
          put(`what${i + 1}`, m.what)
        })
        break
      case 'table': {
        put('title', s.title)
        const weight = s.columns.map((c, i) => Math.max(c.length, ...s.rows.map((r) => (r[i] ?? '').length), 8))
        const sum = weight.reduce((a, b) => a + b, 0)
        const line = { type: 'solid' as const, pt: 0.75, color: HOUSE.line }
        const none = { type: 'none' as const }
        const head = s.columns.map((c) => ({ text: c, options: { bold: true, fill: { color: HOUSE.cyanTint }, color: C.text1, border: [line, none, { type: 'solid' as const, pt: 1.5, color: HOUSE.cyan }, none] } }))
        const body = s.rows.map((r) => r.map((cell) => ({ text: runs(pres, cell), options: { border: [none, none, line, none] } })))
        slide.addTable([head, ...body] as never, { placeholder: 'table', x: X, y: BODY_Y, w: CW, colW: weight.map((w) => (w / sum) * CW), fontSize: 14, color: C.text1, margin: [0.08, 0.1, 0.08, 0.1], valign: 'middle', fontFace: '+mn-lt', rowH: 0.5 } as never)
        break
      }
      case 'chart':
        put('title', s.title)
        slide.addChart(
          pres.ChartType.bar,
          s.chart.series.map((x) => ({ name: x.name, labels: s.chart.categories, values: x.values })),
          {
            placeholder: 'chart',
            barDir: 'col',
            barGrouping: 'stacked',
            chartColors: [C.accent1, C.accent2, C.accent3],
            showLegend: true,
            legendPos: 'b',
            legendFontFace: '+mn-lt',
            legendFontSize: 12,
            showValue: true,
            dataLabelPosition: 'ctr',
            dataLabelColor: HOUSE.paper,
            dataLabelFontFace: '+mn-lt',
            dataLabelFontSize: 11,
            catAxisLabelFontFace: '+mn-lt',
            valAxisLabelFontFace: '+mn-lt',
            catAxisLabelColor: HOUSE.muted,
            valAxisLabelColor: HOUSE.muted,
            valGridLine: { color: HOUSE.line, size: 0.5 },
            catGridLine: { style: 'none' },
            showValAxisTitle: Boolean(s.chart.valueTitle),
            valAxisTitle: s.chart.valueTitle ?? '',
            valAxisTitleFontFace: '+mn-lt',
            valAxisTitleColor: HOUSE.muted,
            valAxisTitleFontSize: 11,
          } as never,
        )
        put('commentary', bulletRuns(pres, s.commentary))
        break
      case 'diagram':
        put('title', s.title)
        put('caption', s.caption)
        break
      case 'message':
        put('label', s.label.toUpperCase())
        put('message', s.message)
        put('attribution', s.attribution)
        break
    }
    slide.addNotes(s.notes)
  }
}

const TH_GRID_ID = '{6E25E649-3F16-4E02-A733-19D2CDBF48F0}'
const TH_GRID = `<a:tblStyle styleId="${TH_GRID_ID}" styleName="TH Grid"><a:wholeTbl><a:tcTxStyle><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:left><a:ln><a:noFill/></a:ln></a:left><a:right><a:ln><a:noFill/></a:ln></a:right><a:top><a:ln w="9525"><a:solidFill><a:srgbClr val="${HOUSE.line}"/></a:solidFill></a:ln></a:top><a:bottom><a:ln w="9525"><a:solidFill><a:srgbClr val="${HOUSE.line}"/></a:solidFill></a:ln></a:bottom><a:insideH><a:ln w="9525"><a:solidFill><a:srgbClr val="${HOUSE.line}"/></a:solidFill></a:ln></a:insideH><a:insideV><a:ln><a:noFill/></a:ln></a:insideV></a:tcBdr><a:fill><a:noFill/></a:fill></a:tcStyle></a:wholeTbl><a:firstRow><a:tcTxStyle b="on"><a:fontRef idx="minor"><a:prstClr val="black"/></a:fontRef><a:schemeClr val="dk1"/></a:tcTxStyle><a:tcStyle><a:tcBdr><a:bottom><a:ln w="19050"><a:solidFill><a:schemeClr val="accent1"/></a:solidFill></a:ln></a:bottom></a:tcBdr><a:fill><a:solidFill><a:schemeClr val="accent1"><a:lumMod val="10000"/><a:lumOff val="90000"/></a:schemeClr></a:solidFill></a:fill></a:tcStyle></a:firstRow></a:tblStyle>`

const P_MAIN = 'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml'
const P_TEMPLATE = 'application/vnd.openxmlformats-officedocument.presentationml.template.main+xml'

async function finishDeck(buf: Buffer, kind: 'pptx' | 'potx', mark: string): Promise<Buffer> {
  const zip = await JSZip.loadAsync(buf)
  const edit = async (name: string, fn: (s: string) => string) => {
    const f = zip.file(name)
    if (!f) throw new Error(`${name} missing`)
    zip.file(name, fn(await f.async('string')))
  }
  for (const n of Object.keys(zip.files).filter((n) => /^ppt\/theme\/theme\d+\.xml$/.test(n))) await edit(n, patchTheme)
  await edit('ppt/tableStyles.xml', (s) => {
    const withDefault = s.replace(/def="[^"]*"/, `def="${TH_GRID_ID}"`)
    return /<a:tblStyleLst[^>]*\/>/.test(withDefault) ? withDefault.replace(/<a:tblStyleLst([^>]*)\/>/, `<a:tblStyleLst$1>${TH_GRID}</a:tblStyleLst>`) : withDefault.replace('</a:tblStyleLst>', `${TH_GRID}</a:tblStyleLst>`)
  })
  for (const n of Object.keys(zip.files).filter((n) => /^ppt\/slides\/slide\d+\.xml$/.test(n))) {
    await edit(n, (s) => s.replace(/<a:tblPr\/>/g, `<a:tblPr firstRow="1"><a:tableStyleId>${TH_GRID_ID}</a:tableStyleId></a:tblPr>`))
  }
  await edit('docProps/app.xml', (s) => s.replace(/(<Properties[^>]*>)/, `$1<Template>${mark}</Template>`))
  await edit('docProps/core.xml', (s) => s.replace(/<cp:lastModifiedBy>[^<]*<\/cp:lastModifiedBy>/, '<cp:lastModifiedBy></cp:lastModifiedBy>').replace(/<dc:creator>[^<]*<\/dc:creator>/, '<dc:creator></dc:creator>'))
  if (kind === 'potx') await edit('[Content_Types].xml', (s) => s.replace(P_MAIN, P_TEMPLATE))
  return repack(zip)
}

export async function buildPowerPoint(t: DeckTemplate, kind: 'pptx' | 'potx'): Promise<Buffer> {
  const pres = new PptxGenJS()
  pres.layout = 'LAYOUT_WIDE'
  pres.theme = { headFontFace: HOUSE.headFont, bodyFontFace: HOUSE.bodyFont }
  pres.title = t.name
  pres.subject = t.summary
  pres.author = ''
  pres.company = ''
  defineLayouts(pres)
  addSlides(pres, t)
  const buf = (await pres.write({ outputType: 'nodebuffer' })) as Buffer
  return finishDeck(buf, kind, `techieshelp.com ${t.name} v${t.version}`)
}
