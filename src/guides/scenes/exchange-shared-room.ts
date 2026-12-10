import type { Scene } from '../../walkthroughs/types'

/** G2 shared and room mailboxes: a group gets Full Access and Send As on an unlicensed shared mailbox; a room books itself. Azure icons + generic nodes. */
export const exchangeSharedRoomScene: Scene = {
  slug: 'guide-exchange-shared-room',
  title: 'Shared and room mailboxes',
  summary: 'Members of a mail-enabled security group open and send from an unlicensed shared mailbox whose own sign-in is blocked. A room mailbox accepts free slots and declines clashes, with an optional delegate for special rooms.',
  category: 'email',
  notation: 'azure',
  canvas: { w: 1150, h: 540 },
  nodes: [
    { id: 'group', kind: 'azure:groups', label: '{{groupName}}', sublabel: 'mail-enabled security group', x: 60, y: 80, w: 230, h: 104 },
    { id: 'shared', kind: 'net:server', label: '{{sharedName}}', sublabel: '{{sharedAlias}}@{{domain}} · no licence', x: 460, y: 80, w: 250, h: 104 },
    { id: 'room', kind: 'net:server', label: '{{roomName}}', sublabel: 'room · {{capacity}} people', x: 460, y: 340, w: 250, h: 104, hidden: true },
    { id: 'calendar', kind: 'azure:users', label: 'Meeting organisers', sublabel: 'Outlook', x: 60, y: 340, w: 230, h: 104, hidden: true },
    { id: 'delegate', kind: 'azure:users', label: 'Delegate', sublabel: 'special rooms only', x: 880, y: 340, w: 220, h: 104, hidden: true },
  ],
  edges: [
    { id: 'access', from: 'group', to: 'shared', kind: 'net:flow', route: 'straight', text: 'Full Access + Send As' },
    { id: 'book', from: 'calendar', to: 'room', kind: 'net:flow', route: 'straight', text: 'invite', hidden: true },
    { id: 'approve', from: 'room', to: 'delegate', kind: 'net:link', route: 'straight', text: 'request', hidden: true },
  ],
  steps: [
    { id: 'shared', title: 'A shared mailbox, no licence', caption: '{{sharedName}} is a shared mailbox: no licence up to 50 GB, and its own sign-in is blocked.', actions: [{ do: 'badge', target: 'shared', text: 'sign-in blocked', tone: 'ok', sticky: true }] },
    { id: 'access', title: 'Access through a group', caption: '{{groupName}} has Full Access and Send As, so joiners and leavers are just a group change.', actions: [{ do: 'packet', edge: 'access', label: 'open + send' }] },
    { id: 'room', title: 'A room that books itself', caption: '{{roomName}} accepts free slots and declines clashes automatically.', actions: [{ do: 'show', target: ['room', 'calendar', 'book'] }, { do: 'packet', edge: 'book', label: 'invite' }, { do: 'badge', target: 'room', text: 'accepted', tone: 'ok', at: 900 }] },
    { id: 'approval', title: 'Optional approval', caption: 'For special rooms, requests go to a delegate instead of being accepted automatically.', actions: [{ do: 'show', target: ['delegate', 'approve'] }, { do: 'packet', edge: 'approve', label: 'request', colour: 'lime' }] },
  ],
  related: { walkthroughs: ['mail-flow-spf-dkim-dmarc'] },
}
