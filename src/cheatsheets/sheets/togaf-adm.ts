import type { Sheet } from '../types'

const PHASES = [
  ['A', 'Vision'],
  ['B', 'Business'],
  ['C', 'Info systems'],
  ['D', 'Technology'],
  ['E', 'Opportunities'],
  ['F', 'Migration'],
  ['G', 'Governance'],
  ['H', 'Change mgmt'],
] as const

/** Our own drawing of the ADM cycle: eight phases around Requirements Management, with Preliminary above. */
function wheel(): string {
  const cx = 160
  const cy = 128
  const r = 82
  const nodes = PHASES.map(([k, name], i) => {
    const a = (-90 + i * 45) * (Math.PI / 180)
    const x = cx + r * Math.cos(a)
    const y = cy + r * Math.sin(a)
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="26" fill="#E0F2F7" stroke="#0E7490" stroke-width="1.3"/><text x="${x.toFixed(1)}" y="${(y - 2).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="700" fill="#0E7490">${k}</text><text x="${x.toFixed(1)}" y="${(y + 11).toFixed(1)}" text-anchor="middle" font-size="6.8" fill="#0B1220">${name}</text>`
  }).join('')
  const arc = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#9BB8C4" stroke-width="1.2" stroke-dasharray="3 4"/>`
  const spokes = PHASES.map((_, i) => {
    const a = (-90 + i * 45) * (Math.PI / 180)
    return `<path d="M${(cx + 34 * Math.cos(a)).toFixed(1)} ${(cy + 34 * Math.sin(a)).toFixed(1)}L${(cx + 57 * Math.cos(a)).toFixed(1)} ${(cy + 57 * Math.sin(a)).toFixed(1)}" stroke="#9BB8C4" stroke-width="1"/>`
  }).join('')
  const centre = `<circle cx="${cx}" cy="${cy}" r="32" fill="#FFFFFF" stroke="#0E7490" stroke-width="1.3"/><text x="${cx}" y="${cy - 3}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0B1220">Requirements</text><text x="${cx}" y="${cy + 8}" text-anchor="middle" font-size="8.5" font-weight="700" fill="#0B1220">management</text>`
  const prelim = `<rect x="${cx - 46}" y="2" width="92" height="18" rx="9" fill="#F6F8FB" stroke="#5F6B7D"/><text x="${cx}" y="15" text-anchor="middle" font-size="9" fill="#0B1220">Preliminary</text><path d="M${cx} 20V${cy - r - 25}" stroke="#5F6B7D" stroke-width="1"/>`
  return `<svg viewBox="0 0 320 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="The ADM cycle: Preliminary, then phases A to H in a loop around Requirements Management." font-family="inherit">${prelim}${arc}${spokes}${centre}${nodes}</svg>`
}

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
  articles: ['writing-architecture-principles', 'architecture-decision-records-guide'],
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
    { kind: 'diagram', title: 'The ADM cycle', svg: wheel, alt: 'Preliminary leads into a loop of phases A to H around Requirements Management.' },
    {
      kind: 'table',
      title: 'Phases',
      wide: true,
      columns: ['Phase', 'Purpose', 'Typical outputs'],
      rows: [
        ['Preliminary', 'Set up the architecture practice: scope, principles, governance and how you’ll tailor TOGAF', 'Architecture principles, tailored framework, governance model'],
        ['A Architecture Vision', 'Agree scope, stakeholders and the high-level target; get approval to proceed', 'Statement of Architecture Work, Architecture Vision'],
        ['B Business Architecture', 'Describe baseline and target business, and the gaps between them', 'Business parts of the Architecture Definition Document'],
        ['C Information Systems', 'Do the same for data and applications', 'Data and application architecture, gaps'],
        ['D Technology Architecture', 'Do the same for platforms and infrastructure', 'Technology architecture, gaps'],
        ['E Opportunities and Solutions', 'Group gaps into work packages and transition states', 'Draft roadmap, transition architectures'],
        ['F Migration Planning', 'Prioritise, cost and sequence the work', 'Architecture Roadmap, Implementation and Migration Plan'],
        ['G Implementation Governance', 'Make sure delivery projects follow the architecture', 'Architecture Contracts, compliance reviews'],
        ['H Change Management', 'Watch for change and decide whether it needs a new cycle', 'Change requests, updated architecture'],
        ['Requirements Management', 'Capture and manage requirements throughout every phase', 'Architecture Requirements Specification'],
      ],
    },
    {
      kind: 'kv',
      title: 'Core concepts',
      items: [
        { k: 'Deliverable', v: 'A formally reviewed and signed-off work product (e.g. Architecture Definition Document)' },
        { k: 'Artifact', v: 'A catalogue, matrix or diagram describing part of the architecture' },
        { k: 'Building block', v: 'A reusable package of capability; ABBs describe what’s needed, SBBs the actual products' },
        { k: 'Enterprise Continuum', v: 'A way of classifying assets from generic to organisation-specific' },
        { k: 'Architecture Repository', v: 'Where architecture outputs, standards and reference models are stored' },
        { k: 'Gap analysis', v: 'Comparing baseline and target to find what to add, change or remove' },
        { k: 'Architecture Board', v: 'The group that governs architecture decisions and compliance' },
      ],
    },
    {
      kind: 'kv',
      title: 'Writing an architecture principle',
      items: [
        { k: 'Name', v: 'Short and memorable: “Buy before build”' },
        { k: 'Statement', v: 'The rule, in one sentence' },
        { k: 'Rationale', v: 'Why it matters to the organisation' },
        { k: 'Implications', v: 'What has to change or be done to follow it' },
      ],
    },
    {
      kind: 'gotchas',
      title: 'Common mistakes',
      items: [
        'Running every phase in full for every change: tailor the depth to the decision.',
        'Treating the ADM as a waterfall: phases iterate and overlap.',
        'Writing principles nobody can apply: each needs real implications.',
        'Producing documents no project uses: tie outputs to decisions and governance.',
      ],
    },
  ],
}
