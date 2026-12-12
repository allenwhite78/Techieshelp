import type { Scene } from '../../walkthroughs/types'

/** 2027 guide YG3: an Intune feature update policy offers Windows 11 26H2 to a pilot group, then to everyone in waves; update rings keep deadlines and the uninstall period; the report shows progress. Network notation. */
export const win11FeatureUpdateScene: Scene = {
  slug: 'guide-win11-feature-update',
  title: 'Windows 11 24H2 to 26H2 with Intune',
  summary: 'An Intune feature update policy offers Windows 11 26H2 to a pilot group first and then to every device in waves, while update rings keep control of deadlines, restarts and how long a rollback is possible. Devices on 24H2 install a small enablement package and restart once, and the feature update report shows each device’s progress.',
  category: 'windows',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'policy', kind: 'net:cloud', label: 'Feature update policy', sublabel: 'Windows 11, version 26H2', x: 40, y: 40, w: 300, h: 104 },
    { id: 'rings', kind: 'net:firewall', label: 'Update rings', sublabel: 'deferral 0 · uninstall period', x: 40, y: 300, w: 300, h: 104 },
    { id: 'pilot', kind: 'net:client', label: 'Pilot devices', sublabel: '24H2 → 26H2', x: 470, y: 40, w: 260, h: 104 },
    { id: 'broad', kind: 'net:client', label: 'All other devices', sublabel: 'gradual rollout', x: 470, y: 300, w: 260, h: 104 },
    { id: 'devices', kind: 'net:user', label: 'Users', sublabel: 'one restart', x: 470, y: 420, w: 260, h: 80 },
    { id: 'report', kind: 'net:database', label: 'Feature update report', sublabel: 'OfferReady → Installed', x: 850, y: 170, w: 260, h: 104 },
  ],
  edges: [
    { id: 'offerPilot', from: 'policy', to: 'pilot', kind: 'net:flow', route: 'straight', text: 'offer' },
    { id: 'offerBroad', from: 'policy', to: 'broad', kind: 'net:flow', route: 'straight', text: 'waves' },
    { id: 'ringRules', from: 'rings', to: 'broad', kind: 'net:link', route: 'straight', text: 'deadlines' },
    { id: 'statusPilot', from: 'pilot', to: 'report', kind: 'net:link', route: 'straight', text: 'status' },
    { id: 'statusBroad', from: 'broad', to: 'report', kind: 'net:link', route: 'straight', text: 'status' },
  ],
  steps: [
    { id: 'pilot', title: 'Pilot first', caption: 'The policy offers 26H2 to the pilot group; each device restarts once.', actions: [{ do: 'packet', edge: 'offerPilot', label: '26H2' }, { do: 'packet', edge: 'statusPilot', label: 'Installed', at: 600, colour: 'lime' }] },
    { id: 'waves', title: 'Then everyone, in waves', caption: 'A gradual rollout offers the update group by group, with rings setting deadlines.', actions: [{ do: 'packet', edge: 'offerBroad', label: 'wave 1' }, { do: 'packet', edge: 'ringRules', label: 'deadline', at: 300 }, { do: 'packet', edge: 'statusBroad', label: 'Installed', at: 800, colour: 'lime' }] },
    { id: 'done', title: 'No 24H2 left', caption: 'The report shows every device on 26H2, well before October 2027.', actions: [{ do: 'badge', target: 'report', text: 'all on 26H2', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
