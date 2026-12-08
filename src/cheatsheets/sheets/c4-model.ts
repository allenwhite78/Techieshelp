import type { Sheet } from '../types'
import { C4_COLOURS, c4Box, c4Database } from '../notation'

/** A tiny system context diagram: person → system → external system, with labelled arrows. */
function context(): string {
  const box = (x: number, y: number, w: number, fill: string, title: string, sub: string, dark = true) =>
    `<rect x="${x}" y="${y}" width="${w}" height="52" rx="6" fill="${fill}"/><text x="${x + w / 2}" y="${y + 22}" text-anchor="middle" font-size="11.5" font-weight="700" fill="${dark ? '#FFFFFF' : '#0B1220'}">${title}</text><text x="${x + w / 2}" y="${y + 38}" text-anchor="middle" font-size="9.5" fill="${dark ? '#FFFFFF' : '#0B1220'}">${sub}</text>`
  const arrow = (x1: number, y1: number, x2: number, y2: number, label: string, ly: number) =>
    `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#5F6B7D" stroke-width="1.2" stroke-dasharray="4 3" marker-end="url(#c4a)"/><text x="${(x1 + x2) / 2}" y="${ly}" text-anchor="middle" font-size="9" fill="#5F6B7D">${label}</text>`
  return `<svg viewBox="0 0 400 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="System context example: a customer uses the ordering system, which sends email through an external email service." font-family="inherit"><defs><marker id="c4a" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#5F6B7D"/></marker></defs>
<circle cx="45" cy="22" r="11" fill="${C4_COLOURS.person}"/><rect x="5" y="34" width="80" height="44" rx="10" fill="${C4_COLOURS.person}"/><text x="45" y="54" text-anchor="middle" font-size="11.5" font-weight="700" fill="#FFFFFF">Customer</text><text x="45" y="68" text-anchor="middle" font-size="9.5" fill="#FFFFFF">[Person]</text>
${box(140, 30, 120, C4_COLOURS.system, 'Ordering system', '[Software System]')}${box(300, 30, 96, C4_COLOURS.external, 'Email service', '[External system]')}
${arrow(86, 56, 138, 56, 'Places orders', 100)}${arrow(261, 56, 298, 56, 'Sends email [SMTP]', 100)}
<text x="200" y="140" text-anchor="middle" font-size="10" fill="#0B1220" font-weight="700">System Context diagram for the ordering system</text></svg>`
}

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
        { label: 'Person', svg: c4Box('person'), desc: 'A human user or role of the system.' },
        { label: 'Software System', svg: c4Box('system'), desc: 'The highest level: something that delivers value to its users. Grey when it’s external.' },
        { label: 'Container', svg: c4Box('container'), desc: 'A separately deployable or runnable unit: web app, API, mobile app, function, database.' },
        { label: 'Container (data store)', svg: c4Database(), desc: 'Databases, buckets and queues are containers too, often drawn as a cylinder.' },
        { label: 'Component', svg: c4Box('component'), desc: 'A grouping of related functionality behind an interface, inside one container.' },
        { label: 'Code', svg: c4Box('external'), desc: 'Classes, functions and tables: usually generated, rarely drawn by hand.' },
      ],
    },
    {
      kind: 'table',
      title: 'The diagrams',
      wide: true,
      columns: ['Level', 'Diagram', 'Shows', 'For'],
      rows: [
        ['1', 'System Context', 'The system, its users and the other systems it talks to', 'Everyone, including non-technical people'],
        ['2', 'Container', 'The apps and data stores inside the system and how they communicate', 'Developers, architects, operations'],
        ['3', 'Component', 'The components inside one container', 'Developers working on that container'],
        ['4', 'Code', 'Classes or tables for one component', 'Developers; generate it'],
        ['+', 'System Landscape', 'Every system and person across the organisation', 'Enterprise and portfolio views'],
        ['+', 'Dynamic', 'How elements collaborate at runtime for one scenario, with numbered steps', 'Explaining a flow'],
        ['+', 'Deployment', 'How containers map onto infrastructure in an environment', 'Operations, cloud and platform teams'],
      ],
    },
    { kind: 'diagram', title: 'A System Context diagram', svg: context, alt: 'A customer places orders with the ordering system, which sends email through an external email service over SMTP.' },
    {
      kind: 'list',
      title: 'Notation rules',
      items: [
        'Give every diagram a title that says its type and scope.',
        'Include a key: C4 doesn’t prescribe colours or shapes, so explain yours.',
        'Label each element with its name, type ([Container: Java Spring]) and a short description.',
        'Make arrows one-way and label them with what and how: “Sends orders to [HTTPS/JSON]”.',
        'Spell out acronyms and technology choices.',
      ],
    },
    {
      kind: 'kv',
      title: 'C4 and ArchiMate, roughly',
      items: [
        { k: 'Person', v: 'Business Actor or Business Role' },
        { k: 'Software System', v: 'Application Component (or a grouping of them)' },
        { k: 'Container', v: 'Application Component, or System Software for a database' },
        { k: 'Deployment', v: 'Technology layer: Node, Device, System Software' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Common mistakes',
      items: [
        'Mixing levels: components and other systems’ internals on a Container diagram.',
        'Unlabelled arrows, or arrows that mean “related to” instead of a direction of use.',
        'Thinking container = Docker container.',
        'No key, so readers guess what colours and shapes mean.',
        'Too many boxes: if it needs a zoom, split it into more diagrams.',
      ],
    },
  ],
}
