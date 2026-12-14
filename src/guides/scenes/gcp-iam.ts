import type { Scene } from '../../walkthroughs/types'

/** G3 Google Cloud IAM: groups get predefined roles on the project; service accounts have no keys; audit logs record changes. Generic notation. */
export const gcpIamScene: Scene = {
  slug: 'guide-gcp-iam',
  title: 'Google Cloud IAM least privilege',
  summary: 'A developer group gets predefined roles on the project instead of Editor. Workloads run as their own service accounts with no keys, and every IAM change lands in the Admin Activity audit logs.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'groups', kind: 'net:user', label: 'Developer group', sublabel: '{{devGroup}}', x: 40, y: 200, w: 260, h: 104 },
    { id: 'project', kind: 'net:server', label: 'Project', sublabel: '{{project}}', x: 450, y: 200, w: 250, h: 104 },
    { id: 'sa', kind: 'net:server', label: 'Service accounts', sublabel: 'attached, no keys', x: 860, y: 90, w: 250, h: 104 },
    { id: 'logs', kind: 'net:server', label: 'Admin Activity audit logs', sublabel: 'always on', x: 860, y: 310, w: 250, h: 104 },
  ],
  edges: [
    { id: 'roles', from: 'groups', to: 'project', kind: 'net:flow', route: 'straight', text: 'predefined roles' },
    { id: 'run', from: 'project', to: 'sa', kind: 'net:link', route: 'straight' },
    { id: 'log', from: 'project', to: 'logs', kind: 'net:flow', route: 'straight', text: 'IAM changes' },
  ],
  steps: [
    { id: 'roles', title: 'Predefined roles, not Editor', caption: 'The group gets only the roles its work needs, at the smallest scope.', actions: [{ do: 'packet', edge: 'roles', label: 'grant' }, { do: 'badge', target: 'project', text: 'no basic roles', tone: 'ok', sticky: true, at: 800 }] },
    { id: 'keys', title: 'Service accounts without keys', caption: 'Workloads use attached service accounts; key creation is blocked by organisation policy.', actions: [{ do: 'badge', target: 'sa', text: 'keys blocked', tone: 'ok' }] },
    { id: 'audit', title: 'Every change is logged', caption: 'Admin Activity audit logs record each IAM change and can’t be turned off.', actions: [{ do: 'packet', edge: 'log', label: 'SetIamPolicy' }] },
  ],
  related: { walkthroughs: ['cloud-policy-evaluation-overview'] },
}
