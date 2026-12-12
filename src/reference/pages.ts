/** Curated copy for the reference pages (/reference/<framework>). Written by hand, never generated. */
import { ARCHIMATE_VERSION } from './archimate'
import { TOGAF_EDITION } from './togaf'

export type FrameworkId = 'archimate' | 'c4' | 'togaf'
export type FrameworkPage = {
  id: FrameworkId
  /** Page title (H1) and card title. */
  title: string
  /** Shown on the hub card. */
  tagline: string
  description: string
  inShort: string
  faqs: { question: string; answer: string }[]
  sources: { title: string; url: string }[]
  /** Trademark or attribution line, shown on the page. */
  notice: string
  starter: string
  cheatSheet: string
  /** When the content was last reviewed (ISO date). */
  updated: string
}

export const FRAMEWORKS: FrameworkPage[] = [
  {
    id: 'archimate',
    title: `ArchiMate ${ARCHIMATE_VERSION} elements explained`,
    tagline: 'The enterprise architecture language: every element and relationship, with symbols, examples and the pairs people mix up.',
    description: `Every ArchiMate ${ARCHIMATE_VERSION} element and relationship explained in plain English, with symbols, examples, common confusions and animated walkthroughs.`,
    inShort:
      `ArchiMate is The Open Group’s modelling language for describing an enterprise, from strategy and business processes to applications and technology. Version ${ARCHIMATE_VERSION} has about sixty elements in layers, each either structure, behaviour or passive, joined by eleven relationships. Diagrams read bottom-up: technology serves applications, which serve the business.`,
    faqs: [
      { question: 'What is ArchiMate used for?', answer: 'Describing how an organisation fits together: which business processes use which applications, which run on which technology, and why. Architects use it for current and target state models, impact analysis, roadmaps and review board submissions.' },
      { question: `Which version of ArchiMate does this page cover?`, answer: `ArchiMate ${ARCHIMATE_VERSION}, the current version of the specification from The Open Group and the one most modelling tools support. Everything ArchiMate on Techies Help, including the walkthroughs and the cheat sheet, uses the same version.` },
      { question: 'What is the difference between ArchiMate and UML?', answer: 'UML describes the design of software in detail: classes, sequences, states. ArchiMate describes the enterprise at a higher level: business, applications, technology and the links between them. They work well together; ArchiMate often points to UML models for the detail.' },
      { question: 'Do I have to use the standard colours?', answer: 'No. The colours are a common convention (yellow business, blue application, green technology), not part of the specification. The shapes and relationship notation are what carry the meaning, so keep those exact.' },
      { question: 'Where do I start if I am new to ArchiMate?', answer: 'Watch the five-minute starter walkthrough, which builds one small model layer by layer, then use the element cards on this page as a reference while you read real diagrams.' },
    ],
    sources: [
      { title: `The Open Group: ArchiMate ${ARCHIMATE_VERSION} Specification`, url: 'https://pubs.opengroup.org/architecture/archimate32-doc/' },
      { title: 'The Open Group: ArchiMate overview', url: 'https://www.opengroup.org/archimate-forum/archimate-overview' },
    ],
    notice: 'ArchiMate® and TOGAF® are registered trademarks of The Open Group. This page is an independent summary in our own words; it is not endorsed by The Open Group.',
    starter: 'archimate-in-5-minutes',
    cheatSheet: 'archimate-notation',
    updated: '2026-12-08',
  },
  {
    id: 'c4',
    title: 'C4 model explained',
    tagline: 'Four zoom levels for describing software: context, containers, components and code, plus the notation rules that keep diagrams readable.',
    description: 'The C4 model explained in plain English: person, software system, container and component, the diagram levels, notation rules and the mistakes to avoid.',
    inShort:
      'The C4 model describes a software system at four levels of zoom: System Context (the system and the people and systems around it), Container (the apps and data stores inside it), Component (the parts of one container) and Code. A container is anything separately deployable or runnable, not a Docker container. Every diagram needs a title, a key and one-way, labelled arrows.',
    faqs: [
      { question: 'Is a C4 container a Docker container?', answer: 'No. In C4 a container is any separately deployable or runnable unit: a web application, an API, a mobile app, a serverless function or a database. It may or may not run in Docker.' },
      { question: 'Which C4 diagrams do I need?', answer: 'Most teams only need a System Context and a Container diagram. Draw Component diagrams for complex containers, and skip Code diagrams: generate them from the code if anyone needs them.' },
      { question: 'Does C4 define colours and shapes?', answer: 'No. C4 is notation-independent: use any shapes and colours you like, as long as every diagram has a key that explains them. The blue boxes here are a popular convention.' },
      { question: 'Should I use C4 or ArchiMate?', answer: 'C4 is a lightweight way to describe one software system for developers and stakeholders. ArchiMate covers the whole enterprise, from strategy and business processes to technology, with a formal set of elements and relationships. Many teams use both.' },
    ],
    sources: [
      { title: 'c4model.com: the official C4 model site', url: 'https://c4model.com/' },
      { title: 'c4model.com: diagrams', url: 'https://c4model.com/diagrams' },
      { title: 'c4model.com: notation', url: 'https://c4model.com/diagrams/notation' },
    ],
    notice: 'The C4 model was created by Simon Brown. See c4model.com for the full description. This page is our own summary.',
    starter: 'c4-in-5-minutes',
    cheatSheet: 'c4-model',
    updated: '2026-12-08',
  },
  {
    id: 'togaf',
    title: 'TOGAF ADM: the 10 phases explained',
    tagline: 'The Architecture Development Method phase by phase: what each is for, what goes in and comes out, and how teams use it in practice.',
    description: 'The TOGAF ADM phase by phase in plain English, with an animated cycle: purpose, inputs, outputs and artifacts, plus building blocks and how teams tailor it.',
    inShort:
      'The Architecture Development Method (ADM) is the core of the TOGAF Standard: a repeatable cycle for developing and governing enterprise architecture. A Preliminary phase sets up the practice, then phases A to H run from vision through business, information systems and technology to planning, governance and change, with Requirements Management at the centre.',
    faqs: [
      { question: 'What is the TOGAF ADM?', answer: 'The Architecture Development Method: the step-by-step cycle at the heart of the TOGAF Standard for developing an enterprise architecture and keeping it up to date. It takes you from agreeing why the change is needed, through designing the business, data, application and technology architecture, to planning the move, governing the build and managing change afterwards.' },
      { question: 'What are the phases of the TOGAF ADM?', answer: 'A Preliminary phase, then A Architecture Vision, B Business Architecture, C Information Systems Architectures (data and application), D Technology Architecture, E Opportunities and Solutions, F Migration Planning, G Implementation Governance and H Architecture Change Management, with Requirements Management at the centre.' },
      { question: 'What is Requirements Management in the ADM?', answer: 'The phase drawn at the centre of the cycle. It isn’t a step you do once: it runs alongside every other phase, recording architecture requirements, tracking how they change, and feeding each change to the phases that need it.' },
      { question: 'Do I have to follow every TOGAF phase?', answer: 'No. TOGAF expects you to tailor the ADM to your organisation: combine phases, run them at different depths, and iterate. Small teams often use a light version of A to F plus an architecture review board.' },
      { question: 'What is the difference between an Architecture Building Block and a Solution Building Block?', answer: 'An Architecture Building Block describes a required capability in general terms (for example, “identity provider”). A Solution Building Block is the specific product or component that delivers it (for example, a named single sign-on service).' },
      { question: 'How does ArchiMate relate to TOGAF?', answer: 'Both come from The Open Group and are designed to work together: TOGAF describes the method and the deliverables, and ArchiMate is a language for drawing the models inside them. Each phase card on this page says which ArchiMate elements are commonly used.' },
      { question: 'Which edition of TOGAF is this?', answer: `${TOGAF_EDITION}. The ADM phases are the same as in earlier editions; the 10th Edition reorganised the standard into a fundamental content set and a series of guides.` },
    ],
    sources: [
      { title: `The Open Group: ${TOGAF_EDITION}`, url: 'https://www.opengroup.org/togaf' },
      { title: 'The Open Group: TOGAF library and publications', url: 'https://publications.opengroup.org/togaf-library' },
    ],
    notice: `ArchiMate® and TOGAF® are registered trademarks of The Open Group. This page is a factual summary of ${TOGAF_EDITION} in our own words; it doesn’t reproduce the standard and isn’t endorsed by The Open Group. For the full standard and certification, see The Open Group.`,
    starter: 'togaf-in-5-minutes',
    cheatSheet: 'togaf-adm',
    updated: '2026-12-08',
  },
]

export const getFramework = (id: string) => FRAMEWORKS.find((f) => f.id === id) ?? null
