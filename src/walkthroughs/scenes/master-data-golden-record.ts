import type { Scene } from '../types'

/**
 * No. 141 (handoff part 2 §3.9): master data management: the same customer held three ways in three systems, matched,
 * merged by survivorship rules into a golden record with a cross-reference, uncertain matches sent to a data
 * steward, and the result shared back. ArchiMate Data Objects, Application Components and a Business Role. Fictional.
 */
const R = { x: 20, w: 330, h: 90 }
export const masterDataGoldenRecord: Scene = {
  slug: 'master-data-golden-record',
  title: 'Master data management: the golden record',
  summary: 'How master data management turns three conflicting copies of one customer into a single golden record: matching, survivorship rules, a cross-reference of source IDs, data stewards for uncertain cases, and sharing the result.',
  category: 'data-integration',
  notation: 'archimate',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'crm', kind: 'archimate:data-object', label: 'CRM: Jon Smith', sublabel: 'jon.smith@example.com · 12 High St', ...R, y: 60 },
    { id: 'erp', kind: 'archimate:data-object', label: 'ERP: J. Smith', sublabel: 'account 4471 · 12 High Street', ...R, y: 220 },
    { id: 'web', kind: 'archimate:data-object', label: 'Web shop: Jonathan Smith', sublabel: 'jon.smith@example.com · 3 Mill Lane', ...R, y: 380 },
    { id: 'hub', kind: 'archimate:application-component', label: 'MDM hub: match and merge', x: 430, y: 215, w: 300, h: 100, hidden: true },
    { id: 'golden', kind: 'archimate:data-object', label: 'Golden record: Jonathan Smith', sublabel: '3 Mill Lane · jon.smith@example.com', x: 830, y: 200, w: 350, h: 110, hidden: true },
    { id: 'xref', kind: 'archimate:data-object', label: 'Cross-reference', sublabel: 'CRM 881 · ERP 4471 · Web 19-2', x: 830, y: 380, w: 350, h: 90, hidden: true },
    { id: 'steward', kind: 'archimate:business-role', label: 'Data steward', x: 430, y: 430, w: 300, h: 70, hidden: true },
    { id: 'use', kind: 'archimate:application-component', label: 'Analytics, marketing and service apps', x: 830, y: 50, w: 350, h: 80, hidden: true },
  ],
  edges: [
    { id: 'i1', from: 'crm', to: 'hub', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -30], hidden: true },
    { id: 'i2', from: 'erp', to: 'hub', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'i3', from: 'web', to: 'hub', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 30], hidden: true },
    { id: 'g', from: 'hub', to: 'golden', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'x', from: 'golden', to: 'xref', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 's', from: 'steward', to: 'hub', kind: 'archimate:assignment', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'u', from: 'golden', to: 'use', kind: 'archimate:serving', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'back', from: 'hub', to: 'erp', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'bottom', route: [[580, 340], [185, 340]], hidden: true },
  ],
  steps: [
    {
      id: 'copies', title: 'One customer, three versions',
      caption: 'The same customer exists in the CRM, the ERP and the web shop, entered at different times by different people. Names differ, one address is out of date, and nothing links the records together.',
      actions: [{ do: 'highlight', target: ['crm', 'erp', 'web'], colour: 'amber' }],
    },
    {
      id: 'match', title: 'Match: are these the same?',
      caption: 'An MDM hub collects the records and compares them with matching rules: exact matches on email, fuzzy matches on names and addresses, each adding to a score. A high score means the same customer.',
      actions: [
        { do: 'show', target: 'hub' }, { do: 'draw', edge: 'i1', at: 300 }, { do: 'draw', edge: 'i2', at: 400 }, { do: 'draw', edge: 'i3', at: 500 },
        { do: 'packet', edge: 'i1', at: 900 }, { do: 'packet', edge: 'i2', at: 1000 }, { do: 'packet', edge: 'i3', at: 1100 },
        { do: 'badge', target: 'hub', text: 'Match score: 94%', tone: 'ok', at: 2300 },
      ],
    },
    {
      id: 'survive', title: 'Survivorship: which value wins?',
      caption: 'Matched records disagree, so survivorship rules pick each value: the most recently updated address, the most complete name, the email the customer confirmed. Rules are agreed with the business, field by field.',
      actions: [{ do: 'badge', target: 'web', text: 'Newest address', tone: 'ok', sticky: true }, { do: 'badge', target: 'crm', text: 'Confirmed email', tone: 'ok', sticky: true, at: 500 }],
    },
    {
      id: 'golden', title: 'The golden record',
      caption: 'The result is the golden record: the single best version of this customer, built from the winning values. It is what reports and other systems should use when they need “the” customer.',
      actions: [{ do: 'show', target: 'golden' }, { do: 'draw', edge: 'g', at: 300 }, { do: 'packet', edge: 'g', label: 'merged', colour: 'lime', at: 700 }, { do: 'highlight', target: 'golden', colour: 'lime', at: 1600 }],
    },
    {
      id: 'xref', title: 'Keep the cross-reference',
      caption: 'The hub also keeps a cross-reference from the golden record to every source ID. That lets anyone go from an ERP account number to the master customer, and back again.',
      actions: [{ do: 'show', target: 'xref' }, { do: 'draw', edge: 'x', at: 300 }],
    },
    {
      id: 'steward', title: 'Stewards decide the hard cases',
      caption: 'Some matches are uncertain: two John Smiths at different addresses, say. Rather than guess, the hub sends them to a data steward, a person from the business who confirms or rejects the match.',
      actions: [{ do: 'show', target: 'steward' }, { do: 'draw', edge: 's', at: 300 }, { do: 'badge', target: 'steward', text: 'Review: 71% match', tone: 'warn', at: 700 }],
    },
    {
      id: 'share', title: 'Share the result',
      caption: 'Consumers read the golden record. Depending on the approach, the hub may also push corrections back to the sources, such as the new address to the ERP, so they stay in step.',
      actions: [
        { do: 'show', target: 'use' }, { do: 'draw', edge: 'u', at: 300 }, { do: 'packet', edge: 'u', label: 'customer', colour: 'lime', at: 600 },
        { do: 'draw', edge: 'back', at: 1200 }, { do: 'packet', edge: 'back', label: 'new address', colour: 'violet', at: 1500 },
      ],
    },
    {
      id: 'styles', title: 'How much the hub owns',
      caption: 'Common styles range from a registry, which only links records, through consolidation, a read-only golden copy, and coexistence, which syncs back, to a centralised hub where master data is created. Pick by how much change the sources can take.',
      actions: [{ do: 'highlight', target: 'hub', colour: 'cyan', pulse: true }],
    },
  ],
  transcript: 'Matching, survivorship, golden records, cross-references, data stewardship and the registry, consolidation, coexistence and centralised implementation styles are common master data management concepts, explained in our own words. The customer and systems are fictional.',
  related: { tools: ['data-pattern-advisor'], walkthroughs: ['data-quality-checks', 'data-lineage', 'ddd-bounded-contexts'] },
}
