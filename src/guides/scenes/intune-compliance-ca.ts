import type { Scene } from '../../walkthroughs/types'

/** G2 Intune compliance + CA: Intune marks devices compliant, Conditional Access checks it at sign-in; emergency accounts excluded. */
export const intuneComplianceCaScene: Scene = {
  slug: 'guide-intune-compliance-ca',
  title: 'Compliant devices only',
  summary: 'An Intune compliance policy checks each Windows device for BitLocker, Secure Boot, firewall, antivirus and a minimum OS version and marks it compliant or not. At sign-in, a Conditional Access policy requires a compliant device, report-only first, with emergency access accounts excluded.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'intune', kind: 'azure:intune', label: '{{compliancePolicy}}', sublabel: 'Intune compliance', x: 40, y: 60, w: 260, h: 104 },
    { id: 'devices', kind: 'azure:devices', label: 'Pilot devices', sublabel: 'compliant or not', x: 40, y: 340, w: 260, h: 104 },
    { id: 'users', kind: 'azure:users', label: '{{pilotGroup}}', sublabel: 'signing in', x: 440, y: 340, w: 250, h: 104 },
    { id: 'ca', kind: 'azure:conditional-access', label: '{{policyName}}', sublabel: 'require compliant device', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'evaluate', from: 'intune', to: 'devices', kind: 'net:flow', route: 'straight', text: 'evaluate' },
    { id: 'use', from: 'devices', to: 'users', kind: 'net:link', route: 'straight' },
    { id: 'signin', from: 'users', to: 'ca', kind: 'net:flow', route: 'straight', text: 'sign-in' },
  ],
  steps: [
    { id: 'evaluate', title: 'Devices are judged', caption: 'Intune checks each device against the compliance policy and records the result.', actions: [{ do: 'packet', edge: 'evaluate', label: 'policy' }] },
    { id: 'status', title: 'Compliant first', caption: 'You wait until the pilot devices, including your own admin device, report compliant.', actions: [{ do: 'badge', target: 'devices', text: 'compliant', tone: 'ok', sticky: true }] },
    { id: 'signin', title: 'Checked at sign-in', caption: 'Conditional Access asks whether the device is compliant, in report-only until the results are clean.', actions: [{ do: 'packet', edge: 'signin', label: 'device state', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
