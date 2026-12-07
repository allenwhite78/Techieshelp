import type { Scene } from '../types'

/**
 * ArchiMate 3.2: a Capability (strategy layer) can be realized by core elements such as Application
 * Components. Mapping applications to capabilities shows coverage, overlap and gaps, often coloured as a heat map.
 */
export const capabilityToApplicationMap: Scene = {
  slug: 'capability-to-application-map',
  title: 'Capability map to application mapping',
  summary: 'How to map applications onto a business capability map in ArchiMate to find gaps, overlaps and where to invest.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 560 },
  groups: [
    { id: 'caps', kind: 'archimate:grouping', label: 'Capability map', x: 20, y: 20, w: 1160, h: 200 },
    { id: 'apps', kind: 'archimate:grouping', label: 'Applications', x: 20, y: 330, w: 1160, h: 210 },
  ],
  nodes: [
    { id: 'cap1', kind: 'archimate:capability', label: 'Customer management', x: 40, y: 90, w: 200, h: 90 },
    { id: 'cap2', kind: 'archimate:capability', label: 'Sales and orders', x: 270, y: 90, w: 200, h: 90 },
    { id: 'cap3', kind: 'archimate:capability', label: 'Billing', x: 500, y: 90, w: 200, h: 90 },
    { id: 'cap4', kind: 'archimate:capability', label: 'Returns', x: 730, y: 90, w: 200, h: 90 },
    { id: 'cap5', kind: 'archimate:capability', label: 'Reporting', x: 960, y: 90, w: 200, h: 90 },
    { id: 'crm', kind: 'archimate:application-component', label: 'CRM', x: 40, y: 400, w: 200, h: 80, hidden: true },
    { id: 'erp', kind: 'archimate:application-component', label: 'ERP', x: 300, y: 400, w: 340, h: 80, hidden: true },
    { id: 'legacy', kind: 'archimate:application-component', label: 'Legacy billing', x: 700, y: 400, w: 200, h: 80, hidden: true },
    { id: 'bi', kind: 'archimate:application-component', label: 'BI platform', x: 960, y: 400, w: 200, h: 80, hidden: true },
  ],
  edges: [
    { id: 'r-crm', from: 'crm', to: 'cap1', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
    { id: 'r-erp2', from: 'erp', to: 'cap2', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [-100, 0], route: 'straight', hidden: true },
    { id: 'r-erp3', from: 'erp', to: 'cap3', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [130, 0], route: 'straight', hidden: true },
    { id: 'r-legacy', from: 'legacy', to: 'cap3', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', offset: [0, 30], route: [[800, 270], [630, 270]], hidden: true },
    { id: 'r-bi', from: 'bi', to: 'cap5', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'capabilities', title: 'Capabilities: what the business does',
      caption: 'A capability is something the business is able to do, such as Billing, regardless of who does it or which system helps. Capabilities change slowly, which makes them a stable map to hang everything else on.',
      actions: [{ do: 'highlight', target: ['cap1', 'cap2', 'cap3', 'cap4', 'cap5'] }],
    },
    {
      id: 'crm', title: 'Map each application to what it supports',
      caption: 'Add the applications and draw a Realization from each one to the capabilities it delivers. The CRM realizes Customer management.',
      actions: [{ do: 'show', target: 'crm' }, { do: 'draw', edge: 'r-crm', at: 400 }],
    },
    {
      id: 'erp', title: 'One application, several capabilities',
      caption: 'The ERP system supports both Sales and orders and Billing. Large platforms often span many capabilities, which is why replacing one is such a big decision.',
      actions: [{ do: 'show', target: 'erp' }, { do: 'draw', edge: 'r-erp2', at: 400 }, { do: 'draw', edge: 'r-erp3', at: 700 }],
    },
    {
      id: 'bi', title: 'Reporting',
      caption: 'The BI platform realizes Reporting. With most applications placed, the map already answers “which systems support this part of the business?” at a glance.',
      actions: [{ do: 'show', target: 'bi' }, { do: 'draw', edge: 'r-bi', at: 400 }],
    },
    {
      id: 'overlap', title: 'Spot overlaps',
      caption: 'A legacy billing system still realizes Billing as well as the ERP. Two systems doing one job means double licences, double support and data to reconcile, so it’s a candidate to retire.',
      actions: [{ do: 'show', target: 'legacy' }, { do: 'draw', edge: 'r-legacy', at: 400 }, { do: 'badge', target: 'cap3', text: 'Overlap', tone: 'warn', sticky: true, at: 1300 }],
    },
    {
      id: 'gap', title: 'Spot gaps',
      caption: 'Nothing realizes Returns. In practice it runs on email and spreadsheets. A capability with no supporting application is a gap: a risk, or an opportunity to invest.',
      actions: [{ do: 'highlight', target: 'cap4', colour: 'rose', pulse: true }, { do: 'badge', target: 'cap4', text: 'Gap', tone: 'fail', sticky: true, at: 500 }],
    },
    {
      id: 'heatmap', title: 'Turn it into a heat map',
      caption: 'Score each capability, for example on business importance and how well its applications serve it, and colour the map. Leaders can see in one picture where the problems are.',
      actions: [
        { do: 'badge', target: 'cap1', text: 'Good', tone: 'ok', sticky: true }, { do: 'badge', target: 'cap2', text: 'Good', tone: 'ok', sticky: true },
        { do: 'badge', target: 'cap5', text: 'Good', tone: 'ok', sticky: true }, { do: 'highlight', target: ['cap3', 'cap4'], colour: 'amber' },
      ],
    },
    {
      id: 'roadmap', title: 'From map to roadmap',
      caption: 'The findings become work: retire legacy billing and choose a returns solution. In ArchiMate those become Work Packages that move the architecture from today’s baseline to the target.',
      actions: [{ do: 'highlight', target: ['legacy', 'cap4'], colour: 'lime', pulse: true }],
    },
  ],
  related: { tools: ['architecture-diagram-generator'], articles: [], walkthroughs: ['baseline-to-target-architecture', 'value-stream', 'request-through-all-layers'] },
}
