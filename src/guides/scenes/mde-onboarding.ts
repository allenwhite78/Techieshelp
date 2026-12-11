import type { Scene } from '../../walkthroughs/types'

/** G2 Defender for Endpoint onboarding: Defender and Intune are connected; an EDR policy delivers the onboarding package to enrolled Windows devices, which then report to Defender. Defender for Endpoint uses a generic node: the Azure Defender icon prints “Microsoft Defender for Cloud”. */
export const mdeOnboardingScene: Scene = {
  slug: 'guide-mde-onboarding',
  title: 'Defender for Endpoint onboarding',
  summary: 'With the Intune connection on, Intune fetches the onboarding package from Defender for Endpoint and delivers it to Windows devices through an EDR policy. The devices then report to the Defender portal.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'defender', kind: 'net:server', label: 'Defender for Endpoint', sublabel: 'Intune connection: On', x: 40, y: 200, w: 250, h: 104 },
    { id: 'intune', kind: 'azure:intune', label: 'Intune', sublabel: '{{policyName}}', x: 450, y: 200, w: 250, h: 104 },
    { id: 'devices', kind: 'azure:devices', label: 'Windows devices', sublabel: '{{pilotGroup}}', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'pkg', from: 'defender', to: 'intune', kind: 'net:flow', route: 'straight', text: 'onboarding package' },
    { id: 'policy', from: 'intune', to: 'devices', kind: 'net:flow', route: 'straight', text: 'EDR policy' },
    { id: 'report', from: 'devices', to: 'defender', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 400], [165, 400]], text: 'telemetry', hidden: true },
  ],
  steps: [
    { id: 'connect', title: 'Connect Defender and Intune', caption: 'Turning on the Intune connection lets Intune get the onboarding package automatically.', actions: [{ do: 'packet', edge: 'pkg', label: 'package' }] },
    { id: 'deliver', title: 'The EDR policy onboards devices', caption: 'The policy, set to Auto from connector, onboards devices in {{pilotGroup}}.', actions: [{ do: 'packet', edge: 'policy', label: 'onboard' }, { do: 'badge', target: 'devices', text: 'onboarded', tone: 'ok', at: 800 }] },
    { id: 'report', title: 'Devices report to Defender', caption: 'Onboarded devices send telemetry, so alerts and response actions work.', actions: [{ do: 'show', target: 'report' }, { do: 'packet', edge: 'report', label: 'signals', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['edr-detect-contain-remediate'] },
}
