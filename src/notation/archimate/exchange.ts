/**
 * Read ArchiMate 3.x models from the two common file formats, and write the 3.2 → 4 conversion back into them
 * as properties (SEO quick win E.2, the ArchiMate 4 converter page).
 *
 * - The Open Group ArchiMate Model Exchange File Format (`.xml`, namespace http://www.opengroup.org/xsd/archimate/3.0/).
 * - Archi's own `.archimate` files.
 *
 * There is no published exchange format for ArchiMate 4 yet, so we don't write a "version 4" file a tool might
 * reject. Instead the original file comes back unchanged except for two properties on each affected concept
 * ("ArchiMate 4 type" and "ArchiMate 4 note"). It stays a valid 3.x file that re-imports into Archi and other
 * tools, where the properties can be filtered, coloured or scripted on.
 *
 * Works on any DOM `Document` (the browser's DOMParser, or happy-dom in tests). Never fetches anything:
 * DOMParser doesn't load external entities or DTDs.
 */
import { ELEMENTS, ELEMENT, RELATIONS } from './catalogue'
import { convert32to4, type ArchiModel, type ConversionReport } from './convert'

export const MAX_FILE_BYTES = 15 * 1024 * 1024
export type ExchangeFormat = 'open-exchange' | 'archi'
export const FORMAT_LABEL: Record<ExchangeFormat, string> = { 'open-exchange': 'Open Exchange (.xml)', archi: 'Archi (.archimate)' }

const XSI = 'http://www.w3.org/2001/XMLSchema-instance'
const OEF_NS = /^http:\/\/www\.opengroup\.org\/xsd\/archimate(\/3\.\d)?\/?$/
const ARCHI_NS = 'http://www.archimatetool.com/archimate'
export const PROP_TYPE = 'ArchiMate 4 type'
export const PROP_NOTE = 'ArchiMate 4 note'

/** File-format type name ↔ catalogue key, e.g. BusinessActor ↔ business-actor. Contract is the one oddity. */
const exchangeName = (key: string) => (key === 'business-contract' ? 'Contract' : ELEMENT[key]!.label.replace(/\s+/g, ''))
const ELEMENT_BY_NAME = new Map(ELEMENTS.map((e) => [exchangeName(e.key), e.key]))
const RELATION_BY_NAME = new Map(RELATIONS.map((r) => [r.label, r.key]))
const ARCHIMATE_4_ONLY = new Set(ELEMENTS.filter((e) => e.domain['4'] && !e.domain['3.2']).map((e) => exchangeName(e.key)))

export type ParsedModel = {
  format: ExchangeFormat
  name: string
  model: ArchiModel
  /** Junctions are kept as they are: they exist in both versions and aren't in the element catalogue. */
  junctions: number
  views: number
  /** Element type names we didn't recognise (counted by name). */
  unknown: Record<string, number>
}

export class ExchangeError extends Error {}

const xsiType = (el: Element): string => el.getAttributeNS(XSI, 'type') ?? el.getAttribute('xsi:type') ?? ''
const childrenNamed = (el: Element, local: string) => Array.from(el.children).filter((c) => c.localName === local)
const textOf = (el: Element, local: string) => childrenNamed(el, local)[0]?.textContent?.trim() ?? ''

export function parseXml(text: string, parser: DOMParser): Document {
  if (text.length > MAX_FILE_BYTES) throw new ExchangeError('That file is over 15 MB. Split the model or export a smaller part of it.')
  const doc = parser.parseFromString(text, 'application/xml')
  if (doc.getElementsByTagName('parsererror').length || !doc.documentElement) throw new ExchangeError('That isn’t well-formed XML. Check that you pasted or opened the whole file.')
  return doc
}

export function detectFormat(doc: Document): ExchangeFormat {
  const root = doc.documentElement
  if (root.localName === 'model' && root.namespaceURI === ARCHI_NS) return 'archi'
  if (root.localName === 'model' && OEF_NS.test(root.namespaceURI ?? '')) return 'open-exchange'
  throw new ExchangeError('This doesn’t look like an ArchiMate model. Use an Open Exchange file (.xml) or an Archi model (.archimate).')
}

/** Read the model's elements and relationships. Views are counted, not read: they only refer to concepts. */
export function readModel(doc: Document): ParsedModel {
  const format = detectFormat(doc)
  const root = doc.documentElement
  const model: ArchiModel = { version: '3.2', elements: [], relationships: [] }
  const unknown: Record<string, number> = {}
  let junctions = 0, views = 0
  const fourOnly: string[] = []

  const addElement = (id: string, typeName: string, name: string) => {
    if (ARCHIMATE_4_ONLY.has(typeName)) fourOnly.push(typeName)
    const key = ELEMENT_BY_NAME.get(typeName)
    if (!key) unknown[typeName] = (unknown[typeName] ?? 0) + 1
    model.elements.push({ id, type: key ?? typeName, name })
  }
  const addRelationship = (id: string, typeName: string, source: string, target: string, name: string) => {
    model.relationships.push({ id, type: RELATION_BY_NAME.get(typeName) ?? typeName, source, target, ...(name ? { name } : {}) })
  }

  if (format === 'open-exchange') {
    for (const el of Array.from(root.getElementsByTagNameNS(root.namespaceURI, 'element'))) {
      const t = xsiType(el)
      if (t === 'AndJunction' || t === 'OrJunction') { junctions++; continue }
      addElement(el.getAttribute('identifier') ?? '', t, textOf(el, 'name'))
    }
    for (const el of Array.from(root.getElementsByTagNameNS(root.namespaceURI, 'relationship'))) {
      addRelationship(el.getAttribute('identifier') ?? '', xsiType(el), el.getAttribute('source') ?? '', el.getAttribute('target') ?? '', textOf(el, 'name'))
    }
    views = root.getElementsByTagNameNS(root.namespaceURI, 'view').length
  } else {
    for (const el of Array.from(doc.getElementsByTagName('element'))) {
      const t = xsiType(el).replace(/^archimate:/, '')
      if (/Model$/.test(t)) { views++; continue } // DiagramModel, SketchModel, CanvasModel
      if (t === 'Junction') { junctions++; continue }
      if (/Relationship$/.test(t)) {
        addRelationship(el.getAttribute('id') ?? '', t.replace(/Relationship$/, ''), el.getAttribute('source') ?? '', el.getAttribute('target') ?? '', el.getAttribute('name') ?? '')
        continue
      }
      addElement(el.getAttribute('id') ?? '', t, el.getAttribute('name') ?? '')
    }
  }

  if (fourOnly.length) throw new ExchangeError(`This model already uses ArchiMate 4 elements (${[...new Set(fourOnly)].join(', ')}), so there’s nothing to convert.`)
  if (!model.elements.length && !junctions) throw new ExchangeError('No ArchiMate elements found in this file.')
  const name = format === 'archi' ? root.getAttribute('name') ?? '' : textOf(root, 'name')
  return { format, name, model, junctions, views, unknown }
}

/** What each affected concept gets: its ArchiMate 4 type (or what to do) and why. */
export type Annotation = { type: string; note: string }

export function annotationsFrom(report: ConversionReport): Map<string, Annotation> {
  const out = new Map<string, Annotation>()
  for (const l of report.changed) out.set(l.id, { type: l.to ?? '', note: l.note })
  for (const l of report.choices) out.set(l.id, { type: l.to ?? '', note: l.note })
  for (const l of report.dropped) out.set(l.id, { type: 'Remove (no ArchiMate 4 equivalent)', note: l.note })
  for (const l of report.check) out.set(l.id, { type: 'Check', note: l.note })
  return out
}

/** Convert a parsed model: the 3.2 → 4 report plus the per-concept annotations. */
export function convertParsed(p: ParsedModel) {
  const { report } = convert32to4(p.model)
  return { report, annotations: annotationsFrom(report) }
}

/**
 * The original file with the annotations added as properties. Everything else, including views, layout and
 * existing properties, is left as it was. Existing "ArchiMate 4 …" properties are replaced, so running it twice
 * is safe.
 */
export function annotate(doc: Document, format: ExchangeFormat, notes: Map<string, Annotation>, serializer: XMLSerializer): string {
  const root = doc.documentElement
  if (format === 'archi') {
    for (const el of Array.from(doc.getElementsByTagName('element'))) {
      const a = notes.get(el.getAttribute('id') ?? '')
      if (!a) continue
      for (const p of childrenNamed(el, 'property')) if (p.getAttribute('key') === PROP_TYPE || p.getAttribute('key') === PROP_NOTE) el.removeChild(p)
      for (const [key, value] of [[PROP_TYPE, a.type], [PROP_NOTE, a.note]] as const) {
        const p = doc.createElementNS(el.namespaceURI, 'property')
        p.setAttribute('key', key)
        p.setAttribute('value', value)
        el.appendChild(p)
      }
    }
    return withDeclaration(serializer.serializeToString(doc))
  }

  const ns = root.namespaceURI
  const mk = (local: string) => doc.createElementNS(ns, local)
  // One property definition per property name, reusing any with the same name.
  let defs = childrenNamed(root, 'propertyDefinitions')[0]
  if (!defs) {
    defs = mk('propertyDefinitions')
    const views = childrenNamed(root, 'views')[0]
    if (views) root.insertBefore(defs, views)
    else root.appendChild(defs)
  }
  const used = new Set(Array.from(doc.getElementsByTagNameNS(ns, '*')).map((e) => e.getAttribute('identifier')).filter(Boolean))
  const defFor = (label: string, wanted: string): string => {
    const found = childrenNamed(defs!, 'propertyDefinition').find((d) => textOf(d, 'name') === label)
    if (found) return found.getAttribute('identifier') ?? wanted
    let id = wanted, n = 2
    while (used.has(id)) id = `${wanted}-${n++}`
    used.add(id)
    const d = mk('propertyDefinition')
    d.setAttribute('identifier', id)
    d.setAttribute('type', 'string')
    const nm = mk('name')
    nm.textContent = label
    d.appendChild(nm)
    defs!.appendChild(d)
    return id
  }
  const typeRef = defFor(PROP_TYPE, 'propid-techieshelp-archimate4-type')
  const noteRef = defFor(PROP_NOTE, 'propid-techieshelp-archimate4-note')

  const concepts = [...Array.from(root.getElementsByTagNameNS(ns, 'element')), ...Array.from(root.getElementsByTagNameNS(ns, 'relationship'))]
  for (const el of concepts) {
    const a = notes.get(el.getAttribute('identifier') ?? '')
    if (!a) continue
    let props = childrenNamed(el, 'properties')[0]
    if (!props) { props = mk('properties'); el.appendChild(props) }
    for (const p of childrenNamed(props, 'property')) {
      const ref = p.getAttribute('propertyDefinitionRef')
      if (ref === typeRef || ref === noteRef) props.removeChild(p)
    }
    for (const [ref, value] of [[typeRef, a.type], [noteRef, a.note]] as const) {
      const p = mk('property')
      p.setAttribute('propertyDefinitionRef', ref)
      const v = mk('value')
      v.setAttributeNS('http://www.w3.org/XML/1998/namespace', 'xml:lang', 'en')
      v.textContent = value
      p.appendChild(v)
      props.appendChild(p)
    }
  }
  if (!childrenNamed(defs, 'propertyDefinition').length) root.removeChild(defs)
  return withDeclaration(serializer.serializeToString(doc))
}

const withDeclaration = (xml: string) => (xml.startsWith('<?xml') ? xml : `<?xml version="1.0" encoding="UTF-8"?>\n${xml}`)
