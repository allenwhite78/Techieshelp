import type { Scene } from '../types'

/**
 * No. 58 (handoff part 2 §3.2): the ArchiMate Implementation and Migration elements working together: Plateaus and
 * the Gap between them, Work Packages assigned to a role, Deliverables they realise, Deliverables realising a
 * Plateau, and Implementation Events as milestones. ArchiMate 3.2 relationships; the email migration is fictional.
 */
const W = 210
export const implementationMigration: Scene = {
  slug: 'implementation-migration',
  title: 'Work packages, deliverables and plateaus',
  summary: 'How ArchiMate models change: plateaus and the gap between them, work packages assigned to a team, the deliverables they produce, how deliverables realise a plateau, and implementation events as milestones, in an email migration.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1200, h: 680 },
  nodes: [
    { id: 'p0', kind: 'archimate:plateau', label: 'Baseline: email on-premises', x: 20, y: 460, w: 200, h: 90 },
    { id: 'p1', kind: 'archimate:plateau', label: 'Transition: hybrid email', x: 250, y: 460, w: 420, h: 90, hidden: true },
    { id: 'p2', kind: 'archimate:plateau', label: 'Target: email in the cloud', x: 700, y: 460, w: 480, h: 90 },
    { id: 'gap', kind: 'archimate:gap', label: 'Gap: mailboxes and servers still on-premises', x: 360, y: 600, w: 440, h: 60, hidden: true },
    { id: 'role', kind: 'archimate:business-role', label: 'Messaging migration team', x: 480, y: 30, w: 260, h: 60, hidden: true },
    { id: 'e0', kind: 'archimate:implementation-event', label: 'Project approved', x: 20, y: 170, w: 190, h: 64, hidden: true },
    { id: 'wp1', kind: 'archimate:work-package', label: 'Set up hybrid and pilot', x: 250, y: 170, w: W, h: 64, hidden: true },
    { id: 'e1', kind: 'archimate:implementation-event', label: 'Pilot signed off', x: 500, y: 170, w: 190, h: 64, hidden: true },
    { id: 'wp2', kind: 'archimate:work-package', label: 'Migrate all mailboxes', x: 730, y: 170, w: W, h: 64, hidden: true },
    { id: 'e2', kind: 'archimate:implementation-event', label: 'Servers retired', x: 980, y: 170, w: 200, h: 64, hidden: true },
    { id: 'd1', kind: 'archimate:deliverable', label: 'Hybrid configuration', x: 250, y: 320, w: W, h: 64, hidden: true },
    { id: 'd2', kind: 'archimate:deliverable', label: 'Migrated mailboxes', x: 730, y: 320, w: W, h: 64, hidden: true },
  ],
  edges: [
    { id: 'g1', from: 'gap', to: 'p0', kind: 'archimate:association', fromSide: 'left', toSide: 'bottom', hidden: true },
    { id: 'g2', from: 'gap', to: 'p2', kind: 'archimate:association', fromSide: 'right', toSide: 'bottom', hidden: true },
    { id: 'a1', from: 'role', to: 'wp1', kind: 'archimate:assignment', fromSide: 'left', toSide: 'top', hidden: true },
    { id: 'a2', from: 'role', to: 'wp2', kind: 'archimate:assignment', fromSide: 'right', toSide: 'top', hidden: true },
    { id: 't0', from: 'e0', to: 'wp1', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't1', from: 'wp1', to: 'e1', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't2', from: 'e1', to: 'wp2', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 't3', from: 'wp2', to: 'e2', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight', hidden: true },
    { id: 'r1', from: 'wp1', to: 'd1', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'r2', from: 'wp2', to: 'd2', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'rp1', from: 'd1', to: 'p1', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
    { id: 'rp2', from: 'd2', to: 'p2', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight', hidden: true },
  ],
  steps: [
    {
      id: 'plateaus', title: 'Where we are, where we’re going',
      caption: 'In ArchiMate a Plateau is a stable state of the architecture over a period of time. Contoso’s baseline runs email on its own servers; the target runs it in the cloud.',
      actions: [{ do: 'highlight', target: ['p0', 'p2'] }],
    },
    {
      id: 'gap', title: 'The Gap between them',
      caption: 'A Gap records the difference between two plateaus: here, mailboxes and mail servers that are still on-premises. Gaps are what the change has to close.',
      actions: [{ do: 'show', target: 'gap' }, { do: 'draw', edge: 'g1', at: 300 }, { do: 'draw', edge: 'g2', at: 300 }, { do: 'highlight', target: 'gap', colour: 'rose', at: 700 }],
    },
    {
      id: 'work', title: 'Work packages, and who does them',
      caption: 'A Work Package is a piece of change with a clear goal, start and end: a project, or part of one. A team, modelled as a business role, is assigned to the work.',
      actions: [{ do: 'show', target: ['role', 'wp1', 'wp2'] }, { do: 'draw', edge: 'a1', at: 400 }, { do: 'draw', edge: 'a2', at: 400 }],
    },
    {
      id: 'deliverables', title: 'Work produces deliverables',
      caption: 'Each work package realises Deliverables: precisely defined results such as a hybrid configuration or a set of migrated mailboxes. Deliverables are what you can check were actually produced.',
      actions: [{ do: 'show', target: ['d1', 'd2'] }, { do: 'draw', edge: 'r1', at: 300 }, { do: 'draw', edge: 'r2', at: 300 }, { do: 'highlight', target: ['d1', 'd2'], colour: 'lime', at: 700 }],
    },
    {
      id: 'transition', title: 'Deliverables realise a plateau',
      caption: 'Deliverables in turn realise a plateau. The hybrid configuration gives a transition plateau: some mailboxes in the cloud, some on-premises, mail flowing between them. A runnable middle state lowers the risk.',
      actions: [{ do: 'show', target: 'p1' }, { do: 'draw', edge: 'rp1', at: 300 }, { do: 'highlight', target: 'p1', colour: 'cyan', at: 700 }],
    },
    {
      id: 'events', title: 'Milestones as implementation events',
      caption: 'Implementation Events mark milestones and decisions. Approval triggers the pilot; the pilot’s sign-off triggers the full migration. Triggering arrows show the order the work must happen in.',
      actions: [{ do: 'show', target: ['e0', 'e1'] }, { do: 'draw', edge: 't0', at: 300 }, { do: 'draw', edge: 't1', at: 600 }, { do: 'draw', edge: 't2', at: 900 }, { do: 'packet', edge: 't0', label: 'go', at: 1300 }, { do: 'packet', edge: 't2', label: 'go', at: 2100 }],
    },
    {
      id: 'target', title: 'Reaching the target',
      caption: 'Migrating every mailbox realises the target plateau, and the last milestone retires the old servers. The gap is closed.',
      actions: [{ do: 'draw', edge: 'rp2' }, { do: 'show', target: 'e2', at: 400 }, { do: 'draw', edge: 't3', at: 600 }, { do: 'highlight', target: 'p2', colour: 'lime', pulse: true, at: 1000 }, { do: 'badge', target: 'gap', text: 'Closed', tone: 'ok', at: 1200 }],
    },
    {
      id: 'roadmap', title: 'One model, a roadmap and a plan',
      caption: 'Modelled this way, the same elements give a roadmap of plateaus for executives and a plan of work packages and milestones for the delivery team, and both stay in step with the architecture.',
      actions: [{ do: 'highlight', target: ['p0', 'p1', 'p2'], colour: 'violet' }, { do: 'highlight', target: ['wp1', 'wp2', 'e0', 'e1', 'e2'], colour: 'amber', at: 600 }],
    },
  ],
  transcript: 'Uses the Implementation and Migration elements of the ArchiMate® 3.2 Specification (Work Package, Deliverable, Implementation Event, Plateau and Gap) and their relationships, explained in our own words. ArchiMate is a registered trademark of The Open Group. Contoso’s migration is fictional.',
  related: { tools: [], cheatSheets: ['archimate-notation'], walkthroughs: ['baseline-to-target-architecture', 'gap-analysis', 'togaf-adm-cycle'] },
}
