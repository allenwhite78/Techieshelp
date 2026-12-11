import type { Scene } from '../../walkthroughs/types'

/** G2 PIM: admins are eligible and activate with MFA, justification and (for top roles) approval; emergency accounts stay permanent active. */
export const pimScene: Scene = {
  slug: 'guide-pim',
  title: 'Just-in-time admin roles',
  summary: 'Admins hold eligible role assignments in Privileged Identity Management. To use a role they activate it with MFA and a justification, and the most powerful roles also need approval. Activation expires on its own. Emergency access accounts keep a permanent active Global Administrator assignment.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'admins', kind: 'azure:users', label: 'Admins', sublabel: 'eligible', x: 40, y: 200, w: 240, h: 104 },
    { id: 'pim', kind: 'azure:pim', label: 'PIM', sublabel: 'MFA · reason · {{maxHours}}h max', x: 440, y: 200, w: 260, h: 104 },
    { id: 'role', kind: 'azure:entra-id', label: 'Entra role', sublabel: 'active until it expires', x: 860, y: 60, w: 250, h: 104 },
    { id: 'emergency', kind: 'azure:users', label: 'Emergency accounts', sublabel: 'permanent active GA', x: 860, y: 360, w: 250, h: 104 },
  ],
  edges: [
    { id: 'activate', from: 'admins', to: 'pim', kind: 'net:flow', route: 'straight', text: 'activate' },
    { id: 'grant', from: 'pim', to: 'role', kind: 'net:flow', route: 'straight', text: 'time-bound' },
    { id: 'always', from: 'emergency', to: 'role', kind: 'net:link', route: 'straight', text: 'always' },
  ],
  steps: [
    { id: 'eligible', title: 'Eligible, not active', caption: 'Admins have no rights until they activate, so a stolen session can’t quietly use the role.', actions: [{ do: 'badge', target: 'admins', text: 'eligible', tone: 'ok', sticky: true }] },
    { id: 'activate', title: 'Activate with MFA and a reason', caption: 'Activation asks for MFA and a justification; top roles also wait for an approver from {{approverGroup}}.', actions: [{ do: 'packet', edge: 'activate', label: 'request' }] },
    { id: 'grant', title: 'Time-bound access', caption: 'The role is active for at most {{maxHours}} hours, then expires.', actions: [{ do: 'packet', edge: 'grant', label: 'role', colour: 'lime' }] },
    { id: 'safe', title: 'A way back in', caption: 'Emergency accounts stay permanent active Global Administrators, so a PIM mistake can always be fixed.', actions: [{ do: 'badge', target: 'emergency', text: 'permanent', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['entra-pim-activation'] },
}
