import type { Scene } from '../types'

/**
 * Microsoft Entra Conditional Access, drawn in ArchiMate. CA runs after first-factor authentication and
 * protects token issuance. A policy applies when all its assignments and conditions match; every applicable
 * policy must be satisfied (AND) and Block in any applicable policy wins. Grant controls first, then session
 * controls. Group/role targeting is evaluated when a token is issued. Risk conditions need Entra ID P2.
 */
export const conditionalAccessEvaluation: Scene = {
  slug: 'conditional-access-evaluation',
  title: 'Entra ID Conditional Access policy evaluation',
  summary: 'How Microsoft Entra Conditional Access gathers signals about a sign-in, works out which policies apply, combines their controls and decides whether to issue a token.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  groups: [{ id: 'entra', kind: 'archimate:grouping', label: 'Microsoft Entra ID', x: 290, y: 30, w: 590, h: 630 }],
  nodes: [
    { id: 'user', kind: 'archimate:business-actor', label: 'Alex (user)', x: 40, y: 75, w: 200, h: 70 },
    { id: 'device', kind: 'archimate:device', label: 'Laptop LT-042', x: 40, y: 200, w: 200, h: 70 },
    { id: 'location', kind: 'archimate:location', label: 'Location: office network', x: 40, y: 320, w: 200, h: 70 },
    { id: 'risk', kind: 'archimate:data-object', label: 'Sign-in risk: low', x: 40, y: 440, w: 200, h: 70 },
    { id: 'auth', kind: 'archimate:application-function', label: 'Primary authentication', x: 410, y: 80, w: 220, h: 80 },
    { id: 'ca', kind: 'archimate:application-function', label: 'Conditional Access evaluation', x: 380, y: 300, w: 280, h: 90 },
    { id: 'token', kind: 'archimate:data-object', label: 'Access token', x: 700, y: 305, w: 160, h: 80 },
    { id: 'p1', kind: 'archimate:requirement', label: 'Require MFA: all users', x: 310, y: 540, w: 170, h: 80 },
    { id: 'p2', kind: 'archimate:requirement', label: 'Block legacy authentication', x: 500, y: 540, w: 170, h: 80 },
    { id: 'p3', kind: 'archimate:requirement', label: 'Compliant device: Office 365', x: 690, y: 540, w: 170, h: 80 },
    { id: 'app', kind: 'archimate:application-component', label: 'Exchange Online', x: 950, y: 300, w: 210, h: 90 },
  ],
  edges: [
    { id: 'sign-in', from: 'user', to: 'auth', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -10], route: 'straight', hidden: true },
    { id: 'to-ca', from: 'auth', to: 'ca', kind: 'archimate:triggering', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 's-device', from: 'device', to: 'ca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, -18], route: [[340, 235], [340, 327]], hidden: true },
    { id: 's-location', from: 'location', to: 'ca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [-10, 0], route: 'straight', hidden: true },
    { id: 's-risk', from: 'risk', to: 'ca', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', offset: [0, 18], route: [[340, 475], [340, 363]], hidden: true },
    { id: 'u-p1', from: 'p1', to: 'ca', kind: 'archimate:influence', fromSide: 'top', toSide: 'bottom', offset: [0, -125], route: 'straight', hidden: true },
    { id: 'u-p2', from: 'p2', to: 'ca', kind: 'archimate:influence', fromSide: 'top', toSide: 'bottom', offset: [0, 65], route: 'straight', hidden: true },
    { id: 'u-p3', from: 'p3', to: 'ca', kind: 'archimate:influence', fromSide: 'top', toSide: 'bottom', offset: [0, 115], route: [[775, 460], [635, 460]], hidden: true },
    { id: 'issue', from: 'ca', to: 'token', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'use', from: 'token', to: 'app', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'sign-in', title: 'Alex signs in to Exchange Online',
      caption: 'Alex opens Outlook on the web from a work laptop. Entra first checks who Alex is with the primary sign-in, such as a password or passkey. Conditional Access hasn’t run yet.',
      actions: [{ do: 'draw', edge: 'sign-in' }, { do: 'packet', edge: 'sign-in', label: 'sign-in', at: 400 }, { do: 'highlight', target: ['user', 'auth'], at: 1600 }],
    },
    {
      id: 'after-auth', title: 'Conditional Access runs after authentication',
      caption: 'Conditional Access doesn’t replace sign-in. Once Entra knows who Alex is, it decides whether to issue a token for this app and on what terms. It runs again whenever a new token is requested.',
      actions: [{ do: 'draw', edge: 'to-ca' }, { do: 'highlight', target: 'ca', pulse: true, at: 900 }],
    },
    {
      id: 'signals', title: 'Gather the signals',
      caption: 'Entra collects the facts about this sign-in: the user and their groups, the app, the device and whether Intune marks it compliant, the network location, the client app type and, with Entra ID P2, sign-in and user risk.',
      actions: [
        { do: 'draw', edge: 's-device' }, { do: 'packet', edge: 's-device', label: 'compliant', colour: 'cyan', at: 400 },
        { do: 'draw', edge: 's-location', at: 600 }, { do: 'packet', edge: 's-location', label: 'office IP', colour: 'cyan', at: 1000 },
        { do: 'draw', edge: 's-risk', at: 1200 }, { do: 'packet', edge: 's-risk', label: 'low', colour: 'cyan', at: 1600 },
      ],
    },
    {
      id: 'scope', title: 'Which policies apply?',
      caption: 'Every enabled policy is checked. A policy applies only if all its assignments match: users, target app and conditions. Outlook on the web uses modern authentication, so the legacy authentication block is not in scope.',
      actions: [
        { do: 'draw', edge: 'u-p1' }, { do: 'draw', edge: 'u-p2', at: 300 }, { do: 'draw', edge: 'u-p3', at: 600 },
        { do: 'highlight', target: ['p1', 'p3'], at: 1400 },
        { do: 'dim', except: ['p1', 'p3', 'ca', 'u-p1', 'u-p3'], at: 1400 },
        { do: 'badge', target: 'p2', text: 'Not in scope', tone: 'warn', sticky: true, at: 1400 },
      ],
    },
    {
      id: 'combine', title: 'Combine the controls',
      caption: 'Policies have no order or priority. Every policy that applies must be satisfied, so Alex needs MFA and a compliant device. If any applicable policy said Block, Block would win over everything else.',
      actions: [{ do: 'highlight', target: 'ca', pulse: true }, { do: 'badge', target: 'ca', text: 'MFA AND compliant', tone: 'ok', sticky: true, place: 'top-left', at: 500 }],
    },
    {
      id: 'grant', title: 'Satisfy the grant controls',
      caption: 'The laptop already reports as compliant, so that control is met without a prompt. MFA isn’t yet met in this session, so Alex gets an Authenticator prompt. Only when every control is satisfied does evaluation continue.',
      actions: [
        { do: 'badge', target: 'device', text: 'Compliant', tone: 'ok', sticky: true, place: 'top-left' },
        { do: 'packet', edge: 'sign-in', label: 'MFA prompt', colour: 'amber', reverse: true, at: 600 },
        { do: 'badge', target: 'user', text: 'MFA done', tone: 'ok', sticky: true, place: 'top-left', at: 2000 },
      ],
    },
    {
      id: 'issue', title: 'Apply session controls and issue the token',
      caption: 'Session controls are applied next, such as how often Alex must sign in again or limits inside the app. Then Entra issues the access token for Exchange Online.',
      actions: [{ do: 'draw', edge: 'issue' }, { do: 'packet', edge: 'issue', label: 'token', colour: 'lime', at: 400 }, { do: 'highlight', target: 'token', at: 1600 }],
    },
    {
      id: 'access', title: 'Access, until the next token request',
      caption: 'Exchange accepts the token. When it expires the app asks for a new one and the policies run again. A user added to a targeted group is caught only at that next token. Test changes in report-only mode first.',
      actions: [{ do: 'draw', edge: 'use' }, { do: 'packet', edge: 'use', label: 'access token', colour: 'lime', at: 400 }, { do: 'badge', target: 'app', text: 'Access granted', tone: 'ok', at: 1700 }],
    },
  ],
  related: { tools: ['conditional-access-planner', 'entra-role-finder'], articles: ['conditional-access-planning-automation'], walkthroughs: ['mfa-number-matching', 'zero-trust-request-path'] },
}
