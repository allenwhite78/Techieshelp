// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest'
import { ExchangeError, PROP_NOTE, PROP_TYPE, annotate, convertParsed, parseXml, readModel } from './exchange'
import { SAMPLE_OEF, reportCsv, reportMarkdown } from '../../apps/ArchiMate4Converter.logic'

const parse = (s: string) => parseXml(s, new DOMParser())

const ARCHI = `<?xml version="1.0" encoding="UTF-8"?>
<archimate:model xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:archimate="http://www.archimatetool.com/archimate" name="Fabrikam" id="id-m" version="5.0.0">
  <folder name="Business" id="f1" type="business">
    <element xsi:type="archimate:BusinessRole" name="Buyer" id="id-role"/>
    <element xsi:type="archimate:BusinessProcess" name="Buy" id="id-proc">
      <property key="Owner" value="Procurement"/>
    </element>
    <element xsi:type="archimate:Contract" name="Supplier contract" id="id-contract"/>
  </folder>
  <folder name="Other" id="f2" type="other">
    <element xsi:type="archimate:Junction" id="id-j" type="or"/>
  </folder>
  <folder name="Relations" id="f3" type="relations">
    <element xsi:type="archimate:AssignmentRelationship" id="id-r1" source="id-role" target="id-proc"/>
  </folder>
  <folder name="Views" id="f4" type="diagrams">
    <element xsi:type="archimate:ArchimateDiagramModel" name="Default View" id="id-v">
      <child xsi:type="archimate:DiagramModelArchimateObject" id="id-c" archimateElement="id-proc"><bounds x="1" y="1" width="120" height="55"/></child>
    </element>
  </folder>
</archimate:model>`

describe('ArchiMate exchange formats', () => {
  it('reads an Open Exchange model, keeping junctions aside and counting views', () => {
    const p = readModel(parse(SAMPLE_OEF))
    expect(p.format).toBe('open-exchange')
    expect(p.name).toBe('Contoso order handling (sample)')
    expect(p.junctions).toBe(1)
    expect(p.model.elements.find((e) => e.id === 'id-clerk')?.type).toBe('business-role')
    expect(p.model.relationships.find((r) => r.id === 'id-r1')?.type).toBe('assignment')
    expect(p.unknown).toEqual({})
  })

  it('converts the sample: changes, a choice, Gap → Assessment, and no unknown drops', () => {
    const { report } = convertParsed(readModel(parse(SAMPLE_OEF)))
    const to = (id: string) => [...report.changed, ...report.choices].find((l) => l.id === id)?.to
    expect(to('id-clerk')).toBe('Role')
    expect(to('id-handle')).toBe('Process')
    expect(to('id-ordering')).toBe('Service')
    expect(to('id-gap')).toBe('Assessment')
    expect(report.choices.map((l) => l.id)).toContain('id-agree')
    // The relationship to the junction is kept, not dropped as "unknown".
    expect(report.dropped.map((l) => l.id)).not.toContain('id-r9')
  })

  it('reads an Archi model: Contract, relationships, and skips views and junctions', () => {
    const p = readModel(parse(ARCHI))
    expect(p.format).toBe('archi')
    expect(p.name).toBe('Fabrikam')
    expect(p.views).toBe(1)
    expect(p.junctions).toBe(1)
    expect(p.model.elements.map((e) => e.type).sort()).toEqual(['business-contract', 'business-process', 'business-role'])
    expect(p.model.relationships).toEqual([{ id: 'id-r1', type: 'assignment', source: 'id-role', target: 'id-proc' }])
  })

  it('annotates an Archi file with properties, keeping existing ones and the view, and can run twice', () => {
    const doc = parse(ARCHI)
    const p = readModel(doc)
    const { annotations } = convertParsed(p)
    const once = annotate(doc, p.format, annotations, new XMLSerializer())
    const twice = annotate(parse(once), 'archi', annotations, new XMLSerializer())
    for (const xml of [once, twice]) {
      const d = parse(xml)
      const proc = Array.from(d.getElementsByTagName('element')).find((e) => e.getAttribute('id') === 'id-proc')!
      const props = Array.from(proc.getElementsByTagName('property')).map((e) => [e.getAttribute('key'), e.getAttribute('value')])
      expect(props[0]).toEqual(['Owner', 'Procurement'])
      expect(props.filter(([k]) => k === PROP_TYPE)).toEqual([[PROP_TYPE, 'Process']])
      expect(props.some(([k]) => k === PROP_NOTE)).toBe(true)
      expect(d.getElementsByTagName('child').length).toBe(1)
    }
    expect(once.startsWith('<?xml')).toBe(true)
  })

  it('annotates an Open Exchange file with property definitions before the views', () => {
    const withView = SAMPLE_OEF.replace('</model>', '<views><diagrams><view identifier="id-v" xsi:type="Diagram"><name xml:lang="en">V</name></view></diagrams></views></model>')
    const doc = parse(withView)
    const p = readModel(doc)
    const xml = annotate(doc, p.format, convertParsed(p).annotations, new XMLSerializer())
    const d = parse(xml)
    const names = Array.from(d.documentElement.children).map((c) => c.localName)
    expect(names.indexOf('propertyDefinitions')).toBe(names.indexOf('views') - 1)
    const again = readModel(d)
    expect(again.model.elements.length).toBe(p.model.elements.length)
    expect(xml).toContain('propid-techieshelp-archimate4-type')
    expect(xml.match(/<value xml:lang="en">Role<\/value>/g)?.length).toBe(1)
  })

  it('rejects files that are not ArchiMate 3.x, already version 4, or not XML', () => {
    expect(() => readModel(parse('<html><body/></html>'))).toThrow(ExchangeError)
    expect(() => parse('<model><unclosed></model>')).toThrow(ExchangeError)
    const v4 = SAMPLE_OEF.replace('xsi:type="BusinessProcess"', 'xsi:type="Process"')
    expect(() => readModel(parse(v4))).toThrow(/already uses ArchiMate 4/)
  })

  it('exports the report as safe CSV and Markdown', () => {
    const { report } = convertParsed(readModel(parse(SAMPLE_OEF)))
    const csv = reportCsv({ ...report, changed: [...report.changed, { id: 'x', name: '=HYPERLINK("bad")', from: 'A', to: 'B', note: 'n' }] })
    expect(csv.split('\r\n')[0]).toBe('Section,Identifier,Name,ArchiMate 3.2,ArchiMate 4,Note')
    expect(csv).toContain(`"'=HYPERLINK(""bad"")"`)
    expect(reportMarkdown(report, 'Contoso')).toContain('## Changed (')
  })
})
