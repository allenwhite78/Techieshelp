import type { Scene } from '../types'

/**
 * No. 93 (handoff part 2 §3.4): Intune enrolment, compliance and Conditional Access. A laptop enrols and gets a
 * device object in Entra ID, Intune evaluates a compliance policy and reports the state, a Conditional Access policy
 * requires a compliant device, an allowed sign-in, then a non-compliant device blocked and fixed. Official Azure
 * icons; names are fictional.
 */
const N = { w: 160, h: 110 }
export const intuneComplianceConditionalAccess: Scene = {
  slug: 'intune-compliance-conditional-access',
  title: 'Intune enrolment, compliance and Conditional Access',
  summary: 'How a company laptop earns access to Microsoft 365: enrolment in Intune, a compliance policy check, the result recorded in Microsoft Entra ID, and a Conditional Access policy that only lets compliant devices in.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1200, h: 620 },
  nodes: [
    { id: 'pc', kind: 'azure:devices', label: 'Priya’s laptop', sublabel: 'Windows 11', x: 40, y: 250, ...N },
    { id: 'intune', kind: 'azure:intune', label: 'Intune', x: 400, y: 60, ...N },
    { id: 'entra', kind: 'azure:entra-id', label: 'Microsoft Entra ID', sublabel: 'device object', x: 390, y: 280, w: 180, h: 80 },
    { id: 'ca', kind: 'azure:conditional-access', label: 'Require a compliant device', x: 740, y: 250, ...N, hidden: true },
    { id: 'm365', kind: 'net:cloud', label: 'Exchange Online and SharePoint', x: 1000, y: 250, w: 180, h: 110, hidden: true },
  ],
  edges: [
    { id: 'pc-i', from: 'pc', to: 'intune', kind: 'net:flow', fromSide: 'top', toSide: 'left', text: 'enrol' },
    { id: 'pc-e', from: 'pc', to: 'entra', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'sign in' },
    { id: 'i-e', from: 'intune', to: 'entra', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'compliance state', hidden: true },
    { id: 'e-ca', from: 'entra', to: 'ca', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'ca-m', from: 'ca', to: 'm365', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'enrol', title: 'The laptop enrols',
      caption: 'Priya’s new laptop is set up with Windows Autopilot and enrols in Intune. It also gets a device object in Microsoft Entra ID, so the device itself has an identity, not just Priya.',
      actions: [{ do: 'packet', edge: 'pc-i', label: 'enrol' }, { do: 'highlight', target: 'entra', colour: 'violet', at: 900 }],
    },
    {
      id: 'policy', title: 'A compliance policy applies',
      caption: 'Intune assigns a compliance policy: BitLocker on, a minimum Windows version, a firewall and antivirus running, and, with Defender for Endpoint, a machine risk score no higher than low.',
      actions: [{ do: 'packet', edge: 'pc-i', label: 'policy', reverse: true, colour: 'violet' }, { do: 'badge', target: 'pc', text: 'Checking settings', at: 900 }],
    },
    {
      id: 'state', title: 'Compliance is written to Entra ID',
      caption: 'The laptop reports its settings, Intune evaluates them and marks the device compliant. That state is written to the device object in Entra ID, where Conditional Access can read it.',
      actions: [{ do: 'draw', edge: 'i-e' }, { do: 'packet', edge: 'i-e', label: 'compliant', colour: 'lime', at: 300 }, { do: 'badge', target: 'pc', text: 'Compliant', tone: 'ok', sticky: true, at: 1100 }],
    },
    {
      id: 'ca', title: 'Conditional Access requires it',
      caption: 'A Conditional Access policy for Exchange Online and SharePoint has the grant control “Require device to be marked as compliant”. Being the right person isn’t enough; the device has to pass too.',
      actions: [{ do: 'show', target: ['ca', 'm365'] }, { do: 'draw', edge: 'e-ca', at: 300 }, { do: 'draw', edge: 'ca-m', at: 300 }],
    },
    {
      id: 'allowed', title: 'Sign in from the compliant laptop',
      caption: 'Priya opens Outlook. Her sign-in carries the device’s identity, Entra ID finds it compliant, Conditional Access grants access and a token is issued for Exchange Online.',
      actions: [{ do: 'packet', edge: 'pc-e', label: 'sign in + device' }, { do: 'packet', edge: 'e-ca', at: 800 }, { do: 'badge', target: 'ca', text: 'Grant', tone: 'ok', at: 1300 }, { do: 'packet', edge: 'ca-m', label: 'token', colour: 'lime', at: 1600 }],
    },
    {
      id: 'drift', title: 'BitLocker gets turned off',
      caption: 'Weeks later BitLocker is suspended and not resumed. At the next check-in Intune marks the laptop non-compliant, after any grace period the policy allows, and updates Entra ID.',
      actions: [{ do: 'badge', target: 'pc', text: 'Non-compliant', tone: 'fail', sticky: true }, { do: 'packet', edge: 'i-e', label: 'non-compliant', colour: 'rose', at: 600 }],
    },
    {
      id: 'blocked', title: 'Blocked, with a way to fix it',
      caption: 'Her next sign-in is blocked by Conditional Access. The message points to the Company Portal, which shows what is wrong. Once BitLocker is back on and the device checks in, access returns.',
      actions: [{ do: 'packet', edge: 'pc-e', label: 'sign in + device' }, { do: 'badge', target: 'ca', text: 'Block', tone: 'fail', at: 900 }],
    },
    {
      id: 'tips', title: 'Roll out carefully',
      caption: 'Start Conditional Access policies in report-only mode to see their effect, keep emergency access accounts excluded, and decide what to do about personal devices before requiring compliance.',
      actions: [{ do: 'highlight', target: ['intune', 'ca'], colour: 'cyan' }],
    },
  ],
  transcript: 'Microsoft Intune enrolment and device compliance policies, device objects in Microsoft Entra ID, compliance state used by Conditional Access with the “Require device to be marked as compliant” grant control, grace periods, the Company Portal and report-only mode, as documented by Microsoft. Explained in our own words with official Azure icons; names are fictional.',
  related: { tools: ['intune-compliance-baseline', 'conditional-access-planner', 'windows11-readiness', 'gpo-intune-mapper'], articles: ['intune-compliance-policies-guide', 'conditional-access-planning-automation'], walkthroughs: ['conditional-access-evaluation', 'zero-trust-request-path', 'mfa-number-matching'] },
}
