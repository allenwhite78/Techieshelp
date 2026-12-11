import type { Scene } from '../../walkthroughs/types'

/** G2 macOS enrolment: Apple Business hands company Macs to Intune through the ADE token; the push certificate lets Intune manage them. */
export const intuneMacosScene: Scene = {
  slug: 'guide-intune-macos',
  title: 'macOS enrolment',
  summary: 'Apple Business knows which Macs your organisation bought and passes them to Intune through the enrolment token. When a user switches one on, it enrols with the enrolment policy, and Intune manages it through Apple’s push service.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'abm', kind: 'net:cloud', label: 'Apple Business', sublabel: 'purchased Macs', x: 40, y: 60, w: 250, h: 104 },
    { id: 'apple', kind: 'net:cloud', label: 'Apple push service', sublabel: 'MDM push certificate', x: 40, y: 340, w: 250, h: 104 },
    { id: 'intune', kind: 'azure:intune', label: 'Intune', sublabel: '{{adeName}} · {{policyName}}', x: 450, y: 200, w: 260, h: 104 },
    { id: 'mac', kind: 'azure:devices', label: 'Company Mac', sublabel: 'locked enrolment', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'token', from: 'abm', to: 'intune', kind: 'net:flow', route: 'straight', text: 'ADE token' },
    { id: 'push', from: 'apple', to: 'intune', kind: 'net:link', route: 'straight', text: 'push certificate' },
    { id: 'enrol', from: 'mac', to: 'intune', kind: 'net:flow', route: 'straight', text: 'enrols at setup' },
  ],
  steps: [
    { id: 'trust', title: 'Connect Apple and Intune', caption: 'The push certificate and the ADE token both use your organisation Apple ID and renew yearly.', actions: [{ do: 'packet', edge: 'push', label: 'certificate' }, { do: 'packet', edge: 'token', label: 'token', at: 500 }] },
    { id: 'enrol', title: 'The Mac enrols itself', caption: 'Switched on by its user, the Mac gets {{policyName}} and enrols during setup.', actions: [{ do: 'packet', edge: 'enrol', label: 'enrol' }] },
    { id: 'locked', title: 'Managed for good', caption: 'Locked enrolment means the user can’t remove management.', actions: [{ do: 'badge', target: 'mac', text: 'managed', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
