import type { Scene } from '../../walkthroughs/types'

/** Deadline guide D3: senders move off SMTP AUTH Basic auth: devices to a relay connector, internal alerts to HVE, apps to OAuth. Network notation. */
export const smtpAuthBasicScene: Scene = {
  slug: 'guide-smtp-auth-basic',
  title: 'Moving off SMTP AUTH Basic authentication',
  summary: 'Scanners and printers stop signing in to smtp.office365.com with a password and relay through an inbound connector on the MX endpoint instead. Internal-only senders use High Volume Email, and apps keep SMTP AUTH but sign in with OAuth.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'devices', kind: 'net:client', label: 'Scanners and printers', sublabel: '{{deviceIp}}', x: 40, y: 40, w: 280, h: 104 },
    { id: 'apps', kind: 'net:server', label: 'Apps', sublabel: 'OAuth · SMTP.SendAsApp', x: 40, y: 400, w: 280, h: 104 },
    { id: 'relay', kind: 'net:firewall', label: 'Inbound connector', sublabel: '{{mxHost}} · 25', x: 440, y: 40, w: 280, h: 104 },
    { id: 'hve', kind: 'net:server', label: 'High Volume Email', sublabel: 'internal only · 587', x: 440, y: 220, w: 280, h: 104 },
    { id: 'exo', kind: 'net:cloud', label: 'Exchange Online', sublabel: '{{domain}}', x: 840, y: 220, w: 270, h: 104 },
  ],
  edges: [
    { id: 'relayed', from: 'devices', to: 'relay', kind: 'net:flow', route: 'straight', text: 'no password' },
    { id: 'in', from: 'relay', to: 'exo', kind: 'net:flow', fromSide: 'right', toSide: 'top', route: [[975, 92]], text: 'relay' },
    { id: 'hveflow', from: 'hve', to: 'exo', kind: 'net:flow', route: 'straight', text: 'internal' },
    { id: 'oauth', from: 'apps', to: 'exo', kind: 'net:flow', fromSide: 'right', toSide: 'bottom', route: [[975, 452]], text: 'SMTP AUTH · OAuth token' },
  ],
  steps: [
    { id: 'find', title: 'Find the Basic auth senders', caption: 'The SMTP AUTH Clients report lists every address still signing in with a password.', actions: [{ do: 'badge', target: 'exo', text: 'report', tone: 'warn', sticky: false }] },
    { id: 'relay', title: 'Devices relay instead', caption: 'Scanners and printers send to the MX endpoint on port 25 through a connector that trusts your IP or certificate.', actions: [{ do: 'packet', edge: 'relayed', label: 'scan' }, { do: 'packet', edge: 'in', label: 'scan', at: 700 }] },
    { id: 'hve', title: 'Internal alerts use HVE', caption: 'High Volume Email takes internal-only mail in volume.', actions: [{ do: 'packet', edge: 'hveflow', label: 'alert' }] },
    { id: 'oauth', title: 'Apps use OAuth', caption: 'Apps keep SMTP AUTH but present a token instead of a stored password.', actions: [{ do: 'packet', edge: 'oauth', label: 'token', colour: 'lime' }, { do: 'badge', target: 'exo', text: 'Modern Auth only', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['mail-flow-spf-dkim-dmarc'] },
}
