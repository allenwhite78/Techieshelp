import type { Scene } from '../../walkthroughs/types'

/** G2 new AD forest: one server becomes the first domain controller of the forest, running DNS, with the DSRM password kept in a password manager. */
export const adForestScene: Scene = {
  slug: 'guide-ad-forest',
  title: 'A new Active Directory forest',
  summary: 'A new Windows Server gets the AD DS role, passes the pre-flight test and is promoted to the first domain controller of a new forest, with DNS installed alongside. The DSRM password goes into a password manager.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'dc', kind: 'net:server', label: '{{dcName}}', sublabel: '{{dcIp}} · domain controller', x: 440, y: 200, w: 270, h: 104 },
    { id: 'forest', kind: 'net:cloud', label: '{{domainName}}', sublabel: 'forest root domain', x: 860, y: 60, w: 250, h: 104 },
    { id: 'dns', kind: 'net:server', label: 'DNS', sublabel: 'AD-integrated zones', x: 860, y: 340, w: 250, h: 104 },
    { id: 'vault', kind: 'net:database', label: 'Password manager', sublabel: 'DSRM password', x: 40, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'promote', from: 'dc', to: 'forest', kind: 'net:flow', route: 'straight', text: 'Install-ADDSForest' },
    { id: 'dnsrole', from: 'dc', to: 'dns', kind: 'net:link', route: 'straight' },
    { id: 'dsrm', from: 'dc', to: 'vault', kind: 'net:flow', route: 'straight', text: 'DSRM password' },
  ],
  steps: [
    { id: 'role', title: 'Role and pre-flight test', caption: 'AD DS is installed and Test-ADDSForestInstallation checks everything first.', actions: [{ do: 'badge', target: 'dc', text: 'test passed', tone: 'ok' }] },
    { id: 'forest', title: 'Create the forest', caption: '{{dcName}} becomes the first domain controller of {{domainName}}, with DNS installed by default.', actions: [{ do: 'packet', edge: 'promote', label: 'promote' }, { do: 'badge', target: 'dns', text: 'running', tone: 'ok', at: 700 }] },
    { id: 'dsrm', title: 'Keep the DSRM password safe', caption: 'The recovery password is typed at a prompt and stored in the password manager.', actions: [{ do: 'packet', edge: 'dsrm', label: 'store' }] },
  ],
  related: { walkthroughs: ['kerberos-authentication'] },
}
