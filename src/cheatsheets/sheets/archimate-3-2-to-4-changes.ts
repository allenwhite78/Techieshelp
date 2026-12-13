import type { Sheet } from '../types'
import { ELEMENT, ELEMENTS } from '../../notation/archimate'

/**
 * What changed from ArchiMate 3.2 to 4, checked 11 Dec 2026 against public sources (the specification is licensed).
 * The merge table comes from the shared notation catalogue, so it matches the converter. The removals table is
 * written from the sources directly. Since 12 Dec 2026 (C.5) the converter follows the same guidance for
 * Representation (Material, Data Object or Artifact) and Gap (Assessment).
 */
const GENERIC = ['process', 'function', 'event', 'service', 'role', 'collaboration'] as const

const mergedRows: string[][] = GENERIC.map((g) => {
  const from = ELEMENTS.filter((e) => e.domain['3.2'] && e.replacedBy?.to[0] === g && !e.key.endsWith('-interaction')).map((e) => e.label)
  return [from.join(', '), ELEMENT[g]!.label]
})

export const sheet: Sheet = {
  slug: 'archimate-3-2-to-4-changes',
  title: 'ArchiMate 3.2 to 4 changes cheat sheet',
  area: 'architecture',
  summary: 'Every change from ArchiMate 3.2 to 4 on one sheet: removed elements and what to use instead, merged elements, domains, multiplicity and a migration checklist.',
  description: 'ArchiMate 3.2 to 4 changes on one sheet: the seven removed elements and their replacements, the merged generic elements, domains and a migration checklist.',
  inShort:
    'ArchiMate 4 drops from 60 concepts to 42. The business, application and technology versions of process, function, event, service, role and collaboration merge into generic elements in a new Common domain. Seven concepts go: the three interactions, Contract, Representation, Constraint and Gap, each with a documented alternative. Layers are renamed domains, and relationships gain multiplicity.',
  version: '1.1',
  checked: '2026-12-12',
  pages: 2,
  tools: ['archimate-4-converter', 'architecture-diagram-generator', 'adr-generator'],
  walkthroughs: ['archimate-in-5-minutes', 'baseline-to-target-architecture'],
  sheets: ['archimate-4-notation', 'archimate-notation', 'togaf-adm'],
  articles: ['architecture-governance-framework', 'c4-vs-archimate-architecture-diagrams'],
  attribution: 'ArchiMate® is a registered trademark of The Open Group. This sheet is an independent summary in our own words, based on public sources; it is not endorsed by The Open Group.',
  sources: [
    { title: 'The Open Group: ArchiMate 4 Specification (C260)', url: 'https://publications.opengroup.org/c260' },
    { title: 'The Open Group: ArchiMate 3.2 Specification', url: 'https://pubs.opengroup.org/architecture/archimate32-doc/' },
    { title: 'Bizzdesign (Marc Lankhorst): What really changes in the ArchiMate 4 Specification', url: 'https://bizzdesign.com/blog/archimate-4-changes' },
    { title: 'Visual Paradigm: What’s new in ArchiMate 4', url: 'https://guides.visual-paradigm.com/whats-new-in-archimate-4-evolution-of-enterprise-architecture/' },
  ],
  faqs: [
    { question: 'What was removed in ArchiMate 4?', answer: 'Seven concepts: Business, Application and Technology Interaction, Contract, Representation, Constraint and Gap. Each has an alternative, listed on this sheet.' },
    { question: 'What replaces Business Process in ArchiMate 4?', answer: 'The generic Process in the Common domain. A business actor or role assigned to it shows that it is business behaviour.' },
    { question: 'What replaces Gap in ArchiMate 4?', answer: 'Bizzdesign’s summary suggests an Assessment that describes the difference between two Plateaus.' },
    { question: 'Do I have to convert my ArchiMate 3.2 models?', answer: 'No. Convert when your tool and the people you share with support 4.0. Every removed concept has at least one conversion option.' },
    { question: 'How many concepts does ArchiMate 4 have compared with 3.2?', answer: '42, compared with 60 in 3.2, about 30% fewer.' },
  ],
  blocks: [
    {
      kind: 'kv',
      title: 'The changes in brief',
      items: [
        { k: 'Size', v: '60 concepts in 3.2, 42 in 4' },
        { k: 'Layers → domains', v: 'Business, Application and Technology become domains, alongside a new Common domain' },
        { k: 'Generic behaviour', v: 'One Process, Function, Event and Service instead of one per layer' },
        { k: 'One Role, one Collaboration', v: 'Any internal active structure element can fill a Role or join a Collaboration' },
        { k: 'Seven removed', v: 'The three interactions, Contract, Representation, Constraint and Gap' },
        { k: 'Path', v: 'Moves to the Common domain' },
        { k: 'Multiplicity', v: 'Relationships can state lower and upper bounds at each end' },
        { k: 'Framework picture', v: 'The layer cake becomes a hexagon; aspects remain in the language' },
      ],
    },
    {
      kind: 'table',
      title: 'Removed concepts and what to use instead',
      columns: ['ArchiMate 3.2', 'Use in ArchiMate 4', 'Notes'],
      rows: [
        ['Business, Application or Technology Interaction', 'Process (or Function)', 'Assign it to a Collaboration of the participants'],
        ['Contract', 'Business Object', 'A contract is a kind of business object; a specialization named Contract keeps the meaning'],
        ['Constraint', 'Requirement', 'A constraint is a special case of a requirement'],
        ['Representation', 'Material, Data Object or Artifact', 'Material for paper or physical forms; Data Object or Artifact for digital ones'],
        ['Gap', 'Assessment', 'An assessment describing the difference between two Plateaus'],
      ],
      wide: true,
      note: 'Our diagram generator’s “View in ArchiMate 4” follows this table: a Representation becomes Material (change it to a Data Object or Artifact for a digital form), and a Gap becomes an Assessment linked to its Plateaus.',
    },
    {
      kind: 'table',
      title: 'Merged into generic elements',
      columns: ['ArchiMate 3.2 elements', 'ArchiMate 4 element'],
      rows: mergedRows,
      wide: true,
      note: 'The generic elements live in the Common domain. What’s assigned to them (an actor, a component, a node) shows which domain the behaviour belongs to.',
    },
    {
      kind: 'list',
      title: 'Migrating a 3.2 model',
      ordered: true,
      items: [
        'Keep a copy of the 3.2 model; don’t convert your only version.',
        'List every element of a removed type (interactions, Contract, Representation, Constraint, Gap).',
        'Preview the change: open the diagram in our generator and switch on “View in ArchiMate 4” to see what moves and what’s reported.',
        'Replace per-layer behaviour with the generic element, and make sure each one has the actor, component or node that performs it assigned.',
        'Replace each removed element using the table above, choosing case by case where there’s more than one option.',
        'Add multiplicity only where the numbers matter to the reader.',
        'Check the result in the tool your team uses, and agree which version you model in from now on.',
      ],
    },
    {
      kind: 'gotchas',
      title: 'Traps',
      items: [
        'Losing the domain: a generic Process with nothing assigned no longer says whether it’s business or IT behaviour.',
        'Mapping every Representation to one element: paper and digital forms go to different elements.',
        'Deleting Gaps: record the difference as an Assessment between the plateaus, or the reasoning is lost.',
        'Reading old 3.2 diagrams against 4.0 rules: label each view with the version it was drawn in.',
        'Relying on Composition: summaries disagree on whether it stays in the core set, so check your tool.',
      ],
    },
  ],
}
