import type { Sheet } from '../types'
import { archi4Items, archiRelItems } from '../notation'

/**
 * ArchiMate 4 notation, built from the shared notation catalogue (src/notation/archimate/catalogue.ts) so this
 * sheet, the converter and Studio list the same 42 elements. The specification itself is licensed, so every line
 * here comes from public summaries, in our own words; checked 11 Dec 2026.
 */
export const sheet: Sheet = {
  slug: 'archimate-4-notation',
  title: 'ArchiMate 4 notation cheat sheet',
  area: 'architecture',
  summary: 'All 42 ArchiMate 4 elements by domain with their symbols, the new Common domain, the relationships, and the traps when you move from 3.2.',
  description: 'ArchiMate 4 notation on one sheet: the 42 elements by domain with symbols, the Common domain’s generic Process, Service and Role, and the relationships.',
  inShort:
    'ArchiMate 4 cuts the language from 60 concepts to 42. Layers become domains, and the per-layer behaviour elements merge into generic Process, Function, Event and Service in a new Common domain, with one Role and one Collaboration. You show which domain behaviour belongs to by what is assigned to it, and relationships can now carry multiplicity.',
  version: '1.0',
  checked: '2026-12-11',
  pages: 2,
  tools: ['archimate-4-converter', 'architecture-diagram-generator', 'adr-generator', 'architecture-principles'],
  walkthroughs: ['archimate-in-5-minutes', 'request-through-all-layers', 'business-process-in-archimate'],
  sheets: ['archimate-3-2-to-4-changes', 'archimate-notation', 'togaf-adm'],
  articles: ['architecture-governance-framework', 'c4-vs-archimate-architecture-diagrams'],
  otherVersion: { slug: 'archimate-notation', label: 'ArchiMate 3.2 notation cheat sheet' },
  attribution: 'ArchiMate® is a registered trademark of The Open Group. This sheet is an independent summary in our own words, based on public sources; it is not endorsed by The Open Group.',
  sources: [
    { title: 'The Open Group: ArchiMate 4 Specification (C260)', url: 'https://publications.opengroup.org/c260' },
    { title: 'Bizzdesign (Marc Lankhorst): What really changes in the ArchiMate 4 Specification', url: 'https://bizzdesign.com/blog/archimate-4-changes' },
    { title: 'Visual Paradigm: What’s new in ArchiMate 4', url: 'https://guides.visual-paradigm.com/whats-new-in-archimate-4-evolution-of-enterprise-architecture/' },
  ],
  faqs: [
    { question: 'How many elements does ArchiMate 4 have?', answer: '42, down from 60 in ArchiMate 3.2. The per-layer behaviour, role and collaboration elements are merged into generic ones, and seven concepts are removed.' },
    { question: 'What is the Common domain in ArchiMate 4?', answer: 'The home of the generic elements that work in every domain: Process, Function, Event, Service, Role and Collaboration. Path also moves there from the technology layer.' },
    { question: 'How do I show a business process in ArchiMate 4?', answer: 'Draw a Process and assign a business actor or role to it. The domain comes from what performs the behaviour, not from a separate business process element.' },
    { question: 'Are ArchiMate 4 layers still called layers?', answer: 'No. ArchiMate 4 calls them domains: Business, Application and Technology, plus the Common domain, with Strategy, Motivation and Implementation and Migration alongside.' },
    { question: 'Can I still use ArchiMate 3.2?', answer: 'Yes, nothing forces you to switch, and every removed concept has one or more conversion options into 4.0. Our 3.2 to 4 changes sheet lists them.' },
  ],
  blocks: [
    {
      kind: 'kv',
      title: 'ArchiMate 4 in one look',
      items: [
        { k: '60 → 42', v: 'Concepts in the language, by generalizing some and removing seven' },
        { k: 'Domains', v: 'Layers are now called domains' },
        { k: 'Common domain', v: 'Generic Process, Function, Event, Service, Role and Collaboration used in every domain' },
        { k: 'Removed', v: 'The three interactions, Contract, Representation, Constraint and Gap' },
        { k: 'Multiplicity', v: 'Relationships can state how many instances sit at each end (1..1, 0..*)' },
        { k: 'Framework', v: 'Drawn as a hexagon (the “hexagonion”) instead of the layer cake; aspects still exist in the language' },
      ],
    },
    {
      kind: 'kv',
      title: 'Domains',
      items: [
        { k: 'Common', v: 'Generic behaviour, roles and collaborations, and Path' },
        { k: 'Business', v: 'Actors, interfaces, business objects and products' },
        { k: 'Application', v: 'Components, interfaces and data objects' },
        { k: 'Technology', v: 'Nodes, devices, system software, networks and artifacts, and the physical equipment, facilities and materials' },
        { k: 'Strategy', v: 'Resources, capabilities, value streams and courses of action' },
        { k: 'Motivation', v: 'Stakeholders, drivers, goals, outcomes, principles and requirements' },
        { k: 'Implementation and Migration', v: 'Work packages, deliverables and plateaus' },
      ],
    },
    { kind: 'symbols', title: 'Common domain', items: archi4Items('common'), wide: true, note: 'Generic elements are drawn in white here; colour is a convention, not part of the standard.' },
    { kind: 'symbols', title: 'Business domain', items: archi4Items('business') },
    { kind: 'symbols', title: 'Application domain', items: archi4Items('application') },
    { kind: 'symbols', title: 'Technology domain', items: archi4Items('technology', 'physical'), wide: true, note: 'Public summaries describe the Technology domain as covering physical operational technology as well as IT.' },
    { kind: 'symbols', title: 'Strategy', items: archi4Items('strategy') },
    { kind: 'symbols', title: 'Motivation', items: archi4Items('motivation'), wide: true },
    { kind: 'symbols', title: 'Implementation and Migration', items: archi4Items('implementation') },
    {
      kind: 'symbols',
      title: 'Relationships',
      items: archiRelItems(),
      wide: true,
      note: 'Public summaries disagree on Composition: one says it leaves the core set in favour of Aggregation or Grouping. Check what your modelling tool supports before relying on it.',
    },
    {
      kind: 'kv',
      title: 'Showing which domain behaviour belongs to',
      items: [
        { k: 'Business process', v: 'A Process with a Business Actor (or a Role it fills) assigned to it' },
        { k: 'Application function', v: 'A Function with an Application Component assigned to it' },
        { k: 'Technology service', v: 'A Service realized by behaviour that a Node or System Software performs' },
        { k: 'Joint work', v: 'A Process assigned to a Collaboration of the people and systems involved' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Common mistakes',
      items: [
        'Looking for Business Process or Application Service in the palette: use the generic element and let the assignment show the domain.',
        'Modelling an interaction: it’s gone. Use a Process (or Function) assigned to a Collaboration.',
        'Forgetting multiplicity is optional: add it where the numbers matter, not everywhere.',
        'Mixing versions in one model: convert the whole model, then check it, rather than drawing 4.0 elements into a 3.2 view.',
        'Assuming everyone’s tool reads 4.0: check what the people you share with use before sending a 4.0 model.',
      ],
    },
  ],
}
