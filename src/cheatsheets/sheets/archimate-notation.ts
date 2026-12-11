import type { Sheet } from '../types'
import { archiLayerItems, archiRelItems } from '../notation'

export const sheet: Sheet = {
  slug: 'archimate-notation',
  title: 'ArchiMate 3.2 notation cheat sheet',
  area: 'architecture',
  summary: 'Every ArchiMate 3.2 element by layer with its symbol, all eleven relationships with their line styles, and the mistakes people make most.',
  description: 'ArchiMate 3.2 notation on one sheet: every element by layer with its symbol, the eleven relationships and their line styles, common patterns and mistakes.',
  inShort:
    'ArchiMate describes an enterprise in layers (strategy, business, application, technology, physical) plus motivation and implementation, and each layer has active structure (who does it), behaviour (what is done) and passive structure (what it’s done to). Eleven relationships connect elements, told apart by line style and arrowhead. Read bottom-up: technology serves applications, which serve business processes.',
  version: '1.0',
  checked: '2026-12-11',
  pages: 2,
  tools: ['architecture-diagram-generator', 'adr-generator', 'architecture-principles'],
  walkthroughs: ['kerberos-authentication', 'request-through-all-layers', 'capability-to-application-map', 'motivation-chain', 'baseline-to-target-architecture'],
  sheets: ['archimate-4-notation', 'archimate-3-2-to-4-changes', 'c4-model', 'togaf-adm'],
  articles: ['c4-vs-archimate-architecture-diagrams', 'writing-architecture-principles'],
  attribution: 'ArchiMate® is a registered trademark of The Open Group. This sheet is an independent summary in our own words; it is not endorsed by The Open Group.',
  sources: [
    { title: 'The Open Group: ArchiMate 3.2 Specification', url: 'https://pubs.opengroup.org/architecture/archimate32-doc/' },
    { title: 'The Open Group: ArchiMate overview', url: 'https://www.opengroup.org/archimate-forum/archimate-overview' },
  ],
  faqs: [
    { question: 'What is the difference between a Node, a Device and System Software in ArchiMate?', answer: 'A Device is physical hardware, System Software is a platform such as an operating system or database engine, and a Node is a computational resource that combines them, often used for a server or VM when you don’t need the detail.' },
    { question: 'What is the difference between an ArchiMate process and a function?', answer: 'A process is a sequence with a start and a result (handle an incident). A function is ongoing behaviour grouped by skill or resource, with no set order (service management).' },
    { question: 'How do I tell ArchiMate relationships apart?', answer: 'By the line and its end: serving is a solid line with an open arrowhead, realization is dashed with a hollow triangle, assignment has a dot at the start, composition and aggregation have a diamond, flow is dashed with a filled arrowhead and triggering is solid with a filled arrowhead.' },
    { question: 'Which version of ArchiMate is this?', answer: 'ArchiMate 3.2. The Open Group published ArchiMate 4 in 2026; see our ArchiMate 4 notation and 3.2 to 4 changes sheets for the new version.' },
  ],
  blocks: [
    {
      kind: 'kv',
      title: 'Layers and colours',
      items: [
        { k: 'Strategy', v: 'Capabilities, value streams, resources, courses of action (tan)' },
        { k: 'Business', v: 'Actors, roles, processes, services, objects (yellow)' },
        { k: 'Application', v: 'Components, interfaces, services, data (light blue)' },
        { k: 'Technology', v: 'Nodes, devices, system software, networks (green)' },
        { k: 'Physical', v: 'Equipment, facilities, distribution networks (green)' },
        { k: 'Motivation', v: 'Stakeholders, drivers, goals, requirements (lilac)' },
        { k: 'Implementation', v: 'Work packages, deliverables, plateaus, gaps (pink)' },
        { k: 'Note', v: 'Colours are a convention, not part of the standard: the shape and icon define the element.' },
      ],
    },
    {
      kind: 'kv',
      title: 'Shape tells you the aspect',
      items: [
        { k: 'Square corners', v: 'Active or passive structure: who acts, or what is acted on' },
        { k: 'Rounded corners', v: 'Behaviour: processes, functions, services, events' },
        { k: 'Cut corners', v: 'Motivation elements' },
        { k: 'Corner icon', v: 'The element type. A shape may be drawn as the icon alone (icon form).' },
      ],
    },
    { kind: 'symbols', title: 'Business layer', items: archiLayerItems('business'), wide: true },
    { kind: 'symbols', title: 'Application layer', items: archiLayerItems('application'), wide: true },
    { kind: 'symbols', title: 'Technology layer', items: archiLayerItems('technology'), wide: true },
    { kind: 'symbols', title: 'Physical layer', items: archiLayerItems('physical') },
    { kind: 'symbols', title: 'Strategy layer', items: archiLayerItems('strategy') },
    { kind: 'symbols', title: 'Motivation', items: archiLayerItems('motivation'), wide: true },
    { kind: 'symbols', title: 'Implementation and migration', items: archiLayerItems('implementation') },
    { kind: 'symbols', title: 'Other', items: archiLayerItems('other') },
    { kind: 'symbols', title: 'Relationships', items: archiRelItems(), wide: true, note: 'Structural: composition, aggregation, assignment, realization. Dependency: serving, access, influence, association. Dynamic: triggering, flow. Other: specialization.' },
    {
      kind: 'list',
      title: 'Patterns you’ll draw every day',
      items: [
        'Business Actor —assignment→ Business Role —assignment→ Business Process',
        'Business Process —realization→ Business Service —serving→ customer’s process',
        'Application Component —assignment→ Application Function —realization→ Application Service —serving→ Business Process',
        'Node —assignment→ System Software; Artifact —realization→ Application Component',
        'Technology Service —serving→ Application Component',
        'Driver → Assessment → Goal → Outcome → Requirement (influence and realization)',
      ],
    },
    {
      kind: 'gotchas',
      title: 'Common mistakes',
      items: [
        'Using serving where you mean flow: serving says “provides functionality to”, flow says “passes something to”.',
        'Drawing a server as a Device: use Node (or Node + System Software); Device is physical kit.',
        'Confusing Data Object (application) with Artifact (technology): an artifact is the file that holds or deploys it.',
        'Treating Goal, Outcome and Requirement as the same: goal is the aim, outcome the measurable result, requirement what the design must do.',
        'Mixing levels of detail on one view: pick a viewpoint and a question first.',
        'Nesting without saying which relationship it means (usually composition, aggregation or assignment).',
      ],
    },
  ],
}
