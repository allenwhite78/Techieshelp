import type { Scene } from '../../walkthroughs/types'

/** G3 OCI compartments and policies: a workload compartment with network, prod and dev inside; tenancy policies grant each group its compartment; auditors inspect; Audit records changes. Generic notation. */
export const ociCompartmentsScene: Scene = {
  slug: 'guide-oci-compartments',
  title: 'OCI compartments and IAM policies',
  summary: 'A workload compartment under the root holds network, production and development compartments. Tenancy-level policies let the network admins manage the network compartment and the app team work in development, auditors inspect everything, and the Audit service records each change.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'root', kind: 'net:server', label: 'Root compartment', sublabel: 'tenancy · policies live here', x: 40, y: 40, w: 280, h: 104 },
    { id: 'top', kind: 'net:server', label: 'Workload compartment', sublabel: '{{top}}', x: 560, y: 40, w: 270, h: 104 },
    { id: 'network', kind: 'net:router', label: 'Network', sublabel: '{{top}}-network', x: 320, y: 250, w: 240, h: 104 },
    { id: 'prod', kind: 'net:server', label: 'Production', sublabel: '{{top}}-prod', x: 600, y: 250, w: 220, h: 104 },
    { id: 'dev', kind: 'net:server', label: 'Development', sublabel: '{{top}}-dev', x: 870, y: 250, w: 240, h: 104 },
    { id: 'auditors', kind: 'net:user', label: 'Auditors', sublabel: '{{auditGroup}} · inspect', x: 40, y: 400, w: 260, h: 104 },
    { id: 'audit', kind: 'net:server', label: 'Audit service', sublabel: '365 days', x: 900, y: 40, w: 210, h: 104 },
  ],
  edges: [
    { id: 'contain', from: 'root', to: 'top', kind: 'net:link', route: 'straight' },
    { id: 'net', from: 'top', to: 'network', kind: 'net:link', route: 'straight' },
    { id: 'p', from: 'top', to: 'prod', kind: 'net:link', route: 'straight' },
    { id: 'd', from: 'top', to: 'dev', kind: 'net:link', route: 'straight' },
    { id: 'insp', from: 'auditors', to: 'root', kind: 'net:flow', route: 'straight', text: 'inspect' },
    { id: 'log', from: 'top', to: 'audit', kind: 'net:flow', route: 'straight', text: 'changes' },
  ],
  steps: [
    { id: 'structure', title: 'A compartment per workload', caption: 'Nothing lives in the root. The workload compartment holds network, production and development, and inherits any policy granted above it.', actions: [{ do: 'badge', target: 'top', text: 'inherits', tone: 'ok', sticky: true }] },
    { id: 'grants', title: 'Each group gets one compartment', caption: 'Network admins manage virtual-network-family in the network compartment; the app team manages instances in development and only uses the network.', actions: [{ do: 'badge', target: 'network', text: 'network admins', tone: 'ok' }, { do: 'badge', target: 'dev', text: 'app team', tone: 'ok', at: 600 }] },
    { id: 'auditors', title: 'Auditors look, never change', caption: 'Inspect on all resources, plus read on instances and audit events.', actions: [{ do: 'packet', edge: 'insp', label: 'inspect' }] },
    { id: 'audit', title: 'Every change is recorded', caption: 'The Audit service logs API calls from the Console and CLI for 365 days.', actions: [{ do: 'packet', edge: 'log', label: 'CreatePolicy' }] },
  ],
  related: { walkthroughs: ['oci-tenancy-compartments', 'oci-iam-policy-evaluation'] },
}
