import type { Scene } from '../types'

/**
 * No. 199 (handoff part 2 §3.13, no. 190): RISE with SAP, who runs what: SAP S/4HANA Cloud Private Edition on a
 * hyperscaler, with SAP running the technical stack and the customer owning the application, data and access.
 * Simplified; the exact split is in each contract's responsibility matrix.
 */
const B = { w: 300, h: 70 }
export const riseWithSap: Scene = {
  slug: 'rise-with-sap',
  title: 'RISE with SAP: who runs what',
  summary: 'What changes with RISE with SAP: S/4HANA Cloud Private Edition on a hyperscaler, SAP running the infrastructure, database and technical operations under one contract, and the customer still owning the processes, data, custom code and access.',
  category: 'enterprise-apps',
  notation: 'archimate',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'gc', kind: 'archimate:grouping', label: 'Customer', x: 20, y: 30, w: 380, h: 570 },
    { id: 'gs', kind: 'archimate:grouping', label: 'SAP', x: 420, y: 30, w: 380, h: 570, hidden: true },
    { id: 'gh', kind: 'archimate:grouping', label: 'Hyperscaler', x: 820, y: 30, w: 360, h: 570, hidden: true },
  ],
  nodes: [
    { id: 'proc', kind: 'archimate:business-process', label: 'Business processes and configuration', x: 60, y: 80, ...B },
    { id: 'data', kind: 'archimate:data-object', label: 'Business data and quality', x: 60, y: 170, ...B },
    { id: 'code', kind: 'archimate:artifact', label: 'Custom code and extensions', x: 60, y: 260, ...B },
    { id: 'users', kind: 'archimate:business-role', label: 'Users, roles and access', x: 60, y: 350, ...B },
    { id: 'net', kind: 'archimate:communication-network', label: 'Connection to the private cloud', sublabel: 'VPN or private link', x: 60, y: 470, ...B, h: 80 },
    { id: 'app', kind: 'archimate:application-component', label: 'S/4HANA Cloud Private Edition', sublabel: 'software, upgrades on request', x: 460, y: 80, ...B, hidden: true },
    { id: 'basis', kind: 'archimate:technology-service', label: 'Technical operations', sublabel: 'Basis, patching, backups, DR', x: 460, y: 190, ...B, hidden: true },
    { id: 'hana', kind: 'archimate:system-software', label: 'SAP HANA database', x: 460, y: 300, ...B, hidden: true },
    { id: 'sla', kind: 'archimate:business-object', label: 'One contract and SLA', x: 460, y: 470, ...B, h: 80, hidden: true },
    { id: 'iaas', kind: 'archimate:node', label: 'Compute, storage, network', sublabel: 'AWS, Azure, Google Cloud …', x: 860, y: 190, w: 280, h: 80, hidden: true },
    { id: 'dc', kind: 'archimate:facility', label: 'Datacentres', x: 860, y: 300, w: 280, h: 70, hidden: true },
  ],
  edges: [
    { id: 'p-a', from: 'proc', to: 'app', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'b-i', from: 'basis', to: 'iaas', kind: 'archimate:serving', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'n-a', from: 'net', to: 'hana', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: [[410, 510], [410, 335]], hidden: true },
  ],
  steps: [
    {
      id: 'before', title: 'On premise: all yours',
      caption: 'Running S/4HANA yourself means owning everything: the processes and data, but also servers, the HANA database, patching, backups and upgrades, often with several suppliers.',
      actions: [{ do: 'highlight', target: ['proc', 'data', 'code', 'users', 'net'], colour: 'violet' }],
    },
    {
      id: 'rise', title: 'RISE with SAP',
      caption: 'RISE is a subscription bundle. Its core is S/4HANA Cloud Private Edition, hosted for you, with SAP as the single contract partner for software, infrastructure and technical operations.',
      actions: [{ do: 'show', target: ['gs', 'app', 'sla', 'p-a'] }, { do: 'highlight', target: 'sla', colour: 'cyan' }],
    },
    {
      id: 'hyperscaler', title: 'On a hyperscaler',
      caption: 'The system runs in a hyperscaler’s datacentres, such as AWS, Azure or Google Cloud, or SAP’s own. You choose the provider and region, but SAP holds that relationship.',
      actions: [{ do: 'show', target: ['gh', 'iaas', 'dc', 'basis', 'b-i'] }, { do: 'packet', edge: 'b-i' }],
    },
    {
      id: 'sap', title: 'What SAP runs',
      caption: 'SAP runs the technical layer: infrastructure, the HANA database, operating system, technical monitoring, backups and disaster recovery, and performs upgrades when you request them.',
      actions: [{ do: 'show', target: 'hana' }, { do: 'highlight', target: ['app', 'basis', 'hana'], colour: 'cyan' }],
    },
    {
      id: 'customer', title: 'What stays with you',
      caption: 'You still own configuration, business data, custom code and extensions, testing, and who can access what. Most project and support effort sits here, so RISE does not remove the need for an SAP team.',
      actions: [{ do: 'highlight', target: ['proc', 'data', 'code', 'users'], colour: 'violet', pulse: true }],
    },
    {
      id: 'connect', title: 'Connecting to it',
      caption: 'Your network connects to the private cloud by VPN or a private link. Its design, along with integrations and identity, is a joint task, and the contract’s responsibility matrix settles the exact split.',
      actions: [{ do: 'show', target: 'n-a' }, { do: 'packet', edge: 'n-a', label: 'private link' }],
    },
  ],
  transcript: 'RISE with SAP as described by SAP: a bundled subscription centred on SAP S/4HANA Cloud Private Edition, hosted on a hyperscaler or in SAP datacentres, with SAP responsible for infrastructure, database and technical managed services and the customer for business configuration, data, custom code, testing and user access, as set out in SAP’s roles and responsibilities documents. Explained in our own words and simplified. SAP and S/4HANA are trademarks of SAP SE.',
  related: { tools: ['raci-matrix-builder', 'vendor-security-questionnaire', 'cloud-vs-onprem-tco'], articles: ['raci-matrix-guide', 'cloud-vs-on-premises-tco-comparison'], walkthroughs: ['shared-responsibility-model', 'sap-s4hana-migration-paths', 'sap-clean-core'] },
}
