import type { Sheet } from '../types'

export const sheet: Sheet = {
  slug: 'group-policy-processing',
  title: 'Group Policy processing order cheat sheet',
  area: 'windows-m365',
  summary: 'How Group Policy decides which setting wins: LSDOU order, link order, Block Inheritance and Enforced, security and WMI filtering, loopback processing, refresh timing and troubleshooting.',
  description: 'Group Policy processing on one page: LSDOU order, link order, Enforced and Block Inheritance, security and WMI filtering, loopback, refresh timing and gpresult.',
  inShort:
    'Group Policy applies local, site, domain, then OUs from parent to child (LSDOU), and the last setting applied wins. Within one container, link order 1 has the highest precedence. Block Inheritance stops parent GPOs reaching an OU unless they are Enforced, and Enforced GPOs always win. Filters decide who a GPO applies to, loopback applies user settings by computer, and gpresult shows the result.',
  version: '1.0',
  checked: '2026-12-10',
  pages: 1,
  tools: ['gpo-intune-mapper', 'ldap-filter-builder', 'powershell-admin-builder'],
  sheets: ['windows-security-event-ids', 'conditional-access-building-blocks', 'powershell-essentials'],
  articles: ['group-policy-to-intune-migration', 'intune-compliance-policies-guide'],
  sources: [
    { title: 'Microsoft Learn: Group Policy processing', url: 'https://learn.microsoft.com/windows-server/identity/ad-ds/manage/group-policy/group-policy-processing' },
    { title: 'Microsoft Learn: Loopback processing of Group Policy', url: 'https://learn.microsoft.com/troubleshoot/windows-server/group-policy/loopback-processing-of-group-policy' },
    { title: 'Microsoft Learn: gpresult', url: 'https://learn.microsoft.com/windows-server/administration/windows-commands/gpresult' },
    { title: 'Microsoft Learn: Group Policy refresh interval', url: 'https://learn.microsoft.com/windows/client-management/mdm/policy-csp-admx-grouppolicy' },
  ],
  faqs: [
    { question: 'What is the Group Policy processing order?', answer: 'Local policy, then site, then domain, then OUs from the top down to the object’s own OU. Settings applied later override earlier ones, so the closest OU usually wins.' },
    { question: 'What is the difference between Enforced and Block Inheritance?', answer: 'Block Inheritance on an OU stops GPOs linked above it from applying. Enforced on a GPO link makes it apply anyway and win over conflicting settings below it.' },
    { question: 'When should I use loopback processing?', answer: 'When user settings should depend on the computer, such as kiosks, RDS servers or labs. Merge adds the computer’s user settings to the user’s own; Replace uses only the computer’s.' },
    { question: 'How often does Group Policy refresh?', answer: 'Every 90 minutes with a random offset of up to 30 minutes on members, and every 5 minutes on domain controllers, plus at startup and logon. Some settings, like software install, only apply at startup or logon.' },
  ],
  blocks: [
    {
      kind: 'table',
      title: 'Order of processing (last wins)',
      columns: ['Order', 'Level', 'Notes'],
      mono: [0],
      rows: [
        ['1', 'Local', 'The machine’s own policy (lowest precedence)'],
        ['2', 'Site', 'GPOs linked to the AD site'],
        ['3', 'Domain', 'Default Domain Policy and others linked to the domain'],
        ['4', 'OU, parent → child', 'Each nested OU in turn; the closest OU is last'],
      ],
      note: 'Within one container, links apply from the highest number up, so link order 1 is applied last and wins.',
    },
    {
      kind: 'table',
      title: 'Changing the order',
      columns: ['Setting', 'Set on', 'Effect'],
      rows: [
        ['Block Inheritance', 'An OU or domain', 'GPOs linked above don’t apply'],
        ['Enforced', 'A GPO link', 'Applies through Block Inheritance and wins conflicts below'],
        ['Link disabled', 'A GPO link', 'That link is ignored'],
        ['GPO status', 'The GPO', 'Disable its user or computer half (faster processing)'],
      ],
      note: 'If two Enforced GPOs conflict, the one linked higher up (closer to the domain) wins.',
    },
    {
      kind: 'table',
      title: 'Who it applies to',
      columns: ['Filter', 'How'],
      rows: [
        ['Location', 'Computer settings follow the computer object’s OU; user settings the user’s OU'],
        ['Security filtering', 'Needs Read and Apply group policy; Authenticated Users or Domain Computers must keep Read'],
        ['WMI filter', 'A query such as Win32_OperatingSystem where ProductType = 1 (workstations)'],
        ['Item-level targeting', 'Preferences only: per item, by group, OS, IP range and more'],
      ],
    },
    {
      kind: 'kv',
      title: 'Loopback processing',
      items: [
        { k: 'Merge', v: 'User’s own GPOs apply, then the computer OU’s user settings on top' },
        { k: 'Replace', v: 'Only the computer OU’s user settings apply' },
        { k: 'Set at', v: 'Computer Configuration › Administrative Templates › System › Group Policy › Configure user Group Policy loopback processing mode' },
      ],
    },
    {
      kind: 'commands',
      title: 'Troubleshooting',
      lang: 'powershell',
      items: [
        { cmd: 'gpupdate /force', desc: 'Reapply all policy now' },
        { cmd: 'gpresult /r', desc: 'Applied and filtered GPOs, summary' },
        { cmd: 'gpresult /h C:\\Temp\\gp.html /f', desc: 'Full HTML report with winning GPO per setting' },
        { cmd: 'gpresult /r /scope computer', desc: 'Computer side only' },
        { cmd: 'Get-GPResultantSetOfPolicy -Computer pc042 -User priya -ReportType Html -Path C:\\Temp\\rsop.html', desc: 'Remote RSoP report' },
        { cmd: 'Get-GPInheritance -Target "OU=Laptops,DC=contoso,DC=com"', desc: 'Links and inheritance on an OU' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Traps',
      items: [
        'A user GPO linked to an OU that holds only computers does nothing (unless loopback).',
        'Removing Authenticated Users from security filtering without adding Read back breaks the GPO.',
        'Folder redirection and software install only apply at logon or startup.',
        'Password policy for domain accounts comes only from GPOs linked at the domain; use fine-grained policies for exceptions.',
        'Event log: Applications and Services › Microsoft › Windows › GroupPolicy › Operational.',
      ],
    },
  ],
}
