import type { Scene } from '../../walkthroughs/types'

/** G5 Duo for RDP: a Windows logon needs the password and a Duo approval; Safe Mode is the way back in. Generic network notation. */
export const duoRdpScene: Scene = {
  slug: 'guide-duo-rdp',
  title: 'Duo two-factor authentication for RDP',
  summary: 'A user connects to the server over RDP and enters their Windows password. Duo’s credential provider on the server asks Duo’s cloud service, which pushes a prompt to the user’s phone. The logon completes only after approval, and fails closed if Duo can’t be reached.',
  category: 'identity-security',
  notation: 'network',
  canvas: { w: 1150, h: 520 },
  nodes: [
    { id: 'users', kind: 'net:user', label: 'Admin', sublabel: '{{pilotGroup}}', x: 40, y: 200, w: 220, h: 104 },
    { id: 'server', kind: 'net:server', label: '{{server}}', sublabel: 'Duo credential provider', x: 440, y: 200, w: 260, h: 104 },
    { id: 'duo', kind: 'net:server', label: 'Duo', sublabel: 'API hostname · TCP 443', x: 860, y: 200, w: 250, h: 104 },
  ],
  edges: [
    { id: 'rdp', from: 'users', to: 'server', kind: 'net:flow', route: 'straight', text: 'RDP + password' },
    { id: 'check', from: 'server', to: 'duo', kind: 'net:flow', route: 'straight', text: '2FA request' },
    { id: 'push', from: 'duo', to: 'users', kind: 'net:flow', fromSide: 'bottom', toSide: 'bottom', route: [[985, 400], [150, 400]], text: 'push to phone', hidden: true },
  ],
  steps: [
    { id: 'logon', title: 'Password first', caption: 'The user connects over RDP and enters their Windows password; Duo’s credential provider then contacts Duo.', actions: [{ do: 'packet', edge: 'rdp', label: 'password' }, { do: 'packet', edge: 'check', label: 'request', at: 700 }] },
    { id: 'push', title: 'Approve on the phone', caption: 'Duo pushes a prompt to the user’s enrolled device; the logon completes only after approval.', actions: [{ do: 'show', target: ['push'] }, { do: 'packet', edge: 'push', label: 'approve?', colour: 'lime' }, { do: 'badge', target: 'server', text: 'logged on', tone: 'ok', sticky: true, at: 900 }] },
    { id: 'failclosed', title: 'Fails closed, with a way back', caption: 'With fail-open off, no Duo means no logon. Safe Mode bypasses Duo if you need to get back in.', actions: [{ do: 'badge', target: 'duo', text: 'unreachable = refused', tone: 'warn' }] },
  ],
  related: { walkthroughs: ['mfa-number-matching'] },
}
