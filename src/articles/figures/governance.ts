import type { Scene } from '../../walkthroughs/types'

/**
 * Figures for the flagship article "How to build an architecture governance framework" (brief §4). Fictional
 * organisation: Contoso Retail. Drawn in ArchiMate 4 element names (Common-domain Process, Role and Event; Assessment
 * instead of Gap; Requirement instead of Constraint), checked against our ArchiMate 4 and 3.2 → 4 cheat sheets, which
 * follow the shared notation catalogue. Each figure is one still: its single step shows everything, and its `summary`
 * is the text description printed under it (and its alt text).
 */
const M = { w: 200, h: 70 }

const still = (title: string): Scene['steps'] => [{ id: 'all', title, caption: '', actions: [] }]

/** How the kinds of governance nest. */
export const figGovernanceNesting: Scene = {
  slug: 'fig-governance-nesting',
  title: 'How architecture governance fits inside other governance',
  summary: 'Corporate governance contains IT governance, which contains architecture governance. Architecture governance decides how architecture decisions are made and checked; the delivery teams beside it do the work. Decisions flow down into delivery, and evidence flows back up.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 520 },
  groups: [
    { id: 'corp', kind: 'zone', label: 'Corporate governance: the board, risk, audit', x: 20, y: 20, w: 1060, h: 480 },
    { id: 'it', kind: 'zone', label: 'IT governance (for example COBIT): investment, risk and value of IT', x: 60, y: 80, w: 980, h: 400 },
    { id: 'arch', kind: 'zone', label: 'Architecture governance: who decides, by what rules, with what evidence', x: 100, y: 150, w: 520, h: 300 },
    { id: 'mgmt', kind: 'zone', label: 'Management and delivery: doing the work', x: 660, y: 150, w: 340, h: 300 },
  ],
  nodes: [
    { id: 'board', kind: 'archimate:role', label: 'Architecture Board', x: 140, y: 210, ...M },
    { id: 'principles', kind: 'archimate:principle', label: 'Principles and standards', x: 380, y: 210, ...M },
    { id: 'decision', kind: 'archimate:business-object', label: 'Decisions (ADRs)', x: 140, y: 340, ...M },
    { id: 'evidence', kind: 'archimate:business-object', label: 'Compliance evidence', x: 380, y: 340, ...M },
    { id: 'teams', kind: 'archimate:business-actor', label: 'Project and product teams', x: 730, y: 210, ...M },
    { id: 'build', kind: 'archimate:process', label: 'Design, build and run', x: 730, y: 340, ...M },
  ],
  edges: [
    { id: 'e1', from: 'decision', to: 'teams', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: [[620, 375], [620, 245]], text: 'applies to' },
    { id: 'e2', from: 'build', to: 'evidence', kind: 'archimate:access', fromSide: 'left', toSide: 'right', route: 'straight', text: 'writes' },
    { id: 'e3', from: 'teams', to: 'build', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'e4', from: 'board', to: 'decision', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: 'straight' },
  ],
  steps: still('Governance nests'),
  related: {},
}

/** The building blocks of a framework (article §4). */
export const figGovernanceBuildingBlocks: Scene = {
  slug: 'fig-governance-building-blocks',
  title: 'The building blocks of an architecture governance framework',
  summary: 'A sponsor gives the framework its mandate. Principles and standards set the rules. Decision bodies (a design authority and an Architecture Board) run the review process, which records decisions as ADRs and approved exceptions as dispensations, all kept in the architecture repository. Metrics report how well it works, and the people running it need the skills to do so.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 560 },
  groups: [
    { id: 'why', kind: 'zone', label: 'Mandate and rules', x: 20, y: 20, w: 1060, h: 130 },
    { id: 'how', kind: 'zone', label: 'Decision bodies and processes', x: 20, y: 190, w: 1060, h: 150 },
    { id: 'what', kind: 'zone', label: 'Records, measures and people', x: 20, y: 380, w: 1060, h: 160 },
  ],
  nodes: [
    { id: 'sponsor', kind: 'archimate:stakeholder', label: 'Sponsor (CIO)', x: 50, y: 50, ...M },
    { id: 'goal', kind: 'archimate:goal', label: 'Better, faster, consistent decisions', x: 300, y: 50, w: 240, h: 70 },
    { id: 'principles', kind: 'archimate:principle', label: 'Principles', x: 580, y: 50, ...M },
    { id: 'standards', kind: 'archimate:requirement', label: 'Standards and reference architectures', x: 820, y: 50, w: 240, h: 70 },
    { id: 'da', kind: 'archimate:role', label: 'Design authority', x: 50, y: 230, ...M },
    { id: 'arb', kind: 'archimate:role', label: 'Architecture Board', x: 300, y: 230, ...M },
    { id: 'review', kind: 'archimate:process', label: 'Intake, review and decide', x: 580, y: 230, ...M },
    { id: 'compliance', kind: 'archimate:process', label: 'Compliance checks', x: 820, y: 230, ...M },
    { id: 'adr', kind: 'archimate:business-object', label: 'ADRs and dispensations', x: 300, y: 430, ...M },
    { id: 'repo', kind: 'archimate:application-component', label: 'Architecture repository', x: 50, y: 430, ...M },
    { id: 'metrics', kind: 'archimate:outcome', label: 'Metrics and quarterly report', x: 580, y: 430, ...M },
    { id: 'people', kind: 'archimate:business-actor', label: 'Architects and reviewers', x: 820, y: 430, ...M },
  ],
  edges: [
    { id: 'b1', from: 'sponsor', to: 'goal', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'b2', from: 'principles', to: 'goal', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'b3', from: 'standards', to: 'principles', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 'b4', from: 'da', to: 'arb', kind: 'archimate:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'escalate' },
    { id: 'b5', from: 'arb', to: 'review', kind: 'archimate:assignment', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'b6', from: 'review', to: 'compliance', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'b7', from: 'review', to: 'adr', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: [[680, 360], [400, 360]] },
    { id: 'b8', from: 'repo', to: 'adr', kind: 'archimate:access', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'b9', from: 'compliance', to: 'metrics', kind: 'archimate:influence', fromSide: 'bottom', toSide: 'right', route: [[920, 400], [800, 400], [800, 465]] },
    { id: 'b10', from: 'people', to: 'compliance', kind: 'archimate:assignment', fromSide: 'top', toSide: 'bottom', route: 'straight' },
  ],
  steps: still('Building blocks'),
  related: {},
}

/** Contoso Retail: motivation chain (article §6). */
export const figContosoMotivation: Scene = {
  slug: 'fig-contoso-motivation',
  title: 'Contoso Retail: why it needs architecture governance',
  summary: 'Contoso Retail’s CIO and CFO are concerned by two drivers: duplicate systems and audit findings. Assessments show three tools doing one job and security problems found at go-live. These lead to the goal of consistent, well-evidenced architecture decisions, with the outcome of fewer duplicate systems and no go-live surprises. A principle (reuse before buy) and a requirement (every high-risk change reviewed before build) realise the goal.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 500 },
  nodes: [
    { id: 'cio', kind: 'archimate:stakeholder', label: 'CIO', x: 30, y: 40, ...M },
    { id: 'cfo', kind: 'archimate:stakeholder', label: 'CFO', x: 30, y: 200, ...M },
    { id: 'd1', kind: 'archimate:driver', label: 'Duplicate systems', x: 290, y: 40, ...M },
    { id: 'd2', kind: 'archimate:driver', label: 'Audit findings', x: 290, y: 200, ...M },
    { id: 'a1', kind: 'archimate:assessment', label: 'Three tools do one job', x: 550, y: 40, ...M },
    { id: 'a2', kind: 'archimate:assessment', label: 'Security issues found at go-live', x: 550, y: 200, w: 220, h: 70 },
    { id: 'goal', kind: 'archimate:goal', label: 'Consistent, evidenced decisions', x: 830, y: 120, w: 240, h: 70 },
    { id: 'outcome', kind: 'archimate:outcome', label: 'Fewer duplicates, no go-live surprises', x: 830, y: 280, w: 240, h: 70 },
    { id: 'p1', kind: 'archimate:principle', label: 'Reuse before buy', x: 550, y: 400, ...M },
    { id: 'r1', kind: 'archimate:requirement', label: 'High-risk changes reviewed before build', x: 830, y: 400, w: 240, h: 70 },
  ],
  edges: [
    { id: 'm1', from: 'cio', to: 'd1', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'm2', from: 'cfo', to: 'd2', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'm3', from: 'd1', to: 'a1', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'm4', from: 'd2', to: 'a2', kind: 'archimate:association', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'm5', from: 'a1', to: 'goal', kind: 'archimate:influence', fromSide: 'right', toSide: 'left', route: [[800, 75], [800, 145]] },
    { id: 'm6', from: 'a2', to: 'goal', kind: 'archimate:influence', fromSide: 'right', toSide: 'left', route: [[800, 235], [800, 165]] },
    { id: 'm7', from: 'outcome', to: 'goal', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'm8', from: 'r1', to: 'outcome', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 'm9', from: 'p1', to: 'r1', kind: 'archimate:realization', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: still('Motivation'),
  related: {},
}

/** Contoso Retail: the governance process (article §6). */
export const figContosoProcess: Scene = {
  slug: 'fig-contoso-governance-process',
  title: 'Contoso Retail: the architecture review process',
  summary: 'A design submitted to the architecture inbox triggers triage. Triage sends low-risk work to a self-assessment, medium-risk work to the design authority and high-risk work to the Architecture Board. The review ends in a decision recorded as an ADR, with a time-limited dispensation if an exception is approved, and the compliance check at the delivery gate reads both.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 460 },
  nodes: [
    { id: 'submitted', kind: 'archimate:event', label: 'Design submitted', x: 20, y: 160, w: 170, h: 70 },
    { id: 'triage', kind: 'archimate:process', label: 'Triage', x: 230, y: 160, w: 160, h: 70 },
    { id: 'review', kind: 'archimate:process', label: 'Review', x: 440, y: 160, w: 160, h: 70 },
    { id: 'decide', kind: 'archimate:process', label: 'Decide and record', x: 650, y: 160, w: 180, h: 70 },
    { id: 'gate', kind: 'archimate:process', label: 'Compliance check at delivery gate', x: 870, y: 160, w: 210, h: 70 },
    { id: 'lead', kind: 'archimate:role', label: 'Lead architect', x: 230, y: 30, w: 160, h: 70 },
    { id: 'da', kind: 'archimate:role', label: 'Design authority', x: 440, y: 30, w: 160, h: 70 },
    { id: 'arb', kind: 'archimate:role', label: 'Architecture Board', x: 650, y: 30, w: 180, h: 70 },
    { id: 'adr', kind: 'archimate:business-object', label: 'ADR', x: 560, y: 340, w: 150, h: 70 },
    { id: 'disp', kind: 'archimate:business-object', label: 'Dispensation (expires)', x: 760, y: 340, w: 200, h: 70 },
  ],
  edges: [
    { id: 'p1', from: 'submitted', to: 'triage', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p2', from: 'triage', to: 'review', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p3', from: 'review', to: 'decide', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p4', from: 'decide', to: 'gate', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'p5', from: 'lead', to: 'triage', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'p6', from: 'da', to: 'review', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'p7', from: 'arb', to: 'decide', kind: 'archimate:assignment', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'p8', from: 'decide', to: 'adr', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: [[700, 300], [635, 300]] },
    { id: 'p9', from: 'decide', to: 'disp', kind: 'archimate:access', fromSide: 'bottom', toSide: 'top', route: [[780, 300], [860, 300]] },
  ],
  steps: still('Review process'),
  related: {},
}

/** Contoso Retail: decision traceability (article §6). */
export const figContosoTraceability: Scene = {
  slug: 'fig-contoso-traceability',
  title: 'Contoso Retail: tracing a decision from requirement to system',
  summary: 'The requirement “one customer record across channels” is realised by the Customer Data Platform application component. ADR-017, which chose that platform, is linked to both the requirement and the component, and so is a dispensation letting the old loyalty app keep its own customer table until 30 June 2027. Anyone looking at the component can follow the links back to why it exists.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 420 },
  nodes: [
    { id: 'goal', kind: 'archimate:goal', label: 'Know each customer once', x: 30, y: 40, w: 220, h: 70 },
    { id: 'req', kind: 'archimate:requirement', label: 'One customer record across channels', x: 30, y: 220, w: 240, h: 70 },
    { id: 'adr', kind: 'archimate:business-object', label: 'ADR-017: adopt a CDP', x: 380, y: 40, w: 220, h: 70 },
    { id: 'cdp', kind: 'archimate:application-component', label: 'Customer Data Platform', x: 380, y: 220, w: 220, h: 70 },
    { id: 'disp', kind: 'archimate:business-object', label: 'Dispensation D-004 (until 30 Jun 2027)', x: 700, y: 40, w: 280, h: 70 },
    { id: 'legacy', kind: 'archimate:application-component', label: 'Loyalty app (legacy)', x: 700, y: 220, w: 280, h: 70 },
  ],
  edges: [
    { id: 't1', from: 'req', to: 'goal', kind: 'archimate:realization', fromSide: 'top', toSide: 'bottom', route: 'straight' },
    { id: 't2', from: 'cdp', to: 'req', kind: 'archimate:realization', fromSide: 'left', toSide: 'right', route: 'straight' },
    { id: 't3', from: 'adr', to: 'cdp', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'chose' },
    { id: 't4', from: 'adr', to: 'req', kind: 'archimate:association', fromSide: 'left', toSide: 'top', route: [[150, 75]] },
    { id: 't5', from: 'disp', to: 'legacy', kind: 'archimate:association', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'allows' },
    { id: 't6', from: 'disp', to: 'adr', kind: 'archimate:association', fromSide: 'left', toSide: 'right', route: 'straight', text: 'exception to' },
  ],
  steps: still('Traceability'),
  related: {},
}

/** Contoso Retail: 90-day rollout plateaus (article §6 and §7). */
export const figContosoRollout: Scene = {
  slug: 'fig-contoso-rollout',
  title: 'Contoso Retail: rolling out governance in 90 days',
  summary: 'Contoso moves from a baseline with no governance, through a pilot plateau at week 10 with principles, a charter and two pilot projects, to running governance at week 13 with reporting. Work packages (set up, pilot, scale) realise deliverables such as the charter, the principles and the first quarterly report. An assessment records what changes between baseline and target.',
  category: 'archimate',
  notation: 'archimate',
  canvas: { w: 1100, h: 460 },
  nodes: [
    { id: 'base', kind: 'archimate:plateau', label: 'Baseline: no governance', x: 30, y: 40, w: 230, h: 70 },
    { id: 'pilot', kind: 'archimate:plateau', label: 'Pilot (week 10)', x: 430, y: 40, w: 230, h: 70 },
    { id: 'target', kind: 'archimate:plateau', label: 'Running (week 13)', x: 830, y: 40, w: 230, h: 70 },
    { id: 'assess', kind: 'archimate:assessment', label: 'What changes: decisions recorded, risk reviewed early', x: 300, y: 150, w: 500, h: 60 },
    { id: 'wp1', kind: 'archimate:work-package', label: 'Set up (weeks 1–6)', x: 30, y: 260, w: 230, h: 70 },
    { id: 'wp2', kind: 'archimate:work-package', label: 'Pilot (weeks 7–10)', x: 430, y: 260, w: 230, h: 70 },
    { id: 'wp3', kind: 'archimate:work-package', label: 'Scale (weeks 11–13)', x: 830, y: 260, w: 230, h: 70 },
    { id: 'dl1', kind: 'archimate:deliverable', label: 'Charter, principles, RACI', x: 30, y: 370, w: 230, h: 70 },
    { id: 'dl2', kind: 'archimate:deliverable', label: 'Two pilot reviews, ADRs', x: 430, y: 370, w: 230, h: 70 },
    { id: 'dl3', kind: 'archimate:deliverable', label: 'First quarterly report', x: 830, y: 370, w: 230, h: 70 },
  ],
  edges: [
    { id: 'r1', from: 'base', to: 'pilot', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r2', from: 'pilot', to: 'target', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r3', from: 'assess', to: 'target', kind: 'archimate:association', fromSide: 'right', toSide: 'bottom', route: [[945, 180]] },
    { id: 'r4', from: 'assess', to: 'base', kind: 'archimate:association', fromSide: 'left', toSide: 'bottom', route: [[145, 180]] },
    { id: 'r5', from: 'wp1', to: 'dl1', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'r6', from: 'wp2', to: 'dl2', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'r7', from: 'wp3', to: 'dl3', kind: 'archimate:realization', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'r8', from: 'wp1', to: 'wp2', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'r9', from: 'wp2', to: 'wp3', kind: 'archimate:triggering', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: still('Rollout'),
  related: {},
}

/** Review tiers as a triage flow (article §7.6). */
export const figReviewTiers: Scene = {
  slug: 'fig-review-tiers',
  title: 'Triage: which review a change gets',
  summary: 'A change is triaged by three questions. If it follows an approved pattern with no new technology, the team self-assesses and records an ADR. If it adds technology, data or integration within one domain, the design authority reviews it asynchronously. If it is hard to reverse, crosses domains, costs over the threshold or needs an exception, it goes to the Architecture Board.',
  category: 'archimate',
  notation: 'decision',
  canvas: { w: 1100, h: 420 },
  nodes: [
    { id: 'start', kind: 'flow:start', label: 'Change proposed', x: 20, y: 40, w: 180, h: 50 },
    { id: 'q1', kind: 'flow:check', label: 'Approved pattern, no new technology?', x: 250, y: 30, w: 240, h: 70 },
    { id: 'q2', kind: 'flow:check', label: 'Hard to reverse, cross-domain, over the cost threshold or needs an exception?', x: 540, y: 30, w: 300, h: 70 },
    { id: 't1', kind: 'flow:allow', label: 'Tier 1: self-assess + ADR', x: 250, y: 300, w: 240, h: 50 },
    { id: 't2', kind: 'flow:allow', label: 'Tier 2: design authority (async)', x: 880, y: 40, w: 200, h: 50 },
    { id: 't3', kind: 'flow:deny', label: 'Tier 3: Architecture Board', x: 540, y: 300, w: 300, h: 50 },
  ],
  edges: [
    { id: 'f1', from: 'start', to: 'q1', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'f2', from: 'q1', to: 't1', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'yes' },
    { id: 'f3', from: 'q1', to: 'q2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'no' },
    { id: 'f4', from: 'q2', to: 't3', kind: 'net:flow', fromSide: 'bottom', toSide: 'top', route: 'straight', text: 'yes' },
    { id: 'f5', from: 'q2', to: 't2', kind: 'net:flow', fromSide: 'right', toSide: 'left', route: 'straight', text: 'no' },
  ],
  steps: still('Review tiers'),
  related: {},
}

export const GOVERNANCE_FIGURES: Scene[] = [figGovernanceNesting, figGovernanceBuildingBlocks, figContosoMotivation, figContosoProcess, figContosoTraceability, figContosoRollout, figReviewTiers]
