import type { Scene } from '../../walkthroughs/types'

/** G1 #3 Conditional Access baseline: who signs in, which policy applies, what they reach. Azure icons. */
export const conditionalAccessBaselineScene: Scene = {
  slug: 'guide-conditional-access-baseline',
  title: 'A Conditional Access baseline',
  summary: 'Admins, users, legacy clients and risky sign-ins each meet a different baseline policy before they reach your apps, with emergency access excluded from all of them.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 620 },
  nodes: [
    { id: 'admins', kind: 'azure:pim', label: 'Admin roles', sublabel: '{{prefix}}001 · {{prefix}}006', x: 40, y: 30, w: 180, h: 104 },
    { id: 'users', kind: 'azure:users', label: 'All users', sublabel: '{{prefix}}002', x: 40, y: 180, w: 180, h: 104 },
    { id: 'legacy', kind: 'net:client', label: 'Legacy client', sublabel: 'IMAP · POP · SMTP AUTH', x: 40, y: 330, w: 180, h: 104 },
    { id: 'risk', kind: 'azure:defender', label: 'Risky sign-in', sublabel: '{{prefix}}004 · {{prefix}}005 (P2)', x: 40, y: 480, w: 180, h: 104 },
    { id: 'ca', kind: 'azure:conditional-access', label: 'Conditional Access', sublabel: 'report-only first', x: 480, y: 255, w: 190, h: 104 },
    { id: 'device', kind: 'azure:intune', label: 'Compliant device', x: 480, y: 30, w: 190, h: 104, hidden: true },
    { id: 'apps', kind: 'azure:enterprise-apps', label: 'Microsoft 365 and apps', x: 900, y: 255, w: 200, h: 104 },
    { id: 'ea', kind: 'azure:groups', label: '{{groupName}}', sublabel: 'excluded everywhere', x: 480, y: 480, w: 190, h: 104 },
  ],
  edges: [
    { id: 'a-ca', from: 'admins', to: 'ca', kind: 'net:flow', route: 'straight' },
    { id: 'u-ca', from: 'users', to: 'ca', kind: 'net:flow', route: 'straight' },
    { id: 'l-ca', from: 'legacy', to: 'ca', kind: 'net:flow', route: 'straight' },
    { id: 'r-ca', from: 'risk', to: 'ca', kind: 'net:flow', route: 'straight' },
    { id: 'ca-apps', from: 'ca', to: 'apps', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'dev-ca', from: 'device', to: 'ca', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'ea-ca', from: 'ea', to: 'ca', kind: 'net:link', route: 'straight', text: 'exclude' },
  ],
  steps: [
    { id: 'ea', title: 'Emergency access is excluded', caption: 'Every policy excludes the emergency access group, so a mistake can always be undone.', actions: [{ do: 'highlight', target: 'ea' }] },
    { id: 'admins', title: 'Admins: phishing-resistant MFA', caption: 'The 14 admin roles must use a passkey, Windows Hello for Business or a certificate: methods a phishing kit can’t relay.', actions: [{ do: 'packet', edge: 'a-ca', label: 'admin sign-in' }, { do: 'packet', edge: 'ca-apps', label: 'passkey ✓', colour: 'lime', at: 1300 }] },
    { id: 'users', title: 'Everyone: MFA', caption: 'All users need multifactor authentication for all resources.', actions: [{ do: 'packet', edge: 'u-ca', label: 'sign-in' }, { do: 'packet', edge: 'ca-apps', label: 'MFA ✓', colour: 'lime', at: 1300 }] },
    { id: 'legacy', title: 'Legacy authentication: blocked', caption: 'Exchange ActiveSync and other legacy clients can’t do MFA, so they are blocked outright.', actions: [{ do: 'packet', edge: 'l-ca', label: 'basic auth', colour: 'rose' }, { do: 'badge', target: 'legacy', text: 'Blocked', tone: 'fail', at: 1300 }] },
    { id: 'risk', title: 'Risk: step up or remediate', caption: 'With Entra ID P2, medium and high sign-in risk needs fresh MFA, and high user risk must be remediated.', actions: [{ do: 'packet', edge: 'r-ca', label: 'risk: high', colour: 'amber' }, { do: 'badge', target: 'risk', text: 'Step up', tone: 'warn', at: 1300 }] },
    { id: 'device', title: 'Admins on managed devices', caption: 'Admin sessions also need a compliant or Microsoft Entra hybrid joined device.', actions: [{ do: 'show', target: ['device', 'dev-ca'] }] },
    { id: 'on', title: 'Report-only, then on', caption: 'Each policy runs in report-only first; after review they are switched on one at a time, admins first.', actions: [{ do: 'badge', target: 'ca', text: 'On', tone: 'ok', sticky: true }] },
  ],
  related: { tools: ['conditional-access-planner'] },
}
