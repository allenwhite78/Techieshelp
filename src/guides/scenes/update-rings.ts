import type { Scene } from '../../walkthroughs/types'

/** G2 update rings: a monthly update reaches the pilot ring first, the broad ring days later; pause stops it if the pilot finds a problem. Azure icons. */
export const updateRingsScene: Scene = {
  slug: 'guide-update-rings',
  title: 'Windows update rings',
  summary: 'Each month’s quality update reaches the pilot ring straight away and the broad ring a few days later. Deadlines make sure it installs. If the pilot finds a problem, the broad ring is paused before the update reaches everyone.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 500 },
  nodes: [
    { id: 'wu', kind: 'net:cloud', label: 'Windows Update', sublabel: 'monthly quality update', x: 40, y: 190, w: 210, h: 104 },
    { id: 'pilot', kind: 'azure:devices', label: '{{pilotGroup}}', sublabel: 'Ring - Pilot · day 0', x: 460, y: 50, w: 240, h: 104 },
    { id: 'broad', kind: 'azure:devices', label: '{{broadGroup}}', sublabel: 'Ring - Broad · day {{broadDeferral}}', x: 460, y: 320, w: 240, h: 104 },
    { id: 'devices', kind: 'azure:intune', label: 'Intune', sublabel: 'rings assigned to device groups', x: 880, y: 190, w: 220, h: 104 },
  ],
  edges: [
    { id: 'toPilot', from: 'wu', to: 'pilot', kind: 'net:flow', route: 'straight', text: 'day 0' },
    { id: 'toBroad', from: 'wu', to: 'broad', kind: 'net:flow', route: 'straight', text: 'day {{broadDeferral}}' },
    { id: 'manage', from: 'devices', to: 'pilot', kind: 'net:link', route: 'straight' },
    { id: 'manage2', from: 'devices', to: 'broad', kind: 'net:link', route: 'straight' },
  ],
  steps: [
    { id: 'pilot', title: 'Pilot first', caption: 'The pilot ring installs the update straight away, with a 1-day deadline and 2-day grace period.', actions: [{ do: 'packet', edge: 'toPilot', label: 'KB' }, { do: 'badge', target: 'pilot', text: 'updated', tone: 'ok', sticky: true, at: 800 }] },
    { id: 'broad', title: 'Everyone else a few days later', caption: 'After {{broadDeferral}} days with no problems, the broad ring installs the same update.', actions: [{ do: 'packet', edge: 'toBroad', label: 'KB' }, { do: 'badge', target: 'broad', text: 'updated', tone: 'ok', sticky: true, at: 800 }] },
    { id: 'pause', title: 'Or pause if the pilot finds a problem', caption: 'If the pilot reports trouble, pausing the broad ring stops the update reaching everyone while you investigate.', actions: [{ do: 'badge', target: 'broad', text: 'paused', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['intune-compliance-conditional-access'] },
}
