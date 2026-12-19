import type { Scene } from '../../walkthroughs/types'

/** Upgrade guide: Exchange Server 2016 and 2019 to Subscription Edition. In place from 2019, legacy (mailbox moves) from 2016. Generic notation. */
export const exchangeSeUpgradeScene: Scene = {
  slug: 'guide-exchange-se-upgrade',
  title: 'Exchange Server 2016 and 2019 to Subscription Edition',
  summary: 'Prepare Active Directory, upgrade Exchange 2019 servers in place one DAG member at a time, and move mailboxes off Exchange 2016 to new SE servers before decommissioning it.',
  category: 'email',
  notation: 'network',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'ad', kind: 'net:server', label: 'Active Directory', sublabel: 'PrepareSchema · PrepareAD', x: 40, y: 40, w: 260, h: 104 },
    { id: 'backup', kind: 'net:database', label: 'Tested backups', sublabel: 'AD and Exchange', x: 40, y: 400, w: 260, h: 104 },
    { id: 'ex2019', kind: 'net:server', label: '{{exServer}}', sublabel: 'Exchange 2019 CU14/CU15', x: 445, y: 40, w: 270, h: 104 },
    { id: 'partner', kind: 'net:server', label: '{{exPartnerFqdn}}', sublabel: 'DAG partner', x: 445, y: 230, w: 270, h: 104 },
    { id: 'ex2016', kind: 'net:server', label: 'Exchange 2016 CU23', sublabel: 'legacy path', x: 445, y: 400, w: 270, h: 104 },
    { id: 'exse', kind: 'net:server', label: 'Exchange Server SE', sublabel: 'CU1 · SE product key', x: 860, y: 230, w: 260, h: 104 },
  ],
  edges: [
    { id: 'p', from: 'ad', to: 'ex2019', kind: 'net:flow', route: 'straight', text: 'prepare first' },
    { id: 'm', from: 'ex2019', to: 'partner', kind: 'net:flow', route: 'straight', text: 'maintenance mode' },
    { id: 'u', from: 'ex2019', to: 'exse', kind: 'net:flow', route: 'straight', text: 'Setup /Mode:Upgrade' },
    { id: 'mv', from: 'ex2016', to: 'exse', kind: 'net:flow', route: 'straight', text: 'move mailboxes' },
  ],
  steps: [
    { id: 'prepare', title: 'Prepare Active Directory', caption: 'From the SE CU1 media: PrepareAD, and PrepareSchema first when coming from 2016 or 2019 CU14.', actions: [{ do: 'packet', edge: 'p', label: 'schema' }] },
    { id: 'drain', title: 'Drain the DAG member', caption: 'Databases and queued mail move to the partner while this server is upgraded.', actions: [{ do: 'packet', edge: 'm', label: 'drain' }] },
    { id: 'inplace', title: 'Upgrade 2019 in place', caption: 'The same as installing a CU. Then enter the SE product key and return the server to service.', actions: [{ do: 'packet', edge: 'u', label: 'CU1' }, { do: 'badge', target: 'exse', text: 'SE key', tone: 'ok', sticky: true }] },
    { id: 'legacy', title: 'Move off Exchange 2016', caption: 'New SE servers, arbitration mailboxes first, then users. Decommission 2016 before SE CU3 blocks it.', actions: [{ do: 'packet', edge: 'mv', label: 'mailboxes' }, { do: 'badge', target: 'ex2016', text: 'decommission', tone: 'warn', sticky: true }] },
  ],
  related: { walkthroughs: ['change-advisory-board'] },
}
