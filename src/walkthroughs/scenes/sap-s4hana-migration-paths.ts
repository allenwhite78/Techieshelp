import type { Scene } from '../types'

/**
 * No. 198 (handoff part 2 §3.13, no. 189): migration paths to S/4HANA: new implementation (greenfield), system
 * conversion (brownfield) and selective data transition, with the readiness check and the trade-offs.
 * Names and durations are illustrative.
 */
const B = { w: 220, h: 80 }
export const sapS4hanaMigrationPaths: Scene = {
  slug: 'sap-s4hana-migration-paths',
  title: 'Migration paths to S/4HANA',
  summary: 'The three ways from SAP ECC to S/4HANA compared: a new implementation that starts clean, a system conversion that keeps history and custom code, and a selective data transition in between, with what each keeps and costs.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'ecc', kind: 'archimate:plateau', label: 'SAP ECC 6.0', sublabel: '15 years of data and custom code', x: 20, y: 250, w: 220, h: 100 },
    { id: 'rc', kind: 'archimate:assessment', label: 'Readiness check', sublabel: 'simplification items · custom code', x: 20, y: 440, ...B },
    { id: 'gf', kind: 'archimate:work-package', label: 'New implementation', sublabel: 'greenfield', x: 400, y: 70, ...B, hidden: true },
    { id: 'bf', kind: 'archimate:work-package', label: 'System conversion', sublabel: 'brownfield', x: 400, y: 260, ...B, hidden: true },
    { id: 'sdt', kind: 'archimate:work-package', label: 'Selective data transition', sublabel: 'shell or mix-and-match', x: 400, y: 450, ...B, hidden: true },
    { id: 'gfo', kind: 'archimate:plateau', label: 'S/4HANA', sublabel: 'standard processes, open items + balances', x: 800, y: 70, w: 360, h: 80, hidden: true },
    { id: 'bfo', kind: 'archimate:plateau', label: 'S/4HANA', sublabel: 'same system, full history, custom code adapted', x: 800, y: 260, w: 360, h: 80, hidden: true },
    { id: 'sdto', kind: 'archimate:plateau', label: 'S/4HANA', sublabel: 'chosen units, years and processes', x: 800, y: 450, w: 360, h: 80, hidden: true },
  ],
  edges: [
    { id: 'e-rc', from: 'ecc', to: 'rc', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'e-gf', from: 'ecc', to: 'gf', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: [[320, 290], [320, 110]], hidden: true },
    { id: 'e-bf', from: 'ecc', to: 'bf', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'e-sdt', from: 'ecc', to: 'sdt', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: [[320, 310], [320, 490]], hidden: true },
    { id: 'gf-o', from: 'gf', to: 'gfo', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', text: 'migrate data', hidden: true },
    { id: 'bf-o', from: 'bf', to: 'bfo', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', text: 'convert in place', hidden: true },
    { id: 'sdt-o', from: 'sdt', to: 'sdto', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight', text: 'transfer selected', hidden: true },
  ],
  steps: [
    {
      id: 'start', title: 'Where you start',
      caption: 'A manufacturer runs SAP ECC 6.0 with 15 years of data and a lot of custom code. Mainstream maintenance for ECC ends in 2027, so it needs a route to S/4HANA.',
      actions: [{ do: 'highlight', target: 'ecc', colour: 'amber' }],
    },
    {
      id: 'check', title: 'Check readiness first',
      caption: 'The SAP Readiness Check and custom code analysis list the simplification items that affect this system, add-ons, the Business Partner conversion and how much custom code would break.',
      actions: [{ do: 'packet', edge: 'e-rc', label: 'analyse' }, { do: 'badge', target: 'rc', text: '2,300 custom objects', tone: 'warn', at: 700 }],
    },
    {
      id: 'green', title: 'New implementation (greenfield)',
      caption: 'Build a new S/4HANA system on standard processes and SAP Best Practices, then migrate master data, open items and balances with the Migration Cockpit. A clean start, but more change for users.',
      actions: [{ do: 'show', target: ['gf', 'gfo', 'e-gf', 'gf-o'] }, { do: 'packet', edge: 'e-gf' }, { do: 'packet', edge: 'gf-o', label: 'open items', at: 600 }],
    },
    {
      id: 'brown', title: 'System conversion (brownfield)',
      caption: 'Convert the existing system in place with Software Update Manager: database to SAP HANA, code to S/4HANA. All history and custom code come along, so adapting that code is most of the work.',
      actions: [{ do: 'show', target: ['bf', 'bfo', 'e-bf', 'bf-o'] }, { do: 'packet', edge: 'e-bf' }, { do: 'packet', edge: 'bf-o', label: 'everything', at: 600 }],
    },
    {
      id: 'selective', title: 'Selective data transition',
      caption: 'A middle route, usually with a specialist partner: build a new or shell system and move only chosen company codes, years or processes. Useful for carve-outs, mergers or phased cut-overs.',
      actions: [{ do: 'show', target: ['sdt', 'sdto', 'e-sdt', 'sdt-o'] }, { do: 'packet', edge: 'e-sdt' }, { do: 'packet', edge: 'sdt-o', label: 'selected', at: 600 }],
    },
    {
      id: 'choose', title: 'Choosing',
      caption: 'Greenfield suits a business ready to change its processes; brownfield suits keeping them and moving fast; selective suits complex organisations. Most choose based on custom code, history and appetite for change.',
      actions: [{ do: 'highlight', target: ['gf', 'bf', 'sdt'], colour: 'cyan' }],
    },
  ],
  transcript: 'SAP S/4HANA transition paths as documented by SAP: new implementation (greenfield) with SAP Best Practices and the Migration Cockpit, system conversion (brownfield) with the Software Update Manager and Database Migration Option, and selective data transition, preceded by the SAP Readiness Check, simplification items and custom code analysis; SAP ECC 6.0 mainstream maintenance ending in 2027. Explained in our own words. SAP and S/4HANA are trademarks of SAP SE; the company is fictional.',
  related: { tools: ['migration-wave-planner', 'decision-matrix', 'business-case-builder'], articles: ['cloud-migration-waves-7-rs', 'weighted-decision-matrix-guide'], walkthroughs: ['cloud-migration-7rs', 'sap-clean-core', 'sap-business-partner'] },
}
