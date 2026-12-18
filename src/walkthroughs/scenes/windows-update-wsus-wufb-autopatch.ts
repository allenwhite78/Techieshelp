import type { Scene } from '../types'

/**
 * Windows update management. WSUS: a server syncs the update catalogue from Microsoft Update, admins approve, and
 * clients pointed at it by policy scan and download from it. WSUS was deprecated on 20 Sep 2024 (no new features,
 * existing support continues); the role remains in Windows Server 2025, and Microsoft's November 2026 announcements
 * say it is removed from the next Windows Server release. Windows Update for Business: policies (Intune or Group
 * Policy) set deferrals, deadlines and rings while devices download from Windows Update with Delivery Optimization.
 * Windows Autopatch: Microsoft's service on top of Intune and Windows Update for Business that runs the rings and
 * can pause releases (full features with Windows Enterprise E3/F3 or above). Azure Update Manager covers servers.
 */
export const windowsUpdateWsusWufbAutopatch: Scene = {
  slug: 'windows-update-wsus-wufb-autopatch',
  title: 'Windows Update flow: WSUS vs Windows Update for Business vs Autopatch',
  summary: 'Three ways to manage Windows updates: approving them on your own WSUS server, setting rules for Windows Update with Windows Update for Business, or letting Windows Autopatch run the rings, and what to use for servers.',
  category: 'windows',
  notation: 'network',
  canvas: { w: 1200, h: 600 },
  nodes: [
    { id: 'msu', kind: 'net:cloud', label: 'Windows Update', sublabel: 'Microsoft’s service', x: 500, y: 20, w: 220, h: 110 },
    { id: 'wsus', kind: 'net:server', label: 'WSUS server', sublabel: 'approve and host updates', x: 60, y: 240, w: 220, h: 110 },
    { id: 'intune', kind: 'net:cloud', label: 'Intune policies', sublabel: 'rings, deferrals, deadlines', x: 920, y: 450, w: 230, h: 110 },
    { id: 'pilot', kind: 'net:client', label: 'Pilot ring', sublabel: 'IT and keen users', x: 300, y: 450, w: 190, h: 110 },
    { id: 'broad', kind: 'net:client', label: 'Broad ring', sublabel: 'everyone else', x: 560, y: 450, w: 190, h: 110 },
    { id: 'servers', kind: 'net:server', label: 'Servers', sublabel: 'Azure Update Manager', x: 920, y: 240, w: 230, h: 110 },
  ],
  edges: [
    { id: 'sync', from: 'msu', to: 'wsus', kind: 'net:link', fromSide: 'left', toSide: 'top' },
    { id: 'w2p', from: 'wsus', to: 'pilot', kind: 'net:link', fromSide: 'bottom', toSide: 'left' },
    { id: 'd2p', from: 'msu', to: 'pilot', kind: 'net:link', fromSide: 'bottom', toSide: 'top' },
    { id: 'd2b', from: 'msu', to: 'broad', kind: 'net:link', fromSide: 'bottom', toSide: 'top' },
    { id: 'pol', from: 'intune', to: 'broad', kind: 'net:flow', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'srv', from: 'msu', to: 'servers', kind: 'net:link', fromSide: 'right', toSide: 'top' },
  ],
  steps: [
    {
      id: 'questions', title: 'Two questions',
      caption: 'Every update method answers two questions: where do the update files come from, and who decides when each device installs them? WSUS, Windows Update for Business and Autopatch answer them differently.',
      actions: [{ do: 'highlight', target: ['msu', 'pilot', 'broad'] }],
    },
    {
      id: 'wsus', title: 'WSUS: your own server decides',
      caption: 'A WSUS server copies Microsoft’s update catalogue, an admin approves updates for groups of computers, and Group Policy points PCs at the server, which also hosts the files. It works offline from the internet, but every update waits for a person.',
      actions: [{ do: 'packet', edge: 'sync', label: 'catalogue sync' }, { do: 'badge', target: 'wsus', text: 'approved: KB-2026-12', tone: 'ok', at: 900 }, { do: 'packet', edge: 'w2p', label: 'approved updates', colour: 'lime', at: 1300 }],
    },
    {
      id: 'deprecated', title: 'WSUS is on its way out',
      caption: 'Microsoft deprecated WSUS in September 2024: no new features, though it still works and is still supported. The role is in Windows Server 2025, and Microsoft has said it won’t be in the next release. Plan a move for anything that relies on it.',
      actions: [{ do: 'badge', target: 'wsus', text: 'deprecated, still supported', tone: 'warn' }, { do: 'dim', except: ['wsus', 'msu', 'pilot', 'sync', 'w2p'] }],
    },
    {
      id: 'wufb', title: 'Windows Update for Business: rules, not approvals',
      caption: 'Devices download straight from Windows Update, sharing files with nearby PCs through Delivery Optimization. Policies from Intune or Group Policy set the rules: how many days to defer, when installing becomes compulsory, and when to restart.',
      actions: [{ do: 'packet', edge: 'pol', label: 'defer 7 days', colour: 'violet' }, { do: 'packet', edge: 'd2b', label: 'direct download', at: 900 }],
    },
    {
      id: 'rings', title: 'Rings stagger the risk',
      caption: 'Put a small pilot group on zero days’ deferral and everyone else a few days behind. If an update breaks something, it shows up in the pilot first and you can pause the broad ring before it spreads. Deadlines stop devices putting updates off for ever.',
      actions: [{ do: 'packet', edge: 'd2p', label: 'day 0' }, { do: 'packet', edge: 'd2b', label: 'day 7', colour: 'violet', at: 900 }, { do: 'badge', target: 'pilot', text: 'issue? pause broad', tone: 'warn', at: 1500 }],
    },
    {
      id: 'autopatch', title: 'Autopatch: Microsoft runs the rings',
      caption: 'Windows Autopatch is a service built on Intune and Windows Update for Business. It creates the rings, moves updates through them, watches for problems and can pause a release, with reports in Intune. Its full features need Windows Enterprise E3 or F3 or above.',
      actions: [{ do: 'badge', target: 'intune', text: 'Autopatch-managed rings', tone: 'ok' }, { do: 'highlight', target: ['intune', 'pilot', 'broad'], colour: 'lime' }],
    },
    {
      id: 'servers', title: 'Servers are different',
      caption: 'Autopatch and Windows Update for Business are aimed at Windows client PCs. For servers, Microsoft points to Azure Update Manager, which also covers on-premises and other-cloud servers through Azure Arc, with maintenance windows and reports.',
      actions: [{ do: 'packet', edge: 'srv', label: 'maintenance window' }, { do: 'highlight', target: 'servers', colour: 'violet' }],
    },
    {
      id: 'choose', title: 'Choosing',
      caption: 'Cloud-managed laptops: Windows Update for Business rings in Intune, or Autopatch if licensed. Isolated networks with no internet: WSUS or Configuration Manager for now. Servers: Azure Update Manager or your existing tooling, with a plan for life after WSUS.',
      actions: [{ do: 'highlight', target: ['intune', 'servers', 'wsus'], colour: 'lime' }],
    },
  ],
  related: { tools: ['gpo-intune-mapper', 'windows-error-translator'], walkthroughs: ['group-policy-processing', 'intune-compliance-conditional-access', 'change-advisory-board'] },
}
