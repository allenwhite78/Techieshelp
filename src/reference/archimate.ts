/**
 * ArchiMate 3.2 reference data: every element and relationship, with definitions written in our own words.
 * One source for the cheat sheet, the reference page (/reference/archimate) and walkthrough tooltips.
 * Symbols come from the shared notation module (src/apps/Archi.svg.ts); never redraw them elsewhere.
 * ArchiMate® is a registered trademark of The Open Group.
 */

export type ArchiLayer = 'strategy' | 'business' | 'application' | 'technology' | 'physical' | 'motivation' | 'implementation' | 'other'
export type ArchiAspect = 'active' | 'behaviour' | 'passive' | 'motivation' | 'composite'

export type ArchiElement = { id: string; name: string; layer: ArchiLayer; aspect: ArchiAspect; definition: string; example: string }

export const LAYER_INFO: Record<ArchiLayer, { name: string; colour: string; summary: string }> = {
  strategy: { name: 'Strategy', colour: '#F5DEAA', summary: 'What the organisation is able to do and how it intends to get there.' },
  business: { name: 'Business', colour: '#FFFFB5', summary: 'People, organisation, processes and the services offered to customers.' },
  application: { name: 'Application', colour: '#B5FFFF', summary: 'Software applications, their functions, services and data.' },
  technology: { name: 'Technology', colour: '#C9E7B7', summary: 'Hardware, system software, networks and the platforms applications run on.' },
  physical: { name: 'Physical', colour: '#C9E7B7', summary: 'Physical equipment, facilities and the materials and networks between them.' },
  motivation: { name: 'Motivation', colour: '#CCCCFF', summary: 'Why: stakeholders, drivers, goals, principles and requirements.' },
  implementation: { name: 'Implementation and Migration', colour: '#FFE0E0', summary: 'How change happens: work packages, deliverables, plateaus and gaps.' },
  other: { name: 'Other', colour: '#FFFFFF', summary: 'Grouping, location and junctions, which work across every layer.' },
}

export const ASPECT_INFO: Record<ArchiAspect, string> = {
  active: 'Active structure: the things that do the work (nouns that act).',
  behaviour: 'Behaviour: the work itself (verbs), drawn with rounded corners.',
  passive: 'Passive structure: the things acted on (information, objects).',
  motivation: 'Motivation: reasons and intentions, drawn with cut corners.',
  composite: 'Composite: elements that bundle others together.',
}

const E = (id: string, name: string, layer: ArchiLayer, aspect: ArchiAspect, definition: string, example: string): ArchiElement => ({ id, name, layer, aspect, definition, example })

export const ARCHI_ELEMENTS: ArchiElement[] = [
  // Strategy
  E('resource', 'Resource', 'strategy', 'passive', 'An asset the organisation owns or controls: people, money, information, equipment.', 'The service desk team'),
  E('capability', 'Capability', 'strategy', 'behaviour', 'Something the organisation is able to do, independent of who or what does it.', 'Identity management'),
  E('value-stream', 'Value Stream', 'strategy', 'behaviour', 'The sequence of value-adding stages that delivers an outcome to a customer.', 'Onboard a new employee'),
  E('course-of-action', 'Course of Action', 'strategy', 'behaviour', 'An approach or plan for using capabilities and resources to reach a goal.', 'Move to cloud-first hosting'),
  // Business
  E('business-actor', 'Business Actor', 'business', 'active', 'A person, team or organisation that can perform behaviour.', 'The IT operations team'),
  E('business-role', 'Business Role', 'business', 'active', 'A responsibility an actor can take on, separate from who fills it.', 'Change approver'),
  E('business-collaboration', 'Business Collaboration', 'business', 'active', 'Two or more roles working together on shared behaviour.', 'Change advisory board'),
  E('business-interface', 'Business Interface', 'business', 'active', 'A channel through which business services are offered.', 'The self-service portal'),
  E('business-process', 'Business Process', 'business', 'behaviour', 'A sequence of steps with a defined start and result.', 'Handle an incident'),
  E('business-function', 'Business Function', 'business', 'behaviour', 'Ongoing behaviour grouped by skills or resources, with no fixed sequence.', 'Service management'),
  E('business-interaction', 'Business Interaction', 'business', 'behaviour', 'Behaviour performed jointly by a collaboration.', 'Approve a major change'),
  E('business-event', 'Business Event', 'business', 'behaviour', 'Something that happens and triggers or interrupts behaviour.', 'New starter confirmed'),
  E('business-service', 'Business Service', 'business', 'behaviour', 'Behaviour offered to the outside world, described by what it delivers.', 'Laptop provisioning'),
  E('business-object', 'Business Object', 'business', 'passive', 'A concept or piece of information the business uses.', 'Incident record'),
  E('business-contract', 'Contract', 'business', 'passive', 'A formal agreement, such as an SLA, between parties.', 'Managed service contract'),
  E('representation', 'Representation', 'business', 'passive', 'A form a business object takes, such as a document or message.', 'Incident report PDF'),
  E('product', 'Product', 'business', 'composite', 'A bundle of services and objects offered as a whole, often with a contract.', 'Managed desktop service'),
  // Application
  E('application-component', 'Application Component', 'application', 'active', 'A modular, deployable piece of software.', 'The HR system'),
  E('application-collaboration', 'Application Collaboration', 'application', 'active', 'Application components working together.', 'Payroll and HR integration'),
  E('application-interface', 'Application Interface', 'application', 'active', 'A point of access to an application’s services: a UI or an API.', 'REST API'),
  E('application-function', 'Application Function', 'application', 'behaviour', 'Automated behaviour an application component performs.', 'Calculate tax'),
  E('application-interaction', 'Application Interaction', 'application', 'behaviour', 'Behaviour performed jointly by an application collaboration.', 'Synchronise employee data'),
  E('application-process', 'Application Process', 'application', 'behaviour', 'A sequence of automated steps.', 'Nightly batch import'),
  E('application-event', 'Application Event', 'application', 'behaviour', 'A state change in an application that triggers behaviour.', 'Record updated'),
  E('application-service', 'Application Service', 'application', 'behaviour', 'Automated behaviour exposed to users or other applications.', 'Employee lookup service'),
  E('data-object', 'Data Object', 'application', 'passive', 'Data structured for automated processing.', 'Employee record'),
  // Technology
  E('node', 'Node', 'technology', 'active', 'A computational resource that hosts software: a server, VM or cluster.', 'Production web server'),
  E('device', 'Device', 'technology', 'active', 'Physical IT hardware that runs software.', 'Laptop'),
  E('system-software', 'System Software', 'technology', 'active', 'Software that provides a platform: an operating system, database engine or runtime.', 'PostgreSQL'),
  E('technology-collaboration', 'Technology Collaboration', 'technology', 'active', 'Nodes working together, such as a cluster.', 'SQL availability group'),
  E('technology-interface', 'Technology Interface', 'technology', 'active', 'A point of access to technology services.', 'JDBC endpoint'),
  E('path', 'Path', 'technology', 'active', 'A logical link along which nodes exchange data.', 'VPN tunnel'),
  E('communication-network', 'Communication Network', 'technology', 'active', 'The network infrastructure that carries data between nodes.', 'Corporate WAN'),
  E('technology-function', 'Technology Function', 'technology', 'behaviour', 'Behaviour performed by a node.', 'Data replication'),
  E('technology-process', 'Technology Process', 'technology', 'behaviour', 'A sequence of steps performed by technology.', 'Backup job'),
  E('technology-interaction', 'Technology Interaction', 'technology', 'behaviour', 'Behaviour performed jointly by a technology collaboration.', 'Cluster failover'),
  E('technology-event', 'Technology Event', 'technology', 'behaviour', 'A technology state change that triggers behaviour.', 'Disk threshold reached'),
  E('technology-service', 'Technology Service', 'technology', 'behaviour', 'Technology behaviour offered to applications or other nodes.', 'Database hosting'),
  E('artifact', 'Artifact', 'technology', 'passive', 'A physical piece of data: a file, package or script.', 'app.war deployment package'),
  // Physical
  E('equipment', 'Equipment', 'physical', 'active', 'Physical machinery or tools.', 'Badge reader'),
  E('facility', 'Facility', 'physical', 'active', 'A physical place that houses equipment, such as a data centre.', 'London data centre'),
  E('distribution-network', 'Distribution Network', 'physical', 'active', 'A physical network that moves materials or energy.', 'Power grid feed'),
  E('material', 'Material', 'physical', 'passive', 'Tangible physical matter or energy.', 'Spare hard drives'),
  // Motivation
  E('stakeholder', 'Stakeholder', 'motivation', 'motivation', 'Someone with an interest in the outcome of the architecture.', 'Chief information security officer'),
  E('driver', 'Driver', 'motivation', 'motivation', 'Something inside or outside the organisation that prompts change.', 'New regulation'),
  E('assessment', 'Assessment', 'motivation', 'motivation', 'The result of analysing a driver: a strength, weakness or risk.', 'Too many legacy systems'),
  E('goal', 'Goal', 'motivation', 'motivation', 'A high-level end state someone wants to reach.', 'Reduce security risk'),
  E('outcome', 'Outcome', 'motivation', 'motivation', 'A specific, measurable result: a goal that has been made concrete.', 'MFA on 100% of accounts'),
  E('principle', 'Principle', 'motivation', 'motivation', 'A general rule that guides design decisions.', 'Buy before build'),
  E('requirement', 'Requirement', 'motivation', 'motivation', 'Something the architecture must do or have.', 'Support single sign-on'),
  E('constraint', 'Constraint', 'motivation', 'motivation', 'A limit on how the architecture may be realised.', 'Data stays in the UK'),
  E('meaning', 'Meaning', 'motivation', 'motivation', 'What an element means or is understood to mean in context.', 'A “closed” ticket means resolved'),
  E('value', 'Value', 'motivation', 'motivation', 'The worth or importance something has for a stakeholder.', 'Faster onboarding'),
  // Implementation and migration
  E('work-package', 'Work Package', 'implementation', 'behaviour', 'A piece of work with a clear goal, start and end: a project or epic.', 'MFA rollout project'),
  E('deliverable', 'Deliverable', 'implementation', 'passive', 'A precisely defined result of a work package.', 'Conditional Access design'),
  E('implementation-event', 'Implementation Event', 'implementation', 'behaviour', 'A milestone or state change during implementation.', 'Go-live'),
  E('plateau', 'Plateau', 'implementation', 'composite', 'A stable state of the architecture over a period of time.', 'Target state 2027'),
  E('gap', 'Gap', 'implementation', 'passive', 'The difference between two plateaus.', 'Legacy VPN still in use'),
  // Other
  E('grouping', 'Grouping', 'other', 'composite', 'Collects elements that belong together for any reason.', 'Shared services'),
  E('location', 'Location', 'other', 'composite', 'A place where elements are or behaviour happens.', 'Manchester office'),
  E('junction', 'Junction', 'other', 'composite', 'Joins or splits relationships of the same type (and/or).', 'Two triggers both needed'),
]

export type ArchiRelationship = { id: string; name: string; group: 'structural' | 'dependency' | 'dynamic' | 'other'; meaning: string; notation: string }

export const ARCHI_RELATIONSHIPS: ArchiRelationship[] = [
  { id: 'composition', name: 'Composition', group: 'structural', meaning: 'Is made of: the part can’t exist without the whole.', notation: 'Solid line, filled diamond at the whole' },
  { id: 'aggregation', name: 'Aggregation', group: 'structural', meaning: 'Groups: the part can exist on its own.', notation: 'Solid line, hollow diamond at the whole' },
  { id: 'assignment', name: 'Assignment', group: 'structural', meaning: 'Who or what performs the behaviour, or where it’s deployed.', notation: 'Solid line, dot at the source, arrowhead at the target' },
  { id: 'realization', name: 'Realization', group: 'structural', meaning: 'Makes something real or concrete.', notation: 'Dashed line, hollow triangle' },
  { id: 'serving', name: 'Serving', group: 'dependency', meaning: 'Provides its functionality to.', notation: 'Solid line, open arrowhead' },
  { id: 'access', name: 'Access', group: 'dependency', meaning: 'Reads or writes a passive element.', notation: 'Dotted line, small open arrowhead (direction shows read or write)' },
  { id: 'influence', name: 'Influence', group: 'dependency', meaning: 'Affects a motivation element, optionally with + or −.', notation: 'Dashed line, open arrowhead' },
  { id: 'association', name: 'Association', group: 'dependency', meaning: 'Related in some unspecified way.', notation: 'Solid line, no arrowhead (optional half-arrow for direction)' },
  { id: 'triggering', name: 'Triggering', group: 'dynamic', meaning: 'Causes the next behaviour to start.', notation: 'Solid line, filled arrowhead' },
  { id: 'flow', name: 'Flow', group: 'dynamic', meaning: 'Passes something (data, goods, money) to.', notation: 'Dashed line, filled arrowhead' },
  { id: 'specialization', name: 'Specialization', group: 'other', meaning: 'Is a kind of.', notation: 'Solid line, hollow triangle' },
]

export const archiElement = (id: string) => ARCHI_ELEMENTS.find((e) => e.id === id)
