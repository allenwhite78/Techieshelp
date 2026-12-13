import type { Sheet } from '../types'
import { ADM_PHASES, PRINCIPLE_STRUCTURE, TOGAF_CONCEPTS, TOGAF_MISTAKES } from '../../reference/togaf'
import { admWheel } from '../notation'

const phaseLabel = (p: (typeof ADM_PHASES)[number]) => (p.key.length === 1 ? `${p.key} ${p.id === 'h' ? 'Change Management' : p.name}` : p.name)

export const sheet: Sheet = {
  slug: 'togaf-adm',
  title: 'TOGAF ADM at a glance cheat sheet',
  area: 'architecture',
  summary: 'The TOGAF Architecture Development Method on one page: the phases, what each is for and produces, and the core concepts, summarised in our own words.',
  description: 'The TOGAF ADM summarised: the Preliminary phase and phases A to H around requirements management, what each produces, building blocks and principles.',
  inShort:
    'The Architecture Development Method (ADM) is TOGAF’s cycle for developing and governing architecture: a Preliminary phase sets up the practice, then phases A to H go from vision, through business, data, application and technology architecture, to planning, governing implementation and managing change. Requirements management feeds every phase, and teams are expected to tailor the method.',
  version: '1.0',
  checked: '2026-12-08',
  pages: 1,
  tools: ['architecture-principles', 'adr-generator', 'architecture-diagram-generator'],
  walkthroughs: ['baseline-to-target-architecture', 'motivation-chain', 'capability-to-application-map'],
  sheets: ['archimate-notation', 'c4-model'],
  articles: ['architecture-governance-framework', 'writing-architecture-principles', 'architecture-decision-records-guide'],
  attribution: 'TOGAF® is a registered trademark of The Open Group. This is a factual summary of the TOGAF Standard, 10th Edition, in our own words; it doesn’t reproduce the standard and isn’t endorsed by The Open Group.',
  sources: [
    { title: 'The Open Group: The TOGAF Standard, 10th Edition', url: 'https://www.opengroup.org/togaf' },
    { title: 'The Open Group: TOGAF library and publications', url: 'https://publications.opengroup.org/togaf-library' },
  ],
  faqs: [
    { question: 'What are the phases of the TOGAF ADM?', answer: 'A Preliminary phase, then A Architecture Vision, B Business Architecture, C Information Systems Architectures (data and application), D Technology Architecture, E Opportunities and Solutions, F Migration Planning, G Implementation Governance and H Architecture Change Management, with Requirements Management at the centre.' },
    { question: 'Do I have to follow every TOGAF phase?', answer: 'No. TOGAF expects you to tailor the ADM to your organisation: combine phases, run them at different depths, and iterate. Small teams often use a light version of A to F plus an architecture review board.' },
    { question: 'What is the difference between an Architecture Building Block and a Solution Building Block?', answer: 'An Architecture Building Block describes a required capability in general terms (for example, “identity provider”). A Solution Building Block is the specific product or component that delivers it (for example, a named SSO service).' },
  ],
  blocks: [
    { kind: 'diagram', title: 'The ADM cycle', svg: () => admWheel(), alt: 'Preliminary leads into a loop of phases A to H around Requirements Management.' },
    {
      kind: 'table',
      title: 'Phases',
      wide: true,
      columns: ['Phase', 'Purpose', 'Typical outputs'],
      rows: ADM_PHASES.map((p) => [phaseLabel(p), ...p.brief]),
    },
    {
      kind: 'kv',
      title: 'Core concepts',
      items: TOGAF_CONCEPTS.filter((c) => c.brief).map((c) => ({ k: c.name, v: c.brief! })),
    },
    {
      kind: 'kv',
      title: 'Writing an architecture principle',
      items: PRINCIPLE_STRUCTURE,
    },
    {
      kind: 'gotchas',
      title: 'Common mistakes',
      items: TOGAF_MISTAKES,
    },
  ],
}
