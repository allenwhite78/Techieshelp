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

/** The ArchiMate version everything on the site targets. Change it here, with the data, for a future upgrade. */
export const ARCHIMATE_VERSION = '3.2'

/** Pairs people mix up, with the difference in one line. Each pair shows on both elements' cards. */
const CONFUSED: [string, string, string][] = [
  ['node', 'device', 'A Device is physical hardware; a Node is any computational resource, often a server or VM that combines hardware and system software.'],
  ['node', 'system-software', 'System Software is a software platform (an OS, a database engine); a Node is the resource it runs on, or both together.'],
  ['device', 'system-software', 'A Device is the hardware; System Software is the platform software that runs on it.'],
  ['business-process', 'business-function', 'A process has a sequence, a start and a result; a function is ongoing behaviour grouped by skill or resource, with no set order.'],
  ['business-process', 'business-interaction', 'An interaction is behaviour performed jointly by several roles (a collaboration); a process is assigned to one actor or role.'],
  ['business-function', 'capability', 'A capability is what the organisation can do, independent of how; a function is the behaviour that delivers it inside the business.'],
  ['application-function', 'application-process', 'An application process is a sequence of automated steps; a function is automated behaviour grouped by what it does.'],
  ['business-service', 'business-interface', 'A service is the behaviour offered (what you get); an interface is the channel you get it through (where and how).'],
  ['application-service', 'application-interface', 'A service is the functionality offered; an interface is the access point, such as a UI or an API, that offers it.'],
  ['application-service', 'application-component', 'A component is the software; a service is the behaviour it exposes to others.'],
  ['data-object', 'artifact', 'A Data Object is data as the application sees it; an Artifact is the physical file, table or package that stores or deploys it.'],
  ['data-object', 'business-object', 'A Business Object is a business concept (an invoice); a Data Object is its structured, machine-processed form.'],
  ['business-object', 'representation', 'A Business Object is the information itself; a Representation is a form it takes, such as a PDF or a printed form.'],
  ['goal', 'outcome', 'A Goal is a high-level intention; an Outcome is a specific, measurable result that shows progress towards it.'],
  ['goal', 'requirement', 'A Goal is what stakeholders want to achieve; a Requirement is something the architecture must do or have to get there.'],
  ['outcome', 'requirement', 'An Outcome is a result to achieve; a Requirement states what the system must provide to achieve it.'],
  ['requirement', 'constraint', 'A Requirement says what must be provided; a Constraint limits how it may be done.'],
  ['principle', 'requirement', 'A Principle is a general rule for many decisions; a Requirement applies to one specific architecture.'],
  ['driver', 'assessment', 'A Driver is the thing that prompts change; an Assessment is your analysis of it (a strength, weakness or risk).'],
  ['business-actor', 'business-role', 'An Actor is who (a person or team); a Role is the responsibility they take on, which others could fill.'],
  ['work-package', 'business-process', 'A Work Package is a one-off piece of change with a start and end (a project); a process is repeated business behaviour.'],
  ['value-stream', 'business-process', 'A Value Stream shows the stages that create value for a customer at strategy level; a process shows how the work is actually done.'],
  ['grouping', 'location', 'A Grouping collects elements for any reason; a Location says where elements are or behaviour happens.'],
  ['product', 'business-service', 'A Product bundles services, objects and a contract and is offered as a whole; a service is one piece of behaviour.'],
  ['plateau', 'gap', 'A Plateau is a stable state of the architecture; a Gap is the difference between two plateaus.'],
]

export function confusedWith(id: string): { id: string; name: string; difference: string }[] {
  return CONFUSED.filter(([a, b]) => a === id || b === id).map(([a, b, difference]) => {
    const other = a === id ? b : a
    return { id: other, name: archiElement(other)?.name ?? other, difference }
  })
}

/** The relationships each kind of element typically takes part in, in plain English. */
export function typicalRelationships(el: ArchiElement): string[] {
  const id = el.id
  if (id === 'junction') return ['Joins or splits relationships of the same type: a filled junction means “and”, a hollow one means “or”.']
  if (id === 'grouping') return ['Aggregation or composition of any elements that belong together.']
  if (id === 'location') return ['Aggregation of the elements found at that place.']
  if (el.layer === 'motivation') {
    if (id === 'stakeholder') return ['Association with the drivers and goals they care about.']
    if (id === 'driver' || id === 'assessment') return ['Association between stakeholders, drivers and assessments.', 'Influence on goals and other motivation elements.']
    if (id === 'meaning' || id === 'value') return ['Association with the core element it describes.']
    return ['Realization by core elements (and by outcomes, principles or requirements for higher-level goals).', 'Influence between motivation elements, optionally marked + or −.']
  }
  if (el.layer === 'implementation') {
    if (id === 'work-package') return ['Realization of deliverables.', 'Assignment from the actor or role that does the work.', 'Triggering between work packages and implementation events.']
    if (id === 'deliverable') return ['Realization by a work package.', 'Realization of the core elements or plateau it delivers.']
    if (id === 'plateau') return ['Composition or aggregation of the core elements in that state.', 'Triggering to the next plateau.']
    if (id === 'gap') return ['Association with the two plateaus it compares.']
    return ['Triggering of work packages, or being triggered by them.']
  }
  if (el.layer === 'strategy') {
    if (id === 'resource') return ['Assignment to the capabilities that use it.', 'Realization by core structure elements, such as an actor or a node.']
    if (id === 'capability') return ['Realization by core behaviour and structure elements.', 'Serving of value streams.', 'Aggregation into a capability map.']
    if (id === 'value-stream') return ['Serving by capabilities.', 'Flow or triggering between value stream stages.', 'Realization of an outcome or value.']
    return ['Realization of goals or outcomes.', 'Association with the capabilities and resources it uses.']
  }
  if (el.aspect === 'active') {
    if (id.endsWith('interface')) return ['Assignment to the services it offers.', 'Composition: part of the component, actor or node that provides it.']
    if (id === 'path' || id === 'communication-network' || id === 'distribution-network') return ['Association with the nodes, devices or facilities it connects.', 'Realization of a path by a network.']
    if (id === 'node' || id === 'device' || id === 'system-software') return ['Assignment to the technology behaviour it performs and to artifacts deployed on it.', 'Composition or aggregation of devices and system software (for a node).', 'Serving of application components through technology services.']
    return ['Assignment to the behaviour it performs.', 'Composition of interfaces.', 'Serving through the services its behaviour realizes.']
  }
  if (el.aspect === 'behaviour') {
    if (id.endsWith('service')) return ['Realization by the internal behaviour behind it.', 'Serving of behaviour or structure that uses it, often in the layer above.', 'Assignment from the interface that offers it.']
    if (id.endsWith('event')) return ['Triggering of the behaviour that responds to it.', 'Access to the passive elements it carries.']
    return ['Realization of a service.', 'Access to passive elements (read or write).', 'Triggering and flow between behaviour elements.', 'Assignment from the active structure that performs it.']
  }
  if (el.aspect === 'passive') {
    if (id === 'artifact') return ['Realization of data objects and application components.', 'Assignment from the node it is deployed on.']
    if (id === 'data-object') return ['Access by application behaviour.', 'Realization of business objects.', 'Realization by artifacts.']
    if (id === 'representation') return ['Realization of a business object.']
    return ['Access by behaviour (read, write or both).', 'Realization by passive elements in the layer below.']
  }
  return ['Aggregation of the services and objects offered together.']
}

/** Mistakes people make when reading or drawing ArchiMate. */
export const ARCHI_MISTAKES: { title: string; text: string }[] = [
  { title: 'Node, Device or System Software?', text: 'Use Device for hardware, System Software for platforms such as an OS or database engine, and Node when you mean “a server” and don’t need the split.' },
  { title: 'Process, Function or Interaction?', text: 'Process has a sequence and a result; Function is ongoing and grouped by skill; Interaction is behaviour shared by several roles.' },
  { title: 'Service or Interface?', text: 'The service is what you get; the interface is where you get it. Draw both when the channel matters.' },
  { title: 'Data Object or Artifact?', text: 'Data Object is the logical data an application uses; Artifact is the physical file, table or package.' },
  { title: 'Goal, Outcome or Requirement?', text: 'Goals are intentions, outcomes are measurable results, requirements are what the architecture must provide.' },
  { title: 'Arrows the wrong way round', text: 'Serving points from the provider to the user; realization points from the concrete thing to the abstract one.' },
]

/** How to read a diagram: short points for the reference page. */
export const ARCHI_READING: { title: string; text: string }[] = [
  { title: 'Colour tells you the layer', text: 'Yellow is business, light blue is application, green is technology and physical, lilac is motivation, tan is strategy and pink is implementation. Colours are a convention, not part of the standard.' },
  { title: 'Shape tells you the aspect', text: 'Square corners are structure (who or what), rounded corners are behaviour (the work), and cut corners are motivation.' },
  { title: 'Box or icon form', text: 'Every element can be drawn as a box with a small icon in the corner, or as the icon on its own. Both mean the same thing.' },
  { title: 'Nesting is a shorthand', text: 'Drawing one element inside another usually means composition, aggregation or assignment. Hover the walkthrough shapes to check.' },
  { title: 'Read bottom-up', text: 'Technology serves applications, applications serve business processes, and processes realize the services customers use.' },
  { title: 'Junctions join or split', text: 'A filled dot means “and”, a hollow dot means “or”, for relationships of the same type.' },
  { title: 'Viewpoints pick a slice', text: 'One model has many views. A viewpoint chooses the elements and relationships that answer one stakeholder’s concern.' },
]

/** One everyday example per relationship, for the reference page. */
export const REL_EXAMPLES: Record<string, string> = {
  composition: 'The HR system is composed of a payroll module and a leave module.',
  aggregation: 'The shared services collaboration aggregates the HR system, which can exist on its own.',
  assignment: 'The service desk team is assigned to the incident handling process.',
  realization: 'The book leave process realizes the request leave business service.',
  serving: 'The employee lookup service serves the onboarding process.',
  access: 'The onboarding process writes the employee record.',
  influence: 'A new regulation influences the goal “reduce data risk” (+).',
  association: 'The CISO is associated with the driver “new regulation”.',
  triggering: 'The new starter confirmed event triggers the onboarding process.',
  flow: 'The HR system passes employee data to the payroll system.',
  specialization: 'A laptop is a specialization of an end-user device.',
}
