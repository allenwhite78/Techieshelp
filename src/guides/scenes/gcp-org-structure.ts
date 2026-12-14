import type { Scene } from '../../walkthroughs/types'

/** G3 Google Cloud: organisation → folders → projects, with admin groups at the top and the domain-wide creator roles removed. Generic notation. */
export const gcpOrgStructureScene: Scene = {
  slug: 'guide-gcp-org-structure',
  title: 'Google Cloud organisation structure',
  summary: 'The organisation sits at the top of the hierarchy, with admin groups holding Organization Administrator and the billing roles. Production and non-production folders hold the projects, so access set on a folder flows down to every project inside it.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'groups', kind: 'net:user', label: 'Admin groups', sublabel: 'org admins · billing admins', x: 40, y: 60, w: 250, h: 104 },
    { id: 'org', kind: 'net:server', label: 'Organisation', sublabel: '{{domain}}', x: 450, y: 60, w: 250, h: 104 },
    { id: 'folders', kind: 'net:server', label: 'Folders', sublabel: 'production · non-production', x: 450, y: 240, w: 250, h: 104 },
    { id: 'projects', kind: 'net:server', label: 'Projects', sublabel: '{{prefix}}-prod-app · {{prefix}}-nonprod-app', x: 450, y: 420, w: 250, h: 104 },
  ],
  edges: [
    { id: 'grant', from: 'groups', to: 'org', kind: 'net:flow', route: 'straight', text: 'roles' },
    { id: 'f', from: 'org', to: 'folders', kind: 'net:link', route: 'straight' },
    { id: 'p', from: 'folders', to: 'projects', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'groups', title: 'Groups hold the admin roles', caption: 'Organization Administrator and the billing roles go to small groups, not named people.', actions: [{ do: 'packet', edge: 'grant', label: 'org admin' }] },
    { id: 'inherit', title: 'Access flows down', caption: 'Roles set on the organisation or a folder are inherited by every project beneath it.', actions: [{ do: 'packet', edge: 'f', label: 'inherit' }, { do: 'packet', edge: 'p', label: 'inherit', at: 700 }] },
    { id: 'defaults', title: 'Domain-wide creators removed', caption: 'Project Creator and Billing Account Creator are taken back from everyone in the domain once the admin groups hold them.', actions: [{ do: 'badge', target: 'org', text: 'defaults removed', tone: 'ok' }] },
  ],
  related: { walkthroughs: ['gcp-resource-hierarchy-org-policy'] },
}
