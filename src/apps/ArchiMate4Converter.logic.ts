/**
 * ArchiMate 4 converter tool (SEO quick win E.2): sample model and report exports. Parsing and conversion live
 * in src/notation/archimate (exchange.ts, convert.ts) so the Studio and generator share them.
 */
import type { ConversionReport } from '../notation/archimate'

/** A small fictional ArchiMate 3.2 model (Contoso) in the Open Exchange format, touching every kind of change. */
export const SAMPLE_OEF = `<?xml version="1.0" encoding="UTF-8"?>
<model xmlns="http://www.opengroup.org/xsd/archimate/3.0/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.opengroup.org/xsd/archimate/3.0/ http://www.opengroup.org/xsd/archimate/3.1/archimate3_Diagram.xsd" identifier="id-contoso-orders">
  <name xml:lang="en">Contoso order handling (sample)</name>
  <elements>
    <element identifier="id-customer" xsi:type="BusinessActor"><name xml:lang="en">Customer</name></element>
    <element identifier="id-clerk" xsi:type="BusinessRole"><name xml:lang="en">Order clerk</name></element>
    <element identifier="id-handle" xsi:type="BusinessProcess"><name xml:lang="en">Handle order</name></element>
    <element identifier="id-ordering" xsi:type="BusinessService"><name xml:lang="en">Online ordering</name></element>
    <element identifier="id-agree" xsi:type="BusinessInteraction"><name xml:lang="en">Agree delivery slot</name></element>
    <element identifier="id-invoice" xsi:type="Representation"><name xml:lang="en">Printed invoice</name></element>
    <element identifier="id-crm" xsi:type="ApplicationComponent"><name xml:lang="en">Contoso CRM</name></element>
    <element identifier="id-ordersvc" xsi:type="ApplicationService"><name xml:lang="en">Order API</name></element>
    <element identifier="id-placed" xsi:type="ApplicationEvent"><name xml:lang="en">Order placed</name></element>
    <element identifier="id-gdpr" xsi:type="Constraint"><name xml:lang="en">Keep order data in the UK</name></element>
    <element identifier="id-gap" xsi:type="Gap"><name xml:lang="en">No self-service returns</name></element>
    <element identifier="id-now" xsi:type="Plateau"><name xml:lang="en">Today</name></element>
    <element identifier="id-next" xsi:type="Plateau"><name xml:lang="en">Next year</name></element>
    <element identifier="id-j" xsi:type="AndJunction" />
  </elements>
  <relationships>
    <relationship identifier="id-r1" source="id-clerk" target="id-handle" xsi:type="Assignment" />
    <relationship identifier="id-r2" source="id-handle" target="id-ordering" xsi:type="Realization" />
    <relationship identifier="id-r3" source="id-ordering" target="id-customer" xsi:type="Serving" />
    <relationship identifier="id-r4" source="id-crm" target="id-ordersvc" xsi:type="Realization" />
    <relationship identifier="id-r5" source="id-ordersvc" target="id-handle" xsi:type="Serving" />
    <relationship identifier="id-r6" source="id-placed" target="id-handle" xsi:type="Triggering" />
    <relationship identifier="id-r7" source="id-gap" target="id-now" xsi:type="Association" />
    <relationship identifier="id-r8" source="id-gap" target="id-next" xsi:type="Association" />
    <relationship identifier="id-r9" source="id-handle" target="id-j" xsi:type="Triggering" />
  </relationships>
</model>
`

type Row = { section: string; id: string; name: string; from: string; to: string; note: string }

const SECTIONS: [keyof Omit<ConversionReport, 'from' | 'to'>, string][] = [
  ['changed', 'Changed'],
  ['choices', 'Needs a choice'],
  ['dropped', 'No ArchiMate 4 equivalent'],
  ['check', 'Check this relationship'],
]

export function reportRows(r: ConversionReport): Row[] {
  return SECTIONS.flatMap(([k, section]) => r[k].map((l) => ({ section, id: l.id, name: l.name, from: l.from, to: l.to ?? '', note: l.note })))
}

const csvCell = (v: string) => {
  // Guard against formula injection when the CSV is opened in a spreadsheet.
  const safe = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v
  return /[",\n\r]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe
}

export function reportCsv(r: ConversionReport): string {
  const head = ['Section', 'Identifier', 'Name', 'ArchiMate 3.2', 'ArchiMate 4', 'Note']
  return [head, ...reportRows(r).map((x) => [x.section, x.id, x.name, x.from, x.to, x.note])].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n'
}

const md = (v: string) => v.replace(/\|/g, '\\|').replace(/\s+/g, ' ')

export function reportMarkdown(r: ConversionReport, modelName: string): string {
  const out = [`# ArchiMate 3.2 → 4 conversion report${modelName ? `: ${md(modelName)}` : ''}`, '', 'Made with the free ArchiMate 4 converter at https://techieshelp.com/apps/archimate-4-converter.', '']
  for (const [k, title] of SECTIONS) {
    const lines = r[k]
    out.push(`## ${title} (${lines.length})`, '')
    if (!lines.length) { out.push('None.', ''); continue }
    out.push('| Name | ArchiMate 3.2 | ArchiMate 4 | Note |', '|---|---|---|---|')
    for (const l of lines) out.push(`| ${md(l.name || l.id)} | ${md(l.from)} | ${md(l.to ?? '')} | ${md(l.note)} |`)
    out.push('')
  }
  return out.join('\n')
}

export function summaryCounts(r: ConversionReport, elementIds: string[]) {
  const touched = new Set([...r.changed, ...r.choices, ...r.dropped].map((l) => l.id))
  return { unchanged: elementIds.filter((id) => !touched.has(id)).length, changed: r.changed.length, choices: r.choices.length, dropped: r.dropped.length, check: r.check.length }
}
