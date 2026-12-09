import type { TemplatePage } from './types'

/** Questions every template page answers, in the same words, after its own FAQs. */
const COMMON = {
  licence: {
    question: 'Can I use this template at work, including commercially?',
    answer: 'Yes. The files are free under the Creative Commons Attribution 4.0 licence (CC BY 4.0). Use them for your own organisation or for clients. You don\'t need to keep our footer line in your own documents.',
  },
  rebrand: (app: 'Word' | 'PowerPoint') => ({
    question: 'How do I change it to my company colours and fonts?',
    answer:
      app === 'Word'
        ? 'Everything uses the theme, so it re-brands in one place: Design → Colors to pick or create your colour set, and Design → Fonts for the fonts. Headings, tables, callouts and prompts all follow.'
        : 'Everything uses the theme, so it re-brands in one place: Design → Variants → Colors to pick or create your colour set, and Variants → Fonts for the fonts. Layouts, tables, charts and icons follow.',
  }),
  fonts: {
    question: 'What fonts does it use?',
    answer: 'Aptos Display for headings and Aptos for body text, set as theme fonts. Aptos is the default font in Microsoft 365. If your copy of Office does not have it, Office substitutes a similar font; you can also switch the theme fonts to your own.',
  },
  google: (app: 'Docs' | 'Slides') => ({
    question: `Does it work in Google ${app}?`,
    answer: `It opens in Google ${app} (upload it, then open it). The layout and text carry over, but some Office-only features may not: ${app === 'Docs' ? 'content controls can turn into plain text and fields such as the contents and page numbers may need refreshing' : 'named layouts and the custom table style may change'}. For the full experience, use ${app === 'Docs' ? 'Word or LibreOffice Writer' : 'PowerPoint or LibreOffice Impress'}.`,
  }),
  template: (ext: 'dotx' | 'potx') => ({
    question: `What is the difference between the .${ext === 'dotx' ? 'docx' : 'pptx'} and the .${ext}?`,
    answer: `The .${ext === 'dotx' ? 'docx' : 'pptx'} opens as a document you can start editing straight away. The .${ext} is a template: opening it creates a new untitled copy each time, so the original stays clean. Save it to your Office templates folder (or your organisation's shared templates) to use it from File → New.`,
  }),
}

export const TEMPLATE_PAGES: TemplatePage[] = [
  {
    slug: 'solution-architecture-document',
    inShort:
      'A Solution Architecture Document (SAD) describes one solution end to end: the business context, requirements, design, security, operations, risks and costs. It is the document reviewers sign off before build starts. This free Word template gives you the full structure with prompts and guidance in every section.',
    about: [
      'Use a SAD when a change is big enough that someone else has to approve the design: a new system, a re-platform, a major integration. It sits between the business case (why) and the low-level design (exactly how to build it), and it is usually what an architecture review board reads.',
      'The template covers the sections reviewers look for: context and scope, functional and non-functional requirements, an architecture overview with views, the solution design, security, operations and recovery, risks and issues, transition, costs and approvals. Each section has a grey prompt to replace and an italic guidance note you can delete in one go when you are done.',
    ],
    faqs: [
      {
        question: 'How is a SAD different from a high-level or low-level design?',
        answer: 'A SAD covers the whole solution and the reasons behind it, for reviewers and stakeholders. A high-level design focuses on the components and how they connect; a low-level design adds the build detail such as configuration, addressing and identities. Many teams write the SAD first and attach or link the HLD and LLD.',
      },
      {
        question: 'How do I remove all the guidance notes at once?',
        answer: 'Click in any guidance note, then Home → Select → Select All Text With Similar Formatting, and press Delete. The notes use their own Guidance style, so nothing else is selected.',
      },
      {
        question: 'Why does Word ask to update fields when I open it?',
        answer: 'The contents page, header title and version are fields. The file asks Word to refresh them when it opens so the contents list is right. Choose Yes. You can also right-click the contents and choose Update Field at any time.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['architecture-diagram-generator', 'nfr-builder', 'adr-generator', 'well-architected-checklist'],
    articles: ['writing-non-functional-requirements', 'architecture-decision-records-guide', 'c4-vs-archimate-architecture-diagrams', 'high-level-design-document-template', 'rpo-rto-disaster-recovery-strategy'],
    walkthroughs: ['c4-zoom', 'request-through-all-layers', 'baseline-to-target-architecture', 'well-architected-tradeoffs', 'stakeholders-viewpoints'],
    cheatsheets: ['archimate-notation', 'c4-model', 'togaf-adm'],
    related: ['architecture-review-board-pack', 'architecture-decision-record', 'high-level-design'],
  },
  {
    slug: 'post-incident-review',
    inShort:
      'A post-incident review records what happened during an incident, why it happened and what will change so it is less likely to happen again. It is blameless: it looks at systems and decisions, not at who made a mistake. This free Word template walks you through impact, timeline, root cause, lessons and actions.',
    about: [
      'Run a post-incident review after any incident that hurt customers, breached a service level or nearly did. Hold it while memories are fresh, usually within a week, and invite the people who responded as well as the service owner.',
      'The template starts with a one-minute summary and a fact table, then the impact, a timeline in one time zone, how the incident was detected and handled, the trigger and contributing factors (with a five whys table), what went well and what did not, and an action table where every action has an owner, a due date and a ticket. A short communications log and attendee list close it out.',
    ],
    faqs: [
      {
        question: 'What makes a review blameless?',
        answer: 'It asks why the system let the problem happen and why each decision made sense to the person at the time, rather than who caused it. People share more when they are not worried about blame, and the fixes end up in processes and tools instead of reminders to be more careful.',
      },
      {
        question: 'Is a post-incident review the same as a post-mortem?',
        answer: 'Yes, the terms are used for the same thing. Some teams prefer "post-incident review" because it sounds less final. We also plan a Post-Mortem Readout deck for presenting the findings.',
      },
      {
        question: 'How many actions should come out of a review?',
        answer: 'Fewer, better actions beat a long list. Prefer actions that change systems or processes, give each one an owner and a date, and track them in your normal ticketing tool so they get done.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['postmortem-generator', 'incident-priority-matrix', 'incident-comms-builder', 'incident-response-playbooks'],
    articles: ['blameless-postmortem-template', 'incident-priority-matrix-impact-urgency', 'major-incident-communication-templates', 'alerting-best-practices-symptoms-not-causes', 'incident-response-first-hour-m365-phishing-ransomware'],
    walkthroughs: ['alert-on-call-postmortem', 'incident-lifecycle', 'slo-error-budget-burn', 'change-advisory-board'],
    related: ['post-mortem-readout', 'executive-incident-briefing', 'runbook'],
  },
  {
    slug: 'architecture-review-board-pack',
    inShort:
      'An Architecture Review Board (ARB) pack is the deck you take to the board to get a design approved. It opens with the decision you need, then shows the context, the proposed architecture, the options, how the design fits your principles, and the risks, cost and plan. This free 16:9 PowerPoint template has every slide laid out, with speaker notes on what the board looks for.',
    about: [
      'Use it whenever a design needs formal approval: a new platform, a significant change to an existing one, or an exception to a standard. The pack works live in the meeting and as pre-read, and pairs with a Solution Architecture Document for the detail.',
      'It is built on fourteen named layouts (title, section, comparison, table, chart, timeline, big number, diagram, key message, agenda, closing and more) with real placeholders, so new slides keep the look. The cost slide uses a native, editable chart, tables use a custom table style, and a final toolkit slide has line icons drawn as editable shapes.',
    ],
    faqs: [
      {
        question: 'Why does the pack start with the decision?',
        answer: 'Boards decide better when they know from the first minute what they are being asked to approve. Leading with the ask also keeps the discussion on the decision rather than on the detail.',
      },
      {
        question: 'How do I add a slide that matches the rest?',
        answer: 'Use Home → New Slide and pick one of the "TH" layouts, or Home → Layout to change an existing slide. Every text area is a placeholder, so the fonts, colours and spacing come from the layout.',
      },
      {
        question: 'How do I change the numbers in the cost chart?',
        answer: 'Right-click the chart and choose Edit Data. The chart is a native PowerPoint chart that uses the theme colours, so it re-brands with the rest of the deck.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['decision-matrix', 'architecture-diagram-generator', 'adr-generator', 'architecture-principles'],
    articles: ['architecture-decision-records-guide', 'weighted-decision-matrix-guide', 'writing-architecture-principles', 'well-architected-review-six-pillars', 'raid-log-risk-register-guide'],
    walkthroughs: ['arb-decision-flow', 'togaf-phase-a', 'gap-analysis', 'building-blocks-abb-sbb', 'well-architected-tradeoffs'],
    cheatsheets: ['archimate-notation', 'c4-model', 'togaf-adm'],
    related: ['solution-architecture-document', 'architecture-decision-record', 'architecture-principles'],
  },
]

export const getTemplatePage = (slug: string) => TEMPLATE_PAGES.find((p) => p.slug === slug) ?? null
