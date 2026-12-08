import type { Sheet } from '../types'
import { c4Box, c4ContextExample, c4Database } from '../notation'
import { C4_ARCHIMATE_MAP, C4_DIAGRAMS, C4_MISTAKES, C4_NOTATION_RULES, c4Abstraction } from '../../reference/c4'

const def = (id: string) => c4Abstraction(id)!.definition

export const sheet: Sheet = {
  slug: 'c4-model',
  title: 'C4 model notation cheat sheet',
  area: 'architecture',
  summary: 'The C4 model’s four abstractions and diagram levels, the supplementary diagrams, notation rules and the mistakes that make diagrams hard to read.',
  description: 'The C4 model on one sheet: person, software system, container and component, the four diagram levels, supplementary diagrams, notation rules and mistakes.',
  inShort:
    'The C4 model describes software at four zoom levels: System Context (the system and who uses it), Container (the apps and data stores inside it), Component (the parts of one container) and Code. A container is anything separately deployable or runnable, such as a web app, API or database, not a Docker container. Every diagram needs a title, a key and labelled, one-way arrows.',
  version: '1.0',
  checked: '2026-12-08',
  pages: 1,
  tools: ['architecture-diagram-generator', 'adr-generator', 'nfr-builder'],
  walkthroughs: ['container-build-deploy', 'what-happens-when-you-type-a-url'],
  sheets: ['archimate-notation', 'togaf-adm'],
  articles: ['c4-vs-archimate-architecture-diagrams', 'architecture-decision-records-guide'],
  attribution: 'The C4 model was created by Simon Brown (c4model.com). This sheet is our own summary.',
  sources: [
    { title: 'c4model.com: the official C4 model site', url: 'https://c4model.com/' },
    { title: 'c4model.com: diagrams', url: 'https://c4model.com/diagrams' },
    { title: 'c4model.com: notation', url: 'https://c4model.com/diagrams/notation' },
  ],
  faqs: [
    { question: 'Is a C4 container a Docker container?', answer: 'No. In C4 a container is any separately deployable or runnable unit: a web application, an API, a mobile app, a serverless function or a database. It may or may not run in Docker.' },
    { question: 'Which C4 diagrams do I need?', answer: 'Most teams only need a System Context and a Container diagram. Draw Component diagrams for complex containers, and skip Code diagrams: generate them from the code if anyone needs them.' },
    { question: 'Should I use C4 or ArchiMate?', answer: 'C4 is a lightweight way to describe one software system for developers and stakeholders. ArchiMate covers the whole enterprise, from strategy and business processes to technology, with a formal set of elements and relationships. Many teams use both.' },
  ],
  blocks: [
    {
      kind: 'symbols',
      title: 'The abstractions',
      items: [
        { label: 'Person', svg: c4Box('person'), desc: def('person') },
        { label: 'Software System', svg: c4Box('system'), desc: def('software-system') },
        { label: 'Container', svg: c4Box('container'), desc: def('container') },
        { label: 'Container (data store)', svg: c4Database(), desc: 'Databases, buckets and queues are containers too, often drawn as a cylinder.' },
        { label: 'Component', svg: c4Box('component'), desc: def('component') },
        { label: 'Code', svg: c4Box('external'), desc: def('code') },
      ],
    },
    {
      kind: 'table',
      title: 'The diagrams',
      wide: true,
      columns: ['Level', 'Diagram', 'Shows', 'For'],
      rows: C4_DIAGRAMS.map((d) => [d.level, d.name, d.shows, d.audience]),
    },
    { kind: 'diagram', title: 'A System Context diagram', svg: c4ContextExample, alt: 'A customer places orders with the ordering system, which sends email through an external email service over SMTP.' },
    {
      kind: 'list',
      title: 'Notation rules',
      items: C4_NOTATION_RULES,
    },
    {
      kind: 'kv',
      title: 'C4 and ArchiMate, roughly',
      items: C4_ARCHIMATE_MAP.map((m) => ({ k: m.c4, v: m.archimate })),
    },
    {
      kind: 'gotchas',
      title: 'Common mistakes',
      items: C4_MISTAKES.map((m) => `${m.mistake}: ${m.fix.charAt(0).toLowerCase()}${m.fix.slice(1)}`),
    },
  ],
}
