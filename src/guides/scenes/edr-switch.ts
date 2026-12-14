import type { Scene } from '../../walkthroughs/types'

/** G6 EDR switch: old product active, Defender passive, then old removed and Defender active, ring by ring. Generic notation. */
export const edrSwitchScene: Scene = {
  slug: 'guide-edr-switch',
  title: 'Switching EDR to Defender for Endpoint',
  summary: 'A device runs the old product with Defender Antivirus in passive mode and exclusions both ways. Once it reports to Defender for Endpoint, the old product is removed and Defender goes active, ring by ring.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'old', kind: 'net:firewall', label: '{{oldProduct}}', sublabel: 'active until removed', x: 40, y: 200, w: 260, h: 104 },
    { id: 'server', kind: 'net:server', label: 'Pilot device', sublabel: '{{pilotGroup}} · Defender passive', x: 440, y: 200, w: 280, h: 104 },
    { id: 'portal', kind: 'net:cloud', label: 'Defender for Endpoint', sublabel: 'onboarded · device inventory', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'protect', from: 'old', to: 'server', kind: 'net:link', route: 'straight' },
    { id: 'report', from: 'server', to: 'portal', kind: 'net:flow', route: 'straight', text: 'telemetry' },
  ],
  steps: [
    { id: 'side', title: 'Side by side', caption: 'The old product stays active; Defender Antivirus runs passive, with exclusions both ways.', actions: [{ do: 'badge', target: 'server', text: 'Passive mode', tone: 'warn', sticky: true }] },
    { id: 'onboard', title: 'Onboard and test', caption: 'The device reports to Defender for Endpoint and the detection test raises an alert.', actions: [{ do: 'packet', edge: 'report', label: 'alert' }] },
    { id: 'cut', title: 'Remove the old product', caption: 'With the old product uninstalled, Defender Antivirus goes active; servers get ForceDefenderPassiveMode set to 0.', actions: [{ do: 'badge', target: 'old', text: 'removed', tone: 'fail' }, { do: 'badge', target: 'portal', text: 'active', tone: 'ok', at: 700 }] },
  ],
  related: { walkthroughs: ['edr-detect-contain-remediate'] },
}
