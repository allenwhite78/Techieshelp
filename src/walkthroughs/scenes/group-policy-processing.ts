import type { Scene } from '../types'

/**
 * Group Policy processing (Microsoft Learn: Group Policy processing; Group Policy loopback processing): computer
 * settings apply at start-up, user settings at sign-in, and both refresh in the background every 90 minutes with a
 * random offset of up to 30 minutes (domain controllers every 5 minutes). Order: Local, Site, Domain, then OUs from
 * parent to child (LSDOU); later settings win. Enforced links can't be blocked; Block Inheritance stops inherited
 * links. Security filtering needs Read and Apply (and, since MS16-072, the computer account needs Read); WMI filters run
 * on the client. Loopback (Merge or Replace) applies user settings based on the computer's OU. gpresult /h, gpupdate
 * /force, the GroupPolicy Operational event log. Names fictional.
 */
export const groupPolicyProcessing: Scene = {
  slug: 'group-policy-processing',
  title: 'How Group Policy is processed (LSDOU, loopback, WMI filters)',
  summary: 'How a Windows PC decides which Group Policy settings apply: when it checks, the Local–Site–Domain–OU order, Enforced and Block Inheritance, security and WMI filtering, loopback processing, and how to troubleshoot.',
  category: 'windows',
  notation: 'network',
  canvas: { w: 1200, h: 620 },
  groups: [
    { id: 'site', kind: 'zone', label: 'Site: London', x: 20, y: 20, w: 820, h: 580 },
    { id: 'domain', kind: 'zone', label: 'Domain: contoso.com', x: 50, y: 70, w: 760, h: 510 },
    { id: 'ou-ws', kind: 'zone', label: 'OU: Workstations', x: 290, y: 120, w: 490, h: 440 },
    { id: 'ou-sales', kind: 'zone', label: 'OU: Sales PCs', x: 320, y: 300, w: 430, h: 240 },
  ],
  nodes: [
    { id: 'dc', kind: 'net:server', label: 'Domain controller', sublabel: 'LDAP + SYSVOL', x: 80, y: 260, w: 180, h: 110 },
    { id: 'pc', kind: 'net:client', label: 'SALES-PC-07', sublabel: 'Windows 11', x: 360, y: 380, w: 180, h: 110 },
    { id: 'user', kind: 'net:user', label: 'Ana (Sales)', sublabel: 'user in OU: Staff', x: 560, y: 380, w: 170, h: 110 },
    { id: 'gp', kind: 'net:certificate', label: 'Resultant settings', sublabel: 'what actually applies', x: 940, y: 260, w: 220, h: 110 },
  ],
  edges: [
    { id: 'fetch', from: 'pc', to: 'dc', kind: 'net:link', fromSide: 'left', toSide: 'bottom' },
    { id: 'result', from: 'pc', to: 'gp', kind: 'net:flow', fromSide: 'top', toSide: 'left', hidden: true },
  ],
  steps: [
    {
      id: 'when', title: 'When Group Policy runs',
      caption: 'Computer settings apply when the PC starts, user settings when someone signs in. Both refresh in the background about every 90 minutes, with a random offset of up to 30 minutes so all PCs don’t ask at once. Domain controllers refresh every 5 minutes.',
      actions: [{ do: 'highlight', target: ['pc', 'user'] }, { do: 'badge', target: 'pc', text: 'every 90 min ± 30', tone: 'ok' }],
    },
    {
      id: 'fetch', title: 'Finding and downloading the policies',
      caption: 'The PC asks a domain controller which Group Policy Objects are linked to its site, domain and OUs, then reads each one’s files from the SYSVOL share. The same happens for the user, based on where the user account sits.',
      actions: [{ do: 'packet', edge: 'fetch', label: 'which GPOs?' }, { do: 'packet', edge: 'fetch', label: 'SYSVOL files', colour: 'lime', reverse: true, at: 900 }],
    },
    {
      id: 'lsdou', title: 'The order: Local, Site, Domain, OU',
      caption: 'Policies apply in the order Local, Site, Domain, then each OU from the top down to the one holding the PC. When two set the same thing, the one applied last wins, so the closest OU usually wins: here, Sales PCs beats Workstations.',
      actions: [{ do: 'highlight', target: 'site', colour: 'violet' }, { do: 'highlight', target: 'domain', colour: 'violet', at: 500 }, { do: 'highlight', target: 'ou-ws', colour: 'violet', at: 1000 }, { do: 'highlight', target: 'ou-sales', colour: 'lime', at: 1500 }],
    },
    {
      id: 'enforced', title: 'Enforced and Block Inheritance',
      caption: 'An OU can block inheritance, so links from higher up don’t apply to it. A link marked Enforced ignores that block and also wins over lower links that set the same thing. Use both sparingly: they make results hard to predict.',
      actions: [{ do: 'badge', target: 'domain', text: 'Enforced: wins', tone: 'ok' }, { do: 'badge', target: 'ou-sales', text: 'Block Inheritance', tone: 'warn', at: 600 }],
    },
    {
      id: 'filters', title: 'Security and WMI filters',
      caption: 'A linked GPO applies only if the PC or user has Read and Apply permission on it; the computer account needs Read even for user settings. A WMI filter runs a query on the PC, such as “Windows 11 only”, and skips the GPO if it returns nothing.',
      actions: [{ do: 'badge', target: 'pc', text: 'WMI: Windows 11? ✓', tone: 'ok' }, { do: 'highlight', target: 'pc', colour: 'violet' }],
    },
    {
      id: 'loopback', title: 'Loopback: settings by machine, not by user',
      caption: 'Normally Ana gets user settings from her own OU. With loopback processing on a kiosk or Remote Desktop host, she gets the user settings linked to the computer’s OU instead: Merge adds them to hers, Replace uses only the computer’s.',
      actions: [{ do: 'badge', target: 'user', text: 'loopback: Replace', tone: 'warn' }, { do: 'highlight', target: ['user', 'ou-sales'], colour: 'amber' }],
    },
    {
      id: 'result', title: 'The result, and settings that wait',
      caption: 'The PC combines everything into one resultant set. Some settings, such as software installation and folder redirection, only apply at start-up or sign-in, not in background refreshes, so they can take a restart or two to show.',
      actions: [{ do: 'show', target: 'result' }, { do: 'packet', edge: 'result', label: 'resultant set', colour: 'lime' }],
    },
    {
      id: 'troubleshoot', title: 'Troubleshooting',
      caption: 'Run gpresult /h report.html on the PC to see which GPOs applied, which were filtered out and why. gpupdate /force re-applies now. The Group Policy Operational event log shows timings and errors, including SYSVOL that couldn’t be read.',
      actions: [{ do: 'badge', target: 'gp', text: 'gpresult /h report.html', tone: 'ok' }, { do: 'highlight', target: 'gp', colour: 'lime' }],
    },
  ],
  related: { tools: ['gpo-intune-mapper', 'windows-event-id-lookup'], walkthroughs: ['windows-laps', 'intune-compliance-conditional-access', 'windows-update-wsus-wufb-autopatch'] },
}
