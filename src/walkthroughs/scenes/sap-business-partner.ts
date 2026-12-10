import type { Scene } from '../types'

/**
 * No. 197 (handoff part 2 §3.13, no. 188): the Business Partner model in S/4HANA: one BP with general data and
 * roles, customer and supplier roles replacing separate masters, CVI synchronisation, and relationships.
 * Role codes are facts; names are fictional.
 */
const B = { w: 190, h: 80 }
export const sapBusinessPartner: Scene = {
  slug: 'sap-business-partner',
  title: 'The SAP Business Partner model',
  summary: 'How S/4HANA keeps one master record per organisation or person: the Business Partner with shared general data, customer and supplier roles instead of separate masters, CVI keeping the old tables in step, and relationships.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'oldc', kind: 'archimate:data-object', label: 'Customer master', sublabel: 'ECC · XD01', x: 20, y: 60, ...B },
    { id: 'olds', kind: 'archimate:data-object', label: 'Vendor master', sublabel: 'ECC · XK01', x: 20, y: 190, ...B },
    { id: 'bp', kind: 'archimate:business-object', label: 'Business Partner 1000417', sublabel: 'Fabrikam Ltd · name, addresses, bank', x: 420, y: 230, w: 300, h: 110, hidden: true },
    { id: 'rc', kind: 'archimate:business-role', label: 'Customer role', sublabel: 'FLCU00 / FLCU01', x: 360, y: 430, ...B, hidden: true },
    { id: 'rs', kind: 'archimate:business-role', label: 'Supplier role', sublabel: 'FLVN00 / FLVN01', x: 600, y: 430, ...B, hidden: true },
    { id: 'kna', kind: 'archimate:data-object', label: 'Customer tables', sublabel: 'KNA1 · KNB1 · KNVV', x: 360, y: 540, w: 190, h: 60, hidden: true },
    { id: 'lfa', kind: 'archimate:data-object', label: 'Supplier tables', sublabel: 'LFA1 · LFB1 · LFM1', x: 600, y: 540, w: 190, h: 60, hidden: true },
    { id: 'person', kind: 'archimate:business-actor', label: 'Contact person BP', sublabel: 'Sam Lee', x: 900, y: 230, ...B, hidden: true },
    { id: 'so', kind: 'archimate:business-process', label: 'Sales order', x: 900, y: 430, ...B, hidden: true },
    { id: 'po', kind: 'archimate:business-process', label: 'Purchase order', x: 900, y: 530, w: 190, h: 70, hidden: true },
  ],
  edges: [
    { id: 'c-bp', from: 'oldc', to: 'bp', kind: 'archimate:flow', fromSide: 'right', toSide: 'top', route: [[570, 100]], text: 'migrate', hidden: true },
    { id: 's-bp', from: 'olds', to: 'bp', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[320, 230], [320, 285]], hidden: true },
    { id: 'bp-rc', from: 'bp', to: 'rc', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', offset: [-115, 0], route: 'straight', hidden: true },
    { id: 'bp-rs', from: 'bp', to: 'rs', kind: 'archimate:composition', fromSide: 'bottom', toSide: 'top', offset: [125, 0], route: 'straight', hidden: true },
    { id: 'rc-k', from: 'rc', to: 'kna', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'CVI', hidden: true },
    { id: 'rs-l', from: 'rs', to: 'lfa', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'CVI', hidden: true },
    { id: 'bp-p', from: 'person', to: 'bp', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', text: 'contact for', hidden: true },
    { id: 'rc-so', from: 'rc', to: 'so', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', offset: [-20, 0], route: [[580, 450], [580, 410], [860, 410], [860, 470]], hidden: true },
    { id: 'rs-po', from: 'rs', to: 'po', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: [[840, 470], [840, 565]], hidden: true },
  ],
  steps: [
    {
      id: 'before', title: 'Before: two masters',
      caption: 'In SAP ECC, Fabrikam as a customer and Fabrikam as a supplier were two unrelated records, each with its own name, address and bank details to keep in sync.',
      actions: [{ do: 'badge', target: 'oldc', text: 'Address A', tone: 'warn' }, { do: 'badge', target: 'olds', text: 'Address B', tone: 'warn', at: 400 }],
    },
    {
      id: 'bp', title: 'One Business Partner',
      caption: 'S/4HANA makes the Business Partner the single entry point, maintained in transaction BP or the Fiori apps. General data, such as name, addresses and bank details, is held once.',
      actions: [{ do: 'show', target: ['bp', 'c-bp', 's-bp'] }, { do: 'packet', edge: 'c-bp' }, { do: 'packet', edge: 's-bp', at: 300 }, { do: 'highlight', target: 'bp', colour: 'cyan', at: 900 }],
    },
    {
      id: 'roles', title: 'Roles add what each area needs',
      caption: 'Business partner roles extend it. The customer roles add sales and payment terms, the supplier roles add purchasing and payables data. Fabrikam is one BP with both roles.',
      actions: [{ do: 'show', target: ['rc', 'rs', 'bp-rc', 'bp-rs'] }, { do: 'highlight', target: ['rc', 'rs'], colour: 'violet' }],
    },
    {
      id: 'cvi', title: 'CVI keeps the old tables',
      caption: 'Behind the roles, customer-vendor integration (CVI) writes matching customer and supplier records to the familiar tables, so existing logic and reports still work.',
      actions: [{ do: 'show', target: ['kna', 'lfa', 'rc-k', 'rs-l'] }, { do: 'packet', edge: 'rc-k', label: 'sync' }, { do: 'packet', edge: 'rs-l', label: 'sync', at: 300 }],
    },
    {
      id: 'rel', title: 'Relationships',
      caption: 'People can be business partners too. Sam Lee is a person BP linked to Fabrikam as its contact person, instead of a free-text name on each record.',
      actions: [{ do: 'show', target: ['person', 'bp-p'] }, { do: 'packet', edge: 'bp-p', label: 'contact' }],
    },
    {
      id: 'use', title: 'Used everywhere',
      caption: 'Sales orders use Fabrikam in its customer role, purchase orders in its supplier role. Change its address once and both see it. It is also why migrating to S/4HANA needs a BP conversion first.',
      actions: [{ do: 'show', target: ['so', 'po', 'rc-so', 'rs-po'] }, { do: 'packet', edge: 'rc-so' }, { do: 'packet', edge: 'rs-po', at: 300 }],
    },
  ],
  transcript: 'The SAP S/4HANA Business Partner as documented by SAP: the BP as the central master for customers and suppliers, general data, business partner roles such as FLCU00/FLCU01 and FLVN00/FLVN01, customer-vendor integration (CVI) to the customer and supplier tables, person and organisation BPs with relationships, and BP conversion as a prerequisite for system conversion. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; names are fictional.',
  related: { tools: ['data-quality-rules', 'data-contract-generator'], articles: ['data-contracts-explained-odcs'], walkthroughs: ['master-data-golden-record', 'sap-s4hana-migration-paths', 'sap-order-to-cash'] },
}
