import type { Scene } from '../../walkthroughs/types'

/** G2 DFS namespaces: users open one domain path; two namespace servers answer it and refer them to the real share. */
export const dfsNamespacesScene: Scene = {
  slug: 'guide-dfs-namespaces',
  title: 'DFS namespaces',
  summary: 'People open one path under the domain name. Either namespace server answers and refers them to the real share behind each folder, so shares can move between servers without anyone changing their paths.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'users', kind: 'net:user', label: 'People', sublabel: '\\\\{{domainName}}\\{{namespace}}', x: 40, y: 200, w: 250, h: 104 },
    { id: 'namespace', kind: 'net:cloud', label: '{{namespace}} namespace', sublabel: 'domain-based (2008 mode)', x: 440, y: 200, w: 260, h: 104 },
    { id: 'ns1', kind: 'net:server', label: '{{ns1}}', sublabel: 'namespace server', x: 440, y: 30, w: 260, h: 104 },
    { id: 'ns2', kind: 'net:server', label: '{{ns2}}', sublabel: 'namespace server', x: 440, y: 380, w: 260, h: 104, hidden: true },
    { id: 'share', kind: 'net:database', label: '{{folderName}}', sublabel: '{{shareTarget}}', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'open', from: 'users', to: 'namespace', kind: 'net:flow', route: 'straight', text: 'open path' },
    { id: 'h1', from: 'ns1', to: 'namespace', kind: 'net:link', route: 'straight' },
    { id: 'h2', from: 'ns2', to: 'namespace', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'refer', from: 'namespace', to: 'share', kind: 'net:flow', route: 'straight', text: 'referral' },
  ],
  steps: [
    { id: 'root', title: 'One path for everything', caption: 'The namespace lives on {{ns1}} and is reached by the domain name, not the server name.', actions: [{ do: 'packet', edge: 'open', label: 'open' }] },
    { id: 'folder', title: 'Folders point at real shares', caption: 'The {{folderName}} folder refers people to {{shareTarget}}.', actions: [{ do: 'packet', edge: 'refer', label: 'referral' }, { do: 'badge', target: 'share', text: 'files', tone: 'ok', at: 700 }] },
    { id: 'second', title: 'A second namespace server', caption: 'Adding {{ns2}} keeps the path working if {{ns1}} is down.', actions: [{ do: 'show', target: ['ns2', 'h2'] }, { do: 'badge', target: 'namespace', text: '2 servers', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['kerberos-authentication'] },
}
