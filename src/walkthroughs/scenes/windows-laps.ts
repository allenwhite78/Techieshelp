import type { Scene } from '../types'

/**
 * No. 122 (handoff part 2 §3.8): Windows LAPS. Built into supported Windows versions since the April 2023 update; a
 * policy from Intune or Group Policy; a unique local admin password per device backed up to Microsoft Entra ID or
 * Active Directory (optionally encrypted); scheduled rotation; reading a password with the right role; and
 * post-authentication actions. Names are fictional.
 */
export const windowsLaps: Scene = {
  slug: 'windows-laps',
  title: 'Windows LAPS',
  summary: 'How Windows LAPS gives every PC its own local administrator password: a policy from Intune or Group Policy, passwords backed up to Entra ID or AD, automatic rotation, who can read them, and resetting after use.',
  category: 'identity-security',
  notation: 'archimate',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'policy', kind: 'archimate:constraint', label: 'LAPS policy', sublabel: 'Intune or Group Policy', x: 20, y: 40, w: 220, h: 90 },
    { id: 'pc1', kind: 'archimate:device', label: 'LT-0412', sublabel: 'local admin: unique password', x: 20, y: 240, w: 220, h: 90 },
    { id: 'pc2', kind: 'archimate:device', label: 'LT-0413', sublabel: 'local admin: different password', x: 20, y: 420, w: 220, h: 90 },
    { id: 'entra', kind: 'archimate:application-component', label: 'Device object in Microsoft Entra ID', sublabel: 'or Active Directory', x: 440, y: 240, w: 260, h: 100 },
    { id: 'helpdesk', kind: 'archimate:business-role', label: 'Service desk engineer', sublabel: 'allowed to read LAPS passwords', x: 900, y: 240, w: 260, h: 100, hidden: true },
    { id: 'audit', kind: 'archimate:data-object', label: 'Audit log: who read which password', x: 900, y: 440, w: 260, h: 80, hidden: true },
  ],
  edges: [
    { id: 'p-1', from: 'policy', to: 'pc1', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: '1-e', from: 'pc1', to: 'entra', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'back up' },
    { id: '2-e', from: 'pc2', to: 'entra', kind: 'archimate:flow', fromSide: 'right', toSide: 'bottom', text: 'back up' },
    { id: 'h-e', from: 'helpdesk', to: 'entra', kind: 'archimate:flow', fromSide: 'left', toSide: 'right', route: 'straight', text: 'read', hidden: true },
    { id: 'e-a', from: 'entra', to: 'audit', kind: 'archimate:flow', fromSide: 'bottom', toSide: 'left', hidden: true },
  ],
  steps: [
    {
      id: 'problem', title: 'One password on every PC',
      caption: 'If every laptop’s built-in administrator account has the same password, stealing it from one machine unlocks all of them. That shared password is a classic route for attackers to spread.',
      actions: [{ do: 'highlight', target: ['pc1', 'pc2'], colour: 'rose' }],
    },
    {
      id: 'builtin', title: 'Windows LAPS is built in',
      caption: 'Windows Local Administrator Password Solution has been part of supported versions of Windows and Windows Server since the April 2023 update. It replaces the older add-on, legacy Microsoft LAPS.',
      actions: [{ do: 'packet', edge: 'p-1', label: 'policy', colour: 'violet' }],
    },
    {
      id: 'unique', title: 'A unique password per device',
      caption: 'Under the policy, each device generates its own strong local admin password, so LT-0412 and LT-0413 no longer share one.',
      actions: [{ do: 'badge', target: 'pc1', text: 'Unique', tone: 'ok' }, { do: 'badge', target: 'pc2', text: 'Unique', tone: 'ok', at: 400 }],
    },
    {
      id: 'backup', title: 'Backed up to Entra ID or AD',
      caption: 'Each device saves its password to its own device object in Microsoft Entra ID or in Active Directory, where it can be encrypted. One device writes to one directory.',
      actions: [{ do: 'packet', edge: '1-e', label: 'password' }, { do: 'packet', edge: '2-e', label: 'password', at: 400 }],
    },
    {
      id: 'rotate', title: 'Rotated on a schedule',
      caption: 'The password changes automatically, by default every 30 days, and the new one is backed up before it is used. Admins can also force a rotation from Intune or PowerShell.',
      actions: [{ do: 'packet', edge: '1-e', label: 'new password', colour: 'violet' }, { do: 'badge', target: 'entra', text: 'Updated', tone: 'ok', at: 900 }],
    },
    {
      id: 'read', title: 'Only the right people can read it',
      caption: 'A service desk engineer needs local admin on LT-0412. Reading the password needs a role with permission to read device local credentials, and every read is recorded.',
      actions: [{ do: 'show', target: ['helpdesk', 'h-e'] }, { do: 'packet', edge: 'h-e', label: 'read LT-0412', at: 300 }, { do: 'show', target: ['audit', 'e-a'], at: 900 }, { do: 'packet', edge: 'e-a', at: 1100 }],
    },
    {
      id: 'after', title: 'Reset after it’s used',
      caption: 'Post-authentication actions change the password, and can sign the account out, a set time after someone uses it, so a password that has been seen doesn’t stay valid.',
      actions: [{ do: 'badge', target: 'pc1', text: 'Rotated after use', tone: 'ok' }],
    },
  ],
  transcript: 'Windows LAPS as documented by Microsoft: built into supported Windows and Windows Server versions from the April 11, 2023 update, configured by Intune or Group Policy, backing up a unique local administrator password to Microsoft Entra ID or Windows Server Active Directory (with optional encryption in AD), scheduled rotation (30 days by default), role-based read access with auditing, and post-authentication actions. Explained in our own words; device names are fictional.',
  related: { tools: ['intune-compliance-baseline', 'windows-event-id-lookup'], articles: ['intune-compliance-policies-guide', 'group-policy-to-intune-migration'], walkthroughs: ['ad-attack-paths-defender-view', 'tiered-admin-paws', 'intune-compliance-conditional-access'] },
}
