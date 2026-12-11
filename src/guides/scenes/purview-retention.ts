import type { Scene } from '../../walkthroughs/types'

/** G2 retention policies: one static policy for Exchange, SharePoint and OneDrive, a separate one for Teams; deleted items are kept in Recoverable Items or the Preservation Hold library until the period ends. Generic nodes (no Purview icon). */
export const purviewRetentionScene: Scene = {
  slug: 'guide-purview-retention',
  title: 'Retention policies',
  summary: 'A retention policy covers Exchange, SharePoint and OneDrive; Teams gets its own. When someone deletes an item that’s still under retention, a copy is kept (Recoverable Items for mail, the Preservation Hold library for files) until the period ends, then removed.',
  category: 'cloud-infrastructure',
  notation: 'azure',
  canvas: { w: 1150, h: 560 },
  nodes: [
    { id: 'policy', kind: 'net:server', label: '{{policyName}}', sublabel: '{{retentionDays}} days, then delete', x: 40, y: 120, w: 260, h: 104 },
    { id: 'teamsPolicy', kind: 'net:server', label: '{{teamsPolicyName}}', sublabel: 'Teams only', x: 40, y: 380, w: 260, h: 104, hidden: true },
    { id: 'exchange', kind: 'net:server', label: 'Exchange mailboxes', sublabel: 'Recoverable Items', x: 470, y: 40, w: 250, h: 104 },
    { id: 'spo', kind: 'net:database', label: 'SharePoint and OneDrive', sublabel: 'Preservation Hold library', x: 470, y: 220, w: 250, h: 104 },
    { id: 'teams', kind: 'net:server', label: 'Teams chats and channels', sublabel: 'SubstrateHolds', x: 470, y: 400, w: 250, h: 104, hidden: true },
    { id: 'users', kind: 'azure:users', label: 'Users', sublabel: 'delete an item', x: 880, y: 220, w: 220, h: 104 },
  ],
  edges: [
    { id: 'toMail', from: 'policy', to: 'exchange', kind: 'net:link', route: 'straight' },
    { id: 'toFiles', from: 'policy', to: 'spo', kind: 'net:link', route: 'straight' },
    { id: 'toTeams', from: 'teamsPolicy', to: 'teams', kind: 'net:link', route: 'straight', hidden: true },
    { id: 'delete', from: 'users', to: 'spo', kind: 'net:flow', route: 'straight', text: 'deletes' },
  ],
  steps: [
    { id: 'cover', title: 'One policy for mail and files', caption: '{{policyName}} covers every mailbox, site and OneDrive.', actions: [{ do: 'badge', target: 'policy', text: 'static scope', tone: 'ok' }] },
    { id: 'teams', title: 'Teams gets its own', caption: 'A static policy can’t mix Teams with other locations, so {{teamsPolicyName}} covers Teams.', actions: [{ do: 'show', target: ['teamsPolicy', 'teams', 'toTeams'] }] },
    { id: 'kept', title: 'Deleted, but kept', caption: 'When a user deletes a file under retention, a copy stays in the Preservation Hold library until {{retentionDays}} days have passed.', actions: [{ do: 'packet', edge: 'delete', label: 'file' }, { do: 'badge', target: 'spo', text: 'copy kept', tone: 'ok', sticky: true, at: 900 }] },
  ],
  related: { walkthroughs: ['sensitivity-labels-dlp'] },
}
