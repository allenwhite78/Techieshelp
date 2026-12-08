/**
 * TOGAF ADM reference data: factual summaries of the TOGAF Standard, 10th Edition, in our own words. Nothing is
 * reproduced from the standard. One source for the cheat sheet, the reference page (/reference/togaf) and the
 * TOGAF starter walkthrough. TOGAF® is a registered trademark of The Open Group.
 */

export const TOGAF_EDITION = 'The TOGAF Standard, 10th Edition'

export type AdmPhaseId = 'preliminary' | 'a' | 'b' | 'c' | 'd' | 'e' | 'f' | 'g' | 'h' | 'requirements'
export type AdmPhase = {
  id: AdmPhaseId
  /** Short label for the wheel: "A", "Preliminary". */
  key: string
  name: string
  /** Name for small spaces such as the wheel. */
  short: string
  purpose: string
  /** One line for the printed cheat sheet: purpose, then key outputs. */
  brief: [string, string]
  inputs: string[]
  outputs: string[]
  /** Typical catalogues, matrices and diagrams, described in general terms. */
  artifacts: string[]
  /** How ArchiMate is commonly used in this phase. */
  archimate: string
}

export const ADM_PHASES: AdmPhase[] = [
  {
    id: 'preliminary', key: 'Preliminary', name: 'Preliminary', short: 'Preliminary',
    purpose: 'Set up the architecture practice: agree scope, principles, governance and how you will tailor TOGAF to your organisation.',
    brief: ['Set up the practice: scope, principles, governance, tailoring', 'Architecture principles, tailored framework'],
    inputs: ['Business strategy and plans', 'Existing frameworks and governance', 'How the organisation is structured'],
    outputs: ['Architecture principles', 'A tailored architecture framework', 'An organisational model for the architecture practice', 'An initial architecture repository'],
    artifacts: ['Principles catalogue'],
    archimate: 'Principles, drivers and goals from the Motivation layer.',
  },
  {
    id: 'a', key: 'A', name: 'Architecture Vision', short: 'Vision',
    purpose: 'Agree the scope, stakeholders and high-level target for this cycle, and get approval to go ahead.',
    brief: ['Agree scope, stakeholders and the target; get approval', 'Statement of Architecture Work, Architecture Vision'],
    inputs: ['A request for architecture work', 'Business goals and drivers', 'Architecture principles'],
    outputs: ['Statement of Architecture Work', 'Architecture Vision', 'Communications plan'],
    artifacts: ['Stakeholder map', 'Value chain', 'Solution concept sketch'],
    archimate: 'Stakeholders, drivers, goals and outcomes, plus capabilities and value streams from the Strategy layer.',
  },
  {
    id: 'b', key: 'B', name: 'Business Architecture', short: 'Business',
    purpose: 'Describe the baseline and target business architecture (organisation, capabilities, processes, services) and the gaps between them.',
    brief: ['Baseline and target business architecture, and the gaps', 'Business parts of the Architecture Definition Document'],
    inputs: ['Statement of Architecture Work', 'Architecture Vision'],
    outputs: ['Business sections of the Architecture Definition Document', 'Business requirements', 'Gap analysis results'],
    artifacts: ['Organisation and actor catalogue', 'Capability map', 'Value stream map', 'Process flows'],
    archimate: 'The Business layer: actors, roles, processes, functions, services and objects, linked to Strategy elements.',
  },
  {
    id: 'c', key: 'C', name: 'Information Systems Architectures', short: 'Info systems',
    purpose: 'Do the same for data and applications: describe baseline and target data and application architectures and the gaps between them.',
    brief: ['The same for data and applications', 'Data and application architecture, gaps'],
    inputs: ['Business architecture from Phase B', 'Architecture Vision'],
    outputs: ['Data and application sections of the Architecture Definition Document', 'Data and application requirements', 'Gap analysis results'],
    artifacts: ['Data entity catalogue', 'Data lifecycle diagram', 'Application portfolio', 'Application interaction diagram'],
    archimate: 'The Application layer: components, interfaces, services, functions and data objects, serving the Business layer.',
  },
  {
    id: 'd', key: 'D', name: 'Technology Architecture', short: 'Technology',
    purpose: 'Do the same for platforms and infrastructure: describe baseline and target technology and the gaps between them.',
    brief: ['The same for platforms and infrastructure', 'Technology architecture, gaps'],
    inputs: ['Data and application architectures from Phase C'],
    outputs: ['Technology sections of the Architecture Definition Document', 'Technology requirements', 'Gap analysis results'],
    artifacts: ['Technology standards catalogue', 'Technology portfolio', 'Environments and locations diagram', 'Network diagram'],
    archimate: 'The Technology and Physical layers: nodes, devices, system software, networks and artifacts.',
  },
  {
    id: 'e', key: 'E', name: 'Opportunities and Solutions', short: 'Opportunities',
    purpose: 'Bring the gaps from B to D together, group them into work packages and decide on the transition states between baseline and target.',
    brief: ['Group gaps into work packages and transition states', 'Draft roadmap, transition architectures'],
    inputs: ['Architecture Definition Document', 'Architecture requirements', 'Gap analysis results'],
    outputs: ['Draft Architecture Roadmap', 'Transition architectures', 'Draft Implementation and Migration Plan'],
    artifacts: ['Project context diagram', 'Benefits diagram'],
    archimate: 'Implementation and Migration elements: gaps, work packages, deliverables and plateaus.',
  },
  {
    id: 'f', key: 'F', name: 'Migration Planning', short: 'Migration',
    purpose: 'Prioritise, cost and sequence the work packages into a plan the organisation can deliver, and agree it.',
    brief: ['Prioritise, cost and sequence the work', 'Architecture Roadmap, Implementation and Migration Plan'],
    inputs: ['Draft Architecture Roadmap', 'Transition architectures', 'Draft Implementation and Migration Plan'],
    outputs: ['Final Architecture Roadmap', 'Final Implementation and Migration Plan', 'Signed-off Architecture Definition Document'],
    artifacts: ['Roadmap', 'Work package and dependency views'],
    archimate: 'Plateaus and work packages over time, with deliverables realising the target.',
  },
  {
    id: 'g', key: 'G', name: 'Implementation Governance', short: 'Governance',
    purpose: 'Make sure delivery projects build what the architecture describes, and deal with deviations.',
    brief: ['Make sure delivery follows the architecture', 'Architecture contracts, compliance reviews'],
    inputs: ['Implementation and Migration Plan', 'Architecture contracts'],
    outputs: ['Signed architecture contracts', 'Compliance assessments', 'Change requests'],
    artifacts: ['Compliance checklists'],
    archimate: 'Realisation relationships show which deliverables and solutions realise the agreed architecture.',
  },
  {
    id: 'h', key: 'H', name: 'Architecture Change Management', short: 'Change',
    purpose: 'Watch for changes in the business and technology, and decide whether each one is handled in place or needs a new ADM cycle.',
    brief: ['Watch for change; decide if it needs a new cycle', 'Change requests, updated architecture'],
    inputs: ['Change requests', 'New technology or business drivers'],
    outputs: ['Architecture updates', 'A new request for architecture work, when needed'],
    artifacts: ['Change log'],
    archimate: 'Drivers and assessments that explain why the architecture has to change.',
  },
  {
    id: 'requirements', key: 'Requirements', name: 'Requirements Management', short: 'Requirements',
    purpose: 'Capture, store and manage architecture requirements throughout the cycle, feeding every phase and taking changes back from them.',
    brief: ['Manage requirements through every phase', 'Architecture Requirements Specification'],
    inputs: ['Requirements from every phase'],
    outputs: ['Architecture Requirements Specification', 'Requirements impact assessments'],
    artifacts: ['Requirements catalogue'],
    archimate: 'Requirements and constraints from the Motivation layer, realised by core elements.',
  },
]

/** `brief` is the one-line version used on the printed cheat sheet. */
export const TOGAF_CONCEPTS: { id: string; name: string; definition: string; brief?: string }[] = [
  { id: 'deliverable', name: 'Deliverable', definition: 'A work product that is formally reviewed and signed off, such as the Architecture Definition Document.', brief: 'A formally reviewed and signed-off work product' },
  { id: 'artifact', name: 'Artifact', definition: 'A catalogue, matrix or diagram that describes part of the architecture. Deliverables are made of artifacts.', brief: 'A catalogue, matrix or diagram describing part of the architecture' },
  { id: 'building-block', name: 'Building block', definition: 'A reusable package of capability. Architecture Building Blocks describe what is needed; Solution Building Blocks are the products or components that deliver it.', brief: 'Reusable capability; ABBs say what’s needed, SBBs the actual products' },
  { id: 'enterprise-continuum', name: 'Enterprise Continuum', definition: 'A way of classifying architecture and solution assets from generic (industry-wide) to specific (your organisation).', brief: 'Classifies assets from generic to organisation-specific' },
  { id: 'architecture-repository', name: 'Architecture Repository', definition: 'Where architecture outputs, standards, reference models and governance records are stored.', brief: 'Where outputs, standards and reference models are stored' },
  { id: 'gap-analysis', name: 'Gap analysis', definition: 'Comparing the baseline with the target to find what has to be added, changed or removed.', brief: 'Compare baseline and target to find what to add, change or remove' },
  { id: 'architecture-board', name: 'Architecture Board', definition: 'The group that governs architecture decisions, reviews compliance and grants dispensations.', brief: 'Governs architecture decisions and compliance' },
  { id: 'stakeholder-management', name: 'Stakeholder management', definition: 'Identifying who has an interest in the architecture, what concerns them, and which views will answer those concerns.' },
  { id: 'architecture-contract', name: 'Architecture contract', definition: 'An agreement between architecture and delivery teams on what will be built and how compliance will be checked.' },
  { id: 'tailoring', name: 'Tailoring', definition: 'Adapting the ADM to your organisation: combining phases, changing depth and iterating. TOGAF is a framework, not a checklist.' },
]

export const PRINCIPLE_STRUCTURE: { k: string; v: string }[] = [
  { k: 'Name', v: 'Short and memorable: “Buy before build”' },
  { k: 'Statement', v: 'The rule, in one sentence' },
  { k: 'Rationale', v: 'Why it matters to the organisation' },
  { k: 'Implications', v: 'What has to change or be done to follow it' },
]

export const TOGAF_MISTAKES: string[] = [
  'Running every phase in full for every change: tailor the depth to the decision.',
  'Treating the ADM as a waterfall: phases iterate and overlap.',
  'Writing principles nobody can apply: each needs real implications.',
  'Producing documents no project uses: tie outputs to decisions and governance.',
]

export const admPhase = (id: string) => ADM_PHASES.find((p) => p.id === id)
