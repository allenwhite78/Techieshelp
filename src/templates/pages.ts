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
    related: ['architecture-review-board-pack', 'architecture-decision-record', 'high-level-design', 'arc42-architecture-document'],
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
    studios: ['redact-documents', 'remove-document-metadata'],
    articles: ['blameless-postmortem-template', 'incident-priority-matrix-impact-urgency', 'major-incident-communication-templates', 'alerting-best-practices-symptoms-not-causes', 'incident-response-first-hour-m365-phishing-ransomware'],
    walkthroughs: ['alert-on-call-postmortem', 'incident-lifecycle', 'slo-error-budget-burn', 'change-advisory-board'],
    related: ['post-mortem-readout', 'executive-incident-briefing', 'runbook'],
  },
  {
    slug: 'architecture-governance-charter',
    inShort:
      'An architecture governance charter is the terms of reference for how architecture decisions are made: who decides what, by what rules, how quickly, and how you know it works. This free Word template covers purpose, scope, the board and design authority, decision rights, review tiers with service levels, escalation and metrics.',
    about: [
      'Write the charter when you set up architecture governance or formalise what you already do, and agree it with your sponsor before the first review. Publish it where every project team can find it, and review it every year.',
      'It keeps to who decides and how. Principles, standards and process detail stay in their own documents and are linked from the charter, so it stays short enough to read. The review tiers send most changes to a self-assessment or the design authority, so the board only sees the decisions that are hard to reverse.',
    ],
    faqs: [
      { question: 'Do small teams need a governance charter?', answer: 'Usually not a full one. A small team can keep the purpose, principles, decision rights and the decision-record rule on one page and grow into the rest when it needs a board.' },
      { question: 'Who approves the charter?', answer: 'The sponsor who gives architecture governance its authority, usually the CIO or CTO. The Architecture Board owns it day to day and proposes changes.' },
      { question: 'What are review tiers?', answer: 'Levels of review matched to risk. Low-risk changes on approved patterns are self-assessed, medium-risk ones go to the design authority, and only hard-to-reverse or cross-domain decisions reach the board.' },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['raci-matrix-builder', 'adr-generator', 'architecture-principles'],
    articles: ['architecture-governance-framework', 'architecture-decision-records-guide', 'writing-architecture-principles'],
    walkthroughs: ['arb-decision-flow', 'togaf-adm-cycle'],
    cheatsheets: ['togaf-adm'],
    related: ['architecture-compliance-review', 'architecture-dispensation-request', 'architecture-contract', 'architecture-review-board-pack'],
  },
  {
    slug: 'architecture-compliance-review',
    inShort:
      'An architecture compliance review checks that what a project is building still matches the design and standards that were agreed. This free Word checklist covers business fit, applications and integration, data, security, hosting and operations, with a conformance level for each answer, findings with owners and a sign-off.',
    about: [
      'Run it at the stage gates in your governance charter, usually before build and before go-live. Delete the questions that don’t apply and add your own: a short checklist that gets used is better than a long one that doesn’t.',
      'Each area is scored with a conformance level, from fully conformant to non-conformant, following the idea of graded conformance in the TOGAF Standard, in our own words. Anything non-conformant needs a fix or a dispensation before the gate passes, and findings that repeat across projects show where a standard or pattern is missing.',
    ],
    faqs: [
      { question: 'When should a compliance review happen?', answer: 'Before decisions become hard to change: before build starts and again before go-live, for projects your charter puts in scope. Reviewing only at go-live can only say no, too late.' },
      { question: 'What does non-conformant mean?', answer: 'Something has been built in a way that contradicts the agreed specification or standard. The project either fixes it or asks for a time-limited dispensation.' },
      { question: 'Is this the same as a security review?', answer: 'No. It includes security questions, but checks the whole design against the agreed architecture. Keep your detailed security review or threat model as separate evidence and link it.' },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['well-architected-checklist', 'adr-generator', 'change-risk-assessment'],
    articles: ['architecture-governance-framework', 'architecture-decision-records-guide', 'writing-architecture-principles'],
    walkthroughs: ['arb-decision-flow'],
    cheatsheets: ['togaf-adm'],
    related: ['architecture-governance-charter', 'architecture-dispensation-request', 'architecture-contract', 'solution-architecture-document'],
  },
  {
    slug: 'architecture-dispensation-request',
    inShort:
      'An architecture dispensation, or waiver, is an approved exception to a principle, standard or pattern. This free Word template records what the project is departing from and why, the risk and compensating controls, the owner, the conditions and an expiry date, plus the decision and how it was closed.',
    about: [
      'Use it whenever a project needs to break a standard for a good reason, such as a supplier that only supports one database. Recording the exception makes it visible and owned, instead of quiet drift that nobody remembers agreeing.',
      'Every dispensation has an expiry date and an exit plan. By that date the project either conforms or comes back for a new decision. Reviewing expiring dispensations every month stops exceptions becoming permanent standards nobody agreed.',
    ],
    faqs: [
      { question: 'Why does a dispensation need an expiry date?', answer: 'Without one, a temporary exception becomes a permanent standard that nobody chose. The date forces a decision: conform, renew it with fresh reasons, or change the standard.' },
      { question: 'Who approves a dispensation?', answer: 'Whoever your charter gives that decision to, usually the Architecture Board. The approval is recorded in the template and linked to an architecture decision record.' },
      { question: 'What are compensating controls?', answer: 'Extra measures that reduce the risk the exception creates, such as a supplier support contract, extra monitoring or a regular restore test.' },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['adr-generator', 'raid-log-generator', 'change-risk-assessment'],
    articles: ['architecture-governance-framework', 'architecture-decision-records-guide', 'writing-architecture-principles'],
    walkthroughs: ['arb-decision-flow'],
    cheatsheets: ['togaf-adm'],
    related: ['architecture-governance-charter', 'architecture-decision-record', 'architecture-compliance-review', 'architecture-review-board-pack'],
  },
  {
    slug: 'architecture-contract',
    inShort:
      'An architecture contract is an agreement between a project and the architecture team about what will be built, to what standard, and how it will be checked. This free Word template is a lightweight, two-page version: scope and approved design, what each side commits to, acceptance criteria, checkpoints and sign-off.',
    about: [
      'Use it for large or high-risk projects once the design has been approved, so that delivery stays on the agreed path without weekly policing. Small projects don’t need one; a recorded decision is enough.',
      'The idea comes from the TOGAF Standard, which describes architecture contracts between the people commissioning architecture and those delivering it. This version keeps the useful core in our own words and suits agile teams: commitments both ways, checkpoints at the stage gates, and a post-implementation review that closes it.',
    ],
    faqs: [
      { question: 'Is an architecture contract a legal contract?', answer: 'No. It is an internal agreement that records commitments on both sides. Supplier contracts stay with procurement; this one can be referenced from them.' },
      { question: 'Do agile teams need one?', answer: 'Only for large or risky work. When they do, keep it short and specific: the standards they follow, the decisions they record and the reviews they attend, and what architecture provides in return.' },
      { question: 'How does it relate to compliance reviews?', answer: 'The contract’s commitments become the checklist for the compliance reviews at each checkpoint.' },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['raci-matrix-builder', 'adr-generator', 'well-architected-checklist'],
    articles: ['architecture-governance-framework', 'architecture-decision-records-guide', 'writing-architecture-principles'],
    walkthroughs: ['arb-decision-flow', 'togaf-adm-cycle'],
    cheatsheets: ['togaf-adm'],
    related: ['architecture-governance-charter', 'architecture-compliance-review', 'project-initiation-document', 'solution-architecture-document'],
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
    articles: ['architecture-governance-framework', 'architecture-decision-records-guide', 'weighted-decision-matrix-guide', 'writing-architecture-principles', 'well-architected-review-six-pillars', 'raid-log-risk-register-guide'],
    walkthroughs: ['arb-decision-flow', 'togaf-phase-a', 'gap-analysis', 'building-blocks-abb-sbb', 'well-architected-tradeoffs'],
    cheatsheets: ['archimate-notation', 'c4-model', 'togaf-adm'],
    related: ['solution-architecture-document', 'architecture-decision-record', 'architecture-principles'],
  },
  {
    slug: 'arc42-architecture-document',
    inShort:
      'An architecture document organised on arc42, the widely used 12-section structure for describing software and solution architecture. It runs from goals, constraints and context through building blocks, runtime and deployment to decisions, quality requirements and risks. This free Word template keeps the arc42 sections and adds our own guidance and example tables in each.',
    about: [
      'Choose this version if your team or client already works with arc42, or you want a structure that many architects will recognise. Choose our Solution Architecture Document instead if you need business case, costs and approval sections built in: arc42 focuses on the architecture itself.',
      'arc42 was created by Gernot Starke and Peter Hruschka and is shared under CC BY-SA 4.0. This template adapts it, so it is shared under the same licence: you can use it freely, including for clients, but if you pass on the template or your own version of it, keep the credit notice and the same licence. The architecture documents you write with it are yours and are not covered by the licence.',
    ],
    faqs: [
      {
        question: 'What is arc42?',
        answer: 'arc42 is a free, open template for documenting software and solution architecture, created by Gernot Starke and Peter Hruschka. It splits a document into 12 sections, from introduction and goals to a glossary, so readers always know where to find context, structure, runtime behaviour, deployment, decisions and risks. Its official site is arc42.org.',
      },
      {
        question: 'Is this the official arc42 template?',
        answer: 'No. It keeps arc42\'s 12 sections and headings, but the guidance text, prompts, example tables and layout are written by Techies Help. The arc42 authors don\'t endorse it. The original templates, in many formats and languages, are on arc42.org.',
      },
      {
        question: 'Can I use this template at work, including commercially?',
        answer: 'Yes. It is free under the Creative Commons Attribution-ShareAlike 4.0 licence (CC BY-SA 4.0), because it adapts arc42, which uses that licence. Use it for your own organisation or for clients. If you share the template or a changed version of it outside your organisation, keep the licence and credit notice on the document control page and share it under CC BY-SA 4.0. What you write in it is yours.',
      },
      {
        question: 'Which sections should I fill in first?',
        answer: 'Introduction and goals (1), context and scope (3) and the building block view (5). With those three done well, a reader knows what the system is for, where its boundaries are and what it is made of. Add the rest as the design firms up.',
      },
      {
        question: 'How do I remove all the guidance notes at once?',
        answer: 'Click in any guidance note, then Home → Select → Select All Text With Similar Formatting, and press Delete. The notes use their own Guidance style, so the licence notice and everything else stay.',
      },
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['architecture-diagram-generator', 'nfr-builder', 'adr-generator', 'well-architected-checklist'],
    articles: ['writing-non-functional-requirements', 'architecture-decision-records-guide', 'c4-vs-archimate-architecture-diagrams'],
    walkthroughs: ['c4-zoom', 'request-through-all-layers', 'stakeholders-viewpoints'],
    related: ['solution-architecture-document', 'architecture-decision-record', 'high-level-design', 'archimate-c4-diagram-kit'],
  },
  {
    slug: 'high-level-design',
    inShort:
      'A high-level design (HLD) shows the main parts of a solution and how they connect: components, integrations, data and the key decisions, before anyone writes build detail. It is what reviewers use to check the approach is sound. This free Word template gives you every section with prompts and guidance.',
    about: [
      'Write an HLD once you understand the requirements and before detailed build work starts. It answers "what are we building and how does it fit together?" for architects, security, the delivery team and the people who will run the service.',
      'The template covers scope and assumptions, a requirements summary that shows how the design responds, a solution overview diagram, components, integrations, data ownership and flows, key decisions linked to ADRs, non-functional design, security, environments and deployment, risks and open questions, and approvals.',
    ],
    faqs: [
      {
        question: 'What is the difference between a high-level and a low-level design?',
        answer: 'A high-level design describes components, connections and decisions. A low-level design adds what is needed to build it: names, addresses, configuration, identities and test steps.',
      },
      {
        question: 'How long should a high-level design be?',
        answer: 'Usually ten to twenty pages. If it grows much longer, detail is creeping in that belongs in the low-level design or in separate documents such as interface specifications.',
      },
      {
        question: 'Which diagram should go in an HLD?',
        answer: 'One overview most readers can follow, such as a C4 container diagram or an ArchiMate application view, plus a data flow diagram where personal or sensitive data moves.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['hld-generator', 'architecture-diagram-generator', 'nfr-builder', 'adr-generator'],
    articles: ['high-level-design-document-template', 'writing-non-functional-requirements', 'c4-vs-archimate-architecture-diagrams', 'architecture-decision-records-guide'],
    walkthroughs: ['c4-zoom', 'request-through-all-layers', 'well-architected-tradeoffs'],
    cheatsheets: ['c4-model', 'archimate-notation'],
    related: ['low-level-design', 'solution-architecture-document', 'architecture-decision-record'],
  },
  {
    slug: 'low-level-design',
    inShort:
      'A low-level design (LLD) turns an approved high-level design into build-ready detail: every resource and its name, network ranges and rules, identities and permissions, configuration, monitoring, backup and test. Someone should be able to build or rebuild the service from it. This free Word template lays it out as tables you can fill in.',
    about: [
      'Write the LLD after the high-level design is agreed and before build starts, and keep it current as the service changes. Engineers build from it, security reviews it, and operations use it to support and recover the service.',
      'The template covers scope and references, a resource inventory, naming and tagging, the network address plan, connectivity, DNS and firewall rules, identity and access, configuration, monitoring and alerting, backup and recovery, deployment, the test approach, and open items with approvals.',
    ],
    faqs: [
      {
        question: 'Should secrets go in a low-level design?',
        answer: 'No. Record where each secret is kept, such as a Key Vault and secret name, and who can read it, but never the value.',
      },
      {
        question: 'Do I need an LLD if everything is infrastructure as code?',
        answer: 'Often a shorter one. Link to the code for configuration detail, and keep the LLD for the things code does not explain well: the address plan, access model, monitoring, recovery and tests.',
      },
      {
        question: 'Who approves a low-level design?',
        answer: 'Usually the technical lead, a security reviewer and the team that will operate the service, after the high-level design has been approved.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['cidr-subnet-planner', 'firewall-rule-translator', 'iac-snippet-generator', 'cloud-naming-generator'],
    articles: ['subnet-planning-azure-aws-guide', 'cloud-naming-convention-azure-aws-gcp', 'cloud-tagging-strategy', 'terraform-vs-bicep-secure-defaults'],
    walkthroughs: ['azure-hub-spoke-packet-path', 'private-endpoint-dns', 'azure-managed-identity-key-vault'],
    cheatsheets: ['subnetting-cidr', 'common-ports'],
    related: ['high-level-design', 'solution-architecture-document', 'runbook'],
  },
  {
    slug: 'architecture-decision-record',
    seoTitle: 'Free ADR template (Word, Markdown, Confluence)',
    seoDescription: 'Free architecture decision record (ADR) template for Word, Markdown and Confluence, with a filled-in example, a decision log and tips on writing good ADRs.',
    heading: 'Architecture decision record (ADR) template',
    inShort:
      'An architecture decision record (ADR) captures one significant decision: the context, the options considered, what was decided and the consequences. A set of ADRs becomes the memory of why a system is the way it is. This free Word template gives you a one-decision record and a decision log.',
    about: [
      'Write an ADR when a decision is hard to reverse, affects several teams, or will puzzle someone later: choosing a database, an integration pattern, a hosting model. Write it when the decision is made, keep it short, and never rewrite an accepted one; supersede it instead.',
      'The template has sections for context, decision drivers, options with pros and cons, the decision stated in one sentence, positive and negative consequences, compliance and review, related decisions, and a decision log table to index the set.',
      'It comes as a Word document and Word template, as Markdown for a docs/adr folder in your repository, and as a page you can paste straight into Confluence. To draft one from a few answers, use the free ADR generator; to compare the options first, score them in the decision matrix.',
    ],
    example: {
      title: 'ADR-012: Use Azure Service Bus queues for order events',
      intro: 'A short, realistic record for a fictional company, Contoso, to show the level of detail that works. Most ADRs fit on one or two pages.',
      fields: [
        { label: 'Status', value: 'Accepted' },
        { label: 'Date', value: '18 November 2026' },
        { label: 'Deciders', value: 'Contoso platform architect, order service tech lead, operations lead' },
        { label: 'Supersedes', value: 'None' },
      ],
      sections: [
        { heading: 'Context', paragraphs: ['The order service calls the warehouse and invoicing services directly over HTTP. When either is slow or down, orders fail at checkout. We want the order service to hand off each order and carry on, with the other services processing it when they can.'] },
        { heading: 'Decision drivers', items: ['No lost orders, even when a downstream service is down for hours', 'Orders for the same customer processed in the order they were placed', 'Failed messages kept aside for investigation, not retried forever', 'A managed service the operations team already supports in Azure'] },
        {
          heading: 'Options considered',
          items: [
            'Azure Service Bus queues: durable, dead-letter queue built in, sessions keep messages for one key in order. Costs more than Storage queues and adds a namespace to manage.',
            'Azure Storage queues: cheapest and simplest, but no ordering guarantee and no built-in dead-letter queue, so we would build both ourselves.',
            'Keep direct HTTP calls and add retries: no new service, but checkout still depends on every downstream service being up.',
          ],
        },
        { heading: 'Decision', paragraphs: ['We will publish each order to an Azure Service Bus queue, using the customer ID as the session ID, and the warehouse and invoicing services will consume from it.'] },
        {
          heading: 'Consequences',
          items: [
            'Good: checkout no longer fails when the warehouse or invoicing service is down.',
            'Good: failed messages land in the dead-letter queue, which operations will alert on.',
            'Bad: processing is now eventually consistent, so the order page must show “processing” until invoicing confirms.',
            'Bad: one more Azure resource to secure, monitor and budget for.',
          ],
        },
        { heading: 'Compliance and review', paragraphs: ['The architecture review board checks new services against this pattern. Review in May 2027, or sooner if message volumes pass the current tier’s limits.'] },
        { heading: 'Related decisions', items: ['ADR-009: Use managed identities for service-to-service authentication', 'ADR-011: Keep order data in the UK South region'] },
      ],
    },
    faqs: [
      {
        question: 'What is an architecture decision record?',
        answer: 'A short document that records one architectural decision, why it was made, the alternatives and its consequences, so future teams understand the reasoning.',
      },
      {
        question: 'What happens when a decision changes?',
        answer: 'Write a new ADR with the new decision and set the old one to Superseded, linking the two. Keeping the old record shows how thinking evolved.',
      },
      {
        question: 'What format should an ADR follow?',
        answer: 'Any format your team will actually use. The most common are Michael Nygard’s original five headings (title, status, context, decision, consequences) and MADR, which adds decision drivers and the options considered. This template follows the fuller MADR-style layout; delete the sections you don’t need.',
      },
      {
        question: 'How long should an ADR be?',
        answer: 'Usually one or two pages. Record enough context that someone joining in two years understands why, and link out to designs, benchmarks or tickets rather than copying them in.',
      },
      {
        question: 'Where should ADRs be kept?',
        answer: 'Somewhere close to the work and easy to search: a shared folder or wiki for documents, or a docs/adr folder in the code repository for Markdown versions.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['adr-generator', 'decision-matrix', 'architecture-principles'],
    articles: ['architecture-decision-records-guide', 'weighted-decision-matrix-guide', 'writing-architecture-principles'],
    walkthroughs: ['arb-decision-flow', 'motivation-chain'],
    cheatsheets: ['togaf-adm'],
    related: ['solution-architecture-document', 'high-level-design', 'architecture-review-board-pack'],
  },
  {
    slug: 'change-request',
    inShort:
      'A change request asks the change advisory board (CAB) to approve a change to a live service. It explains what is changing and why, the risk and impact, how it was tested, the implementation steps and how to back out. This free Word template gives you every section the board expects.',
    about: [
      'Use it for normal changes that need approval, and keep a lighter version for pre-approved standard changes. Submit it before your board’s cut-off with the test evidence attached; incomplete back-out plans are the most common reason changes are sent back.',
      'The template opens with a summary table of reference, window, impact and risk, then covers the reason for the change, scope and impact, a risk assessment with mitigations, testing with evidence, a numbered implementation plan with checks, a back-out plan with a decision point, verification, communication and approvals.',
    ],
    faqs: [
      {
        question: 'What is the difference between standard, normal and emergency changes?',
        answer: 'Standard changes are low-risk, repeatable and pre-approved. Normal changes go to the change board for assessment. Emergency changes fix urgent problems and are approved quickly by a smaller group, then reviewed afterwards.',
      },
      {
        question: 'What makes a good back-out plan?',
        answer: 'Clear steps that have been tested, the time they take, and a decision point that says when you will back out, so nobody debates it in the middle of the night.',
      },
      {
        question: 'How do I rate the risk of a change?',
        answer: 'Combine how likely it is to go wrong with how bad the impact would be, and lower it with mitigations such as testing, a maintenance window and a rehearsed back-out.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['change-risk-assessment', 'raci-matrix-builder', 'incident-comms-builder'],
    articles: ['change-risk-assessment-cab', 'major-incident-communication-templates'],
    walkthroughs: ['change-advisory-board', 'blue-green-vs-canary'],
    cheatsheets: ['http-status-codes'],
    related: ['runbook', 'post-incident-review', 'disaster-recovery-plan'],
  },
  {
    slug: 'disaster-recovery-plan',
    inShort:
      'A disaster recovery (DR) plan says how you bring technology services back after a major failure: recovery objectives for each service, who does what, how a disaster is declared and the step-by-step recovery. It has to work when your usual systems do not. This free Word template gives you the structure with prompts and guidance.',
    about: [
      'Write a DR plan for every service the business cannot do without, agree its recovery time and recovery point objectives with the business, and test it. Keep a copy outside your main systems, because a plan stored only on the failed platform is no help.',
      'The template covers purpose and scope, recovery objectives by service, scenarios such as region loss and ransomware, roles, contacts and suppliers, invocation, recovery procedures with failover, restore and failback, communication, and a testing and maintenance record.',
    ],
    faqs: [
      {
        question: 'What is the difference between RTO and RPO?',
        answer: 'The recovery time objective (RTO) is how long a service can be down. The recovery point objective (RPO) is how much data, measured in time, you can afford to lose.',
      },
      {
        question: 'How is a disaster recovery plan different from a business continuity plan?',
        answer: 'A DR plan recovers technology. A business continuity plan keeps the business running while it is unavailable, covering people, places, suppliers and manual workarounds.',
      },
      {
        question: 'How often should a DR plan be tested?',
        answer: 'At least once a year, with smaller tests such as restores and tabletop walkthroughs more often, and after any major change to the service.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['ha-dr-planner', 'backup-retention-calculator', 'sla-downtime-calculator'],
    articles: ['rpo-rto-disaster-recovery-strategy', 'backup-storage-retention-gfs-3-2-1', 'sla-uptime-downtime-composite-sla'],
    walkthroughs: ['dr-failover-failback', 'backup-3-2-1-restore', 'database-replication-failover'],
    cheatsheets: ['dns-record-types'],
    related: ['business-continuity-plan', 'runbook', 'post-incident-review'],
  },
  {
    slug: 'runbook',
    studios: ['screenshot-annotator'],
    inShort:
      'A runbook, or standard operating procedure, gives step-by-step instructions for one operational task, such as rotating a certificate or failing over a database. A good one can be followed by an on-call engineer who has never done the task before. This free Word template has numbered steps with commands and checks, plus rollback and escalation.',
    about: [
      'Write a runbook for every task that is done under pressure, rarely, or by more than one person, and link it from the alert or ticket that triggers it. Test it by having someone else follow it, and update it whenever it slows them down.',
      'The template covers purpose and trigger, prerequisites and access, a numbered procedure table with the exact command and expected result for each step, verification, rollback, troubleshooting, escalation and change history.',
    ],
    faqs: [
      {
        question: 'What is the difference between a runbook and a playbook?',
        answer: 'A runbook gives exact steps for one task. A playbook describes how to handle a type of situation, such as a security incident, and may point to several runbooks.',
      },
      {
        question: 'Should runbooks include commands?',
        answer: 'Yes, the exact commands or console paths, with the expected result after each, so the reader can tell whether a step worked.',
      },
      {
        question: 'How do I keep runbooks up to date?',
        answer: 'Give each one an owner, review it after every use and every change to the service, and test it on a schedule.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['powershell-admin-builder', 'incident-response-playbooks', 'kb-article-builder'],
    articles: ['writing-knowledge-base-articles', 'toil-automation-roi', 'fair-oncall-rota'],
    walkthroughs: ['alert-on-call-postmortem', 'incident-lifecycle'],
    cheatsheets: ['common-ports', 'tls-versions-cipher-suites'],
    related: ['change-request', 'disaster-recovery-plan', 'service-handover'],
  },
  {
    slug: 'business-continuity-plan',
    inShort:
      'A business continuity plan (BCP) says how the business keeps its most important activities running when it loses people, premises, technology or a key supplier. It sets the order of priorities, the workarounds and who decides. This free Word template takes you from critical activities to invocation, communication and testing.',
    about: [
      'Write a BCP for each part of the organisation whose work cannot simply stop for a few days. Base it on a business impact analysis, so the critical activities and their tolerances are agreed with the people who own them, and keep it short enough to use in a crisis.',
      'The template covers scope, critical activities with their maximum tolerable disruption and recovery targets, the four loss scenarios (premises, people, technology and suppliers), roles and contacts, invocation, a response checklist, communication, return to normal, and testing.',
    ],
    faqs: [
      {
        question: 'What is the difference between business continuity and disaster recovery?',
        answer: 'Business continuity keeps the organisation’s critical activities going through any disruption. Disaster recovery is the technology part: restoring systems and data. A BCP usually refers to the DR plan for IT.',
      },
      {
        question: 'What is a maximum tolerable period of disruption?',
        answer: 'The longest an activity can be stopped before the harm to the organisation becomes unacceptable. Recovery targets are set well inside it.',
      },
      {
        question: 'Is there a standard for business continuity?',
        answer: 'ISO 22301 sets out requirements for a business continuity management system. This template follows the same ideas in a practical form but does not by itself make you certified.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['ha-dr-planner', 'raci-matrix-builder', 'incident-comms-builder'],
    articles: ['rpo-rto-disaster-recovery-strategy', 'major-incident-communication-templates'],
    walkthroughs: ['dr-failover-failback', 'backup-3-2-1-restore'],
    cheatsheets: [],
    related: ['disaster-recovery-plan', 'security-incident-response-plan', 'runbook'],
  },
  {
    slug: 'cutover-plan',
    inShort:
      'A cutover plan is the minute-by-minute script for a go-live: what is switched off, what is switched on, who does each step, when to stop and how to roll back. It turns a risky weekend into a rehearsed routine. This free Word template has readiness criteria, a runbook table with go/no-go points, rollback, communications and hypercare.',
    about: [
      'Use a cutover plan for any go-live where systems, data or integrations switch over in a fixed window: a new ERP, a data centre exit, a CRM replacement. Rehearse it at least once, record the real timings, and agree the go/no-go criteria before the day.',
      'The template covers an overview with the point of no return, readiness criteria with evidence, the team and bridge, an hour-by-hour runbook with marked decision points, the rollback plan, communications at each stage, and hypercare with exit criteria.',
    ],
    faqs: [
      {
        question: 'What is a go/no-go decision?',
        answer: 'A planned checkpoint where a named decision maker confirms the agreed criteria are met before the cutover carries on. If they are not, the plan says whether to wait, fix or roll back.',
      },
      {
        question: 'What is the point of no return?',
        answer: 'The step after which rolling back is no longer practical, usually once new data is being created in the new system. After it, problems are fixed forward.',
      },
      {
        question: 'What is hypercare?',
        answer: 'A short period after go-live with extra support, faster triage and daily check-ins, ending when agreed measures such as open high-priority issues are back to normal.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['migration-wave-planner', 'change-risk-assessment', 'raci-matrix-builder'],
    articles: ['cloud-migration-waves-7-rs', 'change-risk-assessment-cab'],
    walkthroughs: ['blue-green-vs-canary', 'change-advisory-board'],
    cheatsheets: [],
    related: ['migration-plan', 'change-request', 'test-plan'],
  },
  {
    slug: 'migration-plan',
    inShort:
      'A migration plan sets out how systems or data move from one platform to another: the inventory, the approach for each workload, the waves, data migration, testing, cutover and decommissioning. It keeps a long programme ordered and visible. This free Word template gives you each part with prompts and example rows.',
    about: [
      'Use a migration plan for a data centre exit, a move to the cloud, a platform upgrade or a consolidation. Start with a complete inventory confirmed by owners, group dependent workloads into waves, and prove the process with a low-risk pilot wave first.',
      'The template covers objectives and scope, the workload inventory with dependencies, the approach per workload (rehost, replatform, refactor, repurchase, retire or retain), waves with readiness, data migration and validation, testing, cutover and rollback, risks, decommissioning and sign-off by wave.',
    ],
    faqs: [
      {
        question: 'What are the 7 Rs of migration?',
        answer: 'Rehost, replatform, refactor, repurchase, relocate, retire and retain: the common options for each workload, from moving it as it is to switching it off.',
      },
      {
        question: 'How do I decide what goes in each wave?',
        answer: 'Keep workloads that talk to each other in the same wave, start with low-risk ones to prove the process, and avoid business peaks such as month end.',
      },
      {
        question: 'When can the old systems be switched off?',
        answer: 'After the business signs off the migrated workload, a period of running read-only has passed, and a final backup or archive has been taken.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['migration-wave-planner', 'cloud-vs-onprem-tco', 'vmware-exit-calculator'],
    articles: ['cloud-migration-waves-7-rs', 'vmware-exit-cost-comparison-hyper-v-proxmox', 'data-transfer-time-bandwidth-calculation'],
    walkthroughs: ['cloud-migration-7rs', 'strangler-fig-migration'],
    cheatsheets: ['subnetting-cidr'],
    related: ['cutover-plan', 'test-plan', 'service-handover'],
  },
  {
    slug: 'test-plan',
    inShort:
      'A test plan sets out how a change or project will be tested: what is in scope, which kinds of testing happen, the environments and data, the entry and exit criteria, how defects are handled and who signs off. It makes "is it ready?" a question with a clear answer. This free Word template covers each part with examples.',
    about: [
      'Write a test plan at the start of delivery and agree its exit criteria with the business owner before testing begins. Keep the individual test cases in your test management tool; the plan sets the approach, the rules and the responsibilities.',
      'The template covers scope, the approach by test level from unit to user acceptance, environments and test data (with a reminder about personal data), entry and exit criteria, defect severities and triage, the schedule, roles, risks and assumptions, and reporting and sign-off.',
    ],
    faqs: [
      {
        question: 'What are entry and exit criteria in testing?',
        answer: 'Entry criteria are what must be true before a test stage starts, such as a stable build. Exit criteria say when it is finished, such as a pass rate and no open severe defects.',
      },
      {
        question: 'Can I use production data for testing?',
        answer: 'Only with care. Mask or synthesise personal data where you can; if real data is truly needed, document why, get approval and protect the environment like production.',
      },
      {
        question: 'Who signs off user acceptance testing?',
        answer: 'The business owner or a named senior user, based on the agreed exit criteria and the test results, not the delivery team.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['nfr-builder', 'change-risk-assessment', 'synthetic-check-planner'],
    articles: ['writing-non-functional-requirements', 'synthetic-monitoring-guide'],
    walkthroughs: ['cicd-pipeline-stages', 'blue-green-vs-canary'],
    cheatsheets: [],
    related: ['cutover-plan', 'change-request', 'migration-plan'],
  },
  {
    slug: 'service-handover',
    inShort:
      'A service handover document gives the run team everything it needs to take over a service from a project: what the service is, the support model, documentation, monitoring, access, suppliers, known issues and the criteria for accepting it. It stops projects ending with a service nobody can support. This free Word template covers each item.',
    about: [
      'Start the handover document early in the project and agree the acceptance criteria with the receiving team then, not in the last week. Handover happens when the criteria are met and both sides sign, not just because the project end date has arrived.',
      'The template covers the service summary, the support model by line, the documentation set, monitoring and alert routing, access and accounts, backup and maintenance, suppliers and contracts, known issues with workarounds, acceptance criteria and sign-off.',
    ],
    faqs: [
      {
        question: 'What is early life support?',
        answer: 'A period after go-live where the project team stays involved and support is reinforced, before full handover to business-as-usual operations.',
      },
      {
        question: 'What should be in the handover pack?',
        answer: 'At least the design, runbooks, DR plan, monitoring and alert details, access model, supplier contacts and known issues, all reviewed by the receiving team.',
      },
      {
        question: 'Who accepts a service into operations?',
        answer: 'The service owner or head of the receiving team, against acceptance criteria agreed with the project in advance.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['service-catalogue-entry', 'sla-ola-builder', 'kb-article-builder'],
    articles: ['service-catalogue-entries', 'sla-ola-uc-explained', 'writing-knowledge-base-articles'],
    walkthroughs: ['incident-lifecycle', 'alert-on-call-postmortem'],
    cheatsheets: [],
    related: ['runbook', 'service-catalogue-entry', 'low-level-design'],
  },
  {
    slug: 'service-catalogue-entry',
    inShort:
      'A service catalogue entry describes one IT service the way its customers see it: what it does, who can have it, how to request it, what it costs, the support hours and service levels, and who owns it. This free Word template gives you a consistent entry you can repeat for every service.',
    about: [
      'Write an entry for every service people can request or rely on, in plain language, and publish them together as your catalogue. Keep the technical detail in the service design and link to it; the catalogue is for customers.',
      'The template covers the description and benefits, eligibility and approval, how to request it and fulfilment times, cost, support hours and service levels, user responsibilities, dependencies, and ownership with a review date.',
    ],
    faqs: [
      {
        question: 'What is a service catalogue?',
        answer: 'A list of the services IT provides, written for the people who use them, with what each does, how to get it and what support to expect.',
      },
      {
        question: 'What is the difference between a service catalogue and a CMDB?',
        answer: 'The catalogue describes services for customers. A configuration management database records the technical components behind them and how they connect.',
      },
      {
        question: 'How detailed should a catalogue entry be?',
        answer: 'A page or two. Enough for someone to decide whether they need the service and how to get it, without technical detail they do not need.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['service-catalogue-entry', 'sla-ola-builder', 'raci-matrix-builder'],
    articles: ['service-catalogue-entries', 'sla-ola-uc-explained'],
    walkthroughs: ['incident-lifecycle'],
    cheatsheets: [],
    related: ['service-handover', 'runbook', 'business-case'],
  },
  {
    slug: 'project-initiation-document',
    inShort:
      'A project initiation document (PID) records what a project has agreed to deliver and how: objectives, scope, deliverables, approach, roles, plan, budget, tolerances, risks and controls. It is the baseline the project is managed against. This free Word template follows the structure most project boards expect.',
    about: [
      'Write the PID with the sponsor and key stakeholders once the business case is approved, and get it signed before significant spend. Revisit it at each stage boundary or when a change pushes time, cost or scope beyond the agreed tolerances.',
      'The template covers background, objectives with measures, scope with assumptions and constraints, deliverables and who accepts them, the delivery approach, organisation and roles, milestones, budget, tolerances, risks, quality and acceptance, communication and approval.',
    ],
    faqs: [
      {
        question: 'What is a project initiation document?',
        answer: 'A document agreed at the start of a project that sets out what it will deliver, how, by when, for how much and who is responsible. It is common in PRINCE2 but useful for any method.',
      },
      {
        question: 'What are project tolerances?',
        answer: 'The amount time, cost or scope can vary before the project manager must escalate to the project board, such as plus or minus 10% on cost.',
      },
      {
        question: 'How is a PID different from a business case?',
        answer: 'The business case justifies why the investment is worth making. The PID describes how the project will deliver it and how it will be controlled.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['raid-log-generator', 'raci-matrix-builder', 'business-case-builder'],
    articles: ['raid-log-risk-register-guide', 'raci-matrix-guide', 'it-business-case-npv-payback-five-case-model'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['business-case', 'test-plan', 'migration-plan'],
  },
  {
    slug: 'business-case',
    inShort:
      'An IT business case sets out why an investment is worth making: the problem, the options including doing nothing, the costs and benefits over several years, the risks and a clear recommendation. It is what a budget holder or board approves. This free Word template walks through each part, with five-year cost tables and NPV and payback.',
    about: [
      'Write a business case for any investment that needs approval beyond a team budget: replacing a system, moving to the cloud, a new service. Keep it honest about the do-nothing option and the costs that will not go away, and have finance review the numbers before it is submitted.',
      'The template covers the executive summary with the decision requested, strategic context and drivers, objectives with baselines and targets, options, five-year costs and benefits with NPV and payback, the recommended option, risks, the commercial approach, delivery and benefits tracking, and approval.',
    ],
    faqs: [
      {
        question: 'Why include a do-nothing option?',
        answer: 'It shows the cost and risk of not acting, which is the baseline every other option is measured against. Doing nothing is rarely free.',
      },
      {
        question: 'What is NPV in a business case?',
        answer: 'Net present value adds up future costs and benefits after discounting them to today’s money, so options with different cash flows can be compared. A positive NPV means benefits outweigh costs.',
      },
      {
        question: 'What is the five case model?',
        answer: 'A structure used in UK public sector business cases with strategic, economic, commercial, financial and management cases. This template covers the same ground in a lighter form.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['business-case-builder', 'ai-roi-calculator', 'cloud-vs-onprem-tco'],
    articles: ['it-business-case-npv-payback-five-case-model', 'ai-copilot-roi-business-case', 'cloud-vs-on-premises-tco-comparison'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['project-initiation-document', 'rfp-vendor-evaluation', 'architecture-review-board-pack'],
  },
  {
    slug: 'rfp-vendor-evaluation',
    inShort:
      'A request for proposal (RFP) asks suppliers to explain how they would meet your requirements and at what cost, and a weighted evaluation compares their answers fairly. This free Word template has both: the RFP to send, with numbered requirements and a timetable, and an internal scoring matrix with weights and panel notes.',
    about: [
      'Use an RFP when you are choosing between several suppliers for something significant, such as a SaaS platform, a managed service or an implementation partner. Agree the criteria and weights before any responses arrive, so the scoring is fair and defensible.',
      'Part A is the RFP: introduction, background, numbered requirements marked Must, Should or Could, response format and timetable, and commercial terms. Part B is for your panel: evaluation criteria with weights, a scoring scale, a scoring matrix per supplier, and the outcome with approvals.',
    ],
    faqs: [
      {
        question: 'What is the difference between an RFI, an RFQ and an RFP?',
        answer: 'An RFI gathers information about what the market offers. An RFQ asks for prices for something precisely specified. An RFP asks suppliers to propose how they would meet your needs, and at what cost.',
      },
      {
        question: 'How should evaluation criteria be weighted?',
        answer: 'By what matters most to the outcome. Functional fit, cost and security often carry the most weight. Agree the weights before reading responses and make sure they add up to 100%.',
      },
      {
        question: 'Do I have to follow public procurement rules?',
        answer: 'If you are a public body, yes: check the rules that apply to you before issuing. Private organisations should still follow their own procurement policy.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['decision-matrix', 'vendor-security-questionnaire', 'ai-vendor-questionnaire'],
    articles: ['weighted-decision-matrix-guide', 'vendor-security-assessment-questionnaire', 'it-contract-renewals'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['business-case', 'vendor-selection-outcome', 'project-initiation-document'],
  },
  {
    slug: 'dpia',
    inShort:
      'A data protection impact assessment (DPIA) identifies and reduces the risks to people from processing their personal data. Under UK GDPR it is required before processing that is likely to result in a high risk. This free Word template follows the structure the ICO describes, from the processing and its necessity to risks, measures and sign-off.',
    about: [
      'Start a DPIA early in the design of any project that uses personal data in a new or risky way, such as monitoring, large-scale special category data or new technology like AI. Involve your data protection officer, and finish it before processing starts.',
      'The template covers the need for a DPIA, the nature, scope, context and purposes of the processing, consultation, necessity and proportionality, risks to individuals with likelihood and severity, measures to reduce each risk, and sign-off including DPO advice and the residual risk decision.',
    ],
    faqs: [
      {
        question: 'When is a DPIA required?',
        answer: 'When processing is likely to result in a high risk to individuals, for example systematic monitoring, large-scale special category data, or innovative technology. The ICO publishes a list of processing that always needs one.',
      },
      {
        question: 'What happens if high risk remains after the measures?',
        answer: 'You must consult the ICO before starting the processing. In practice, most DPIAs reduce the residual risk to an acceptable level through design changes.',
      },
      {
        question: 'Is this template legal advice?',
        answer: 'No. It follows the structure in UK GDPR and ICO guidance to help you organise the assessment. Your DPO or legal adviser should review it.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['dpia-screening', 'data-retention-planner', 'local-pii-detector'],
    studios: ['redact-documents', 'remove-document-metadata'],
    articles: ['do-i-need-a-dpia', 'uk-data-retention-schedule', 'finding-personal-data-in-text'],
    walkthroughs: ['gdpr-subject-access-request', 'sensitivity-labels-dlp'],
    cheatsheets: [],
    related: ['security-incident-response-plan', 'acceptable-use-policy', 'solution-architecture-document'],
  },
  {
    slug: 'security-incident-response-plan',
    inShort:
      'A security incident response plan sets out how your organisation detects, contains and recovers from security incidents: severity levels, the response team, each phase of the response, evidence handling and who must be told, by when. This free Word template is ready to adapt before you need it.',
    about: [
      'Agree the plan in calm conditions and test it with a tabletop exercise at least once a year. Keep a copy that does not depend on the systems an attacker might take down, and link it to playbooks for the incidents you are most likely to face.',
      'The template covers scope, severity levels with examples, the response team and external partners, the phases from preparation through detection, containment, eradication and recovery to lessons learned, evidence and logging, notification duties including the ICO’s 72 hours, communication, and playbook links.',
    ],
    faqs: [
      {
        question: 'How quickly must a personal data breach be reported to the ICO?',
        answer: 'Within 72 hours of becoming aware of it, if it is likely to result in a risk to people’s rights and freedoms. If the risk to them is high, you must also tell the people affected without undue delay.',
      },
      {
        question: 'What is the difference between a plan and a playbook?',
        answer: 'The plan sets roles, severity, phases and obligations for any incident. A playbook gives the specific steps for one kind of incident, such as ransomware or a compromised account.',
      },
      {
        question: 'What frameworks is the plan based on?',
        answer: 'The phases follow NIST SP 800-61 and NCSC incident management guidance, simplified for organisations without a dedicated security team.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['incident-response-playbooks', 'phishing-triage-checklist', 'incident-comms-builder'],
    studios: ['redact-documents', 'remove-document-metadata'],
    articles: ['incident-response-first-hour-m365-phishing-ransomware', 'phishing-triage-process', 'major-incident-communication-templates'],
    walkthroughs: ['ransomware-kill-chain', 'edr-detect-contain-remediate', 'siem-soar-pipeline'],
    cheatsheets: ['kerberos-ntlm'],
    related: ['post-incident-review', 'business-continuity-plan', 'disaster-recovery-plan'],
  },
  {
    slug: 'acceptable-use-policy',
    inShort:
      'An acceptable use policy (AUP) tells people what they may and may not do with company IT: devices, accounts, email, the internet, data, AI tools and reporting problems. This free Word template is written in plain language with example rules you can adapt to your organisation.',
    about: [
      'Give the AUP to everyone who uses company IT, including contractors, and ask them to confirm they have read it. Keep the rules short and realistic, match them to what your systems actually enforce, and review it whenever you introduce a new kind of tool.',
      'The template covers purpose and scope, devices, accounts and passwords, email, messaging and meetings, internet use, handling information by classification, AI tools, monitoring, reporting problems, breaches of the policy, and an acknowledgement table.',
    ],
    faqs: [
      {
        question: 'Who should an acceptable use policy apply to?',
        answer: 'Everyone given access to company IT: employees, contractors, temporary staff and visitors, on company or personal devices used for work.',
      },
      {
        question: 'Can we monitor staff use of IT?',
        answer: 'Within limits. Monitoring must be lawful, necessary and proportionate, and people should be told what is monitored and why. Check with HR and your data protection officer.',
      },
      {
        question: 'Should the AUP cover AI tools?',
        answer: 'Yes. Say which AI tools are approved and that confidential or personal data must not go into public services. A separate AI policy can give more detail.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['security-policy-generator', 'ai-acceptable-use-policy', 'password-policy-checker'],
    articles: ['it-security-policies-cyber-essentials-iso-27001', 'ai-acceptable-use-policy-guide', 'password-policy-nist-ncsc-2026'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['password-authentication-policy', 'security-incident-response-plan', 'dpia'],
  },
  {
    slug: 'password-authentication-policy',
    inShort:
      'A password and authentication policy sets the rules for passwords, multi-factor authentication, admin and service accounts, resets and lockout. Current NCSC and NIST guidance favours long passwords, no forced expiry, banned-password checks and MFA. This free Word template puts those rules in a form you can adopt.',
    about: [
      'Use this to replace an older policy built on complexity rules and 90-day changes, which push people towards predictable passwords. Check each value against what your identity platform can enforce and against any contract or regulatory requirement you have.',
      'The template covers scope, password rules (length, no composition rules, banned passwords, no routine expiry, paste allowed), MFA by user type with phishing-resistant MFA for admins, password managers, privileged and emergency accounts, service accounts, lockout and throttling, resets and recovery, and exceptions.',
    ],
    faqs: [
      {
        question: 'Should passwords expire every 90 days?',
        answer: 'No. NCSC and NIST both advise against routine expiry, because people make small predictable changes. Change a password when there is evidence or suspicion of compromise.',
      },
      {
        question: 'How long should a password be?',
        answer: 'NIST SP 800-63B rev 4 sets at least 15 characters when a password is the only factor and at least 8 when used with MFA, and says to allow at least 64. Many organisations choose 12 or more with MFA.',
      },
      {
        question: 'What is phishing-resistant MFA?',
        answer: 'Methods that cannot be relayed by a fake sign-in page, such as passkeys, FIDO2 security keys, Windows Hello for Business and certificate-based authentication.',
      },
      COMMON.licence,
      COMMON.rebrand('Word'),
      COMMON.fonts,
      COMMON.google('Docs'),
      COMMON.template('dotx'),
    ],
    tools: ['password-policy-checker', 'password-key-generator', 'conditional-access-planner'],
    articles: ['password-policy-nist-ncsc-2026', 'password-passphrase-api-key-strength-entropy', 'least-privilege-entra-admin-roles'],
    walkthroughs: ['passkeys-webauthn', 'mfa-number-matching', 'aitm-phishing-token-theft'],
    cheatsheets: ['kerberos-ntlm'],
    related: ['acceptable-use-policy', 'security-incident-response-plan', 'dpia'],
  },
  {
    slug: 'it-strategy-roadmap',
    inShort:
      'An IT strategy deck explains where the organisation is going, what IT must make possible, where IT is today, the priorities, the roadmap, the investment and how progress will be measured. This free PowerPoint template gives you that story slide by slide.',
    about: [
      'Use it to present a three-to-five-year IT strategy to an executive team or board, or to refresh one. Start from the business strategy rather than technology, keep to a handful of priorities, and finish with the decision you need.',
      'The deck runs from ambition and business needs through strengths and gaps, priorities with measures, a roadmap, an investment chart split into change and run, risks and a progress scorecard. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'How long should an IT strategy deck be?',
        answer: 'Ten to fifteen slides for the main story, with detail in an appendix. Directors remember the ambition, the priorities and the ask.',
      },
      {
        question: 'How many strategic priorities should there be?',
        answer: 'Three to five. More than that and none of them feels like a priority.',
      },
      {
        question: 'How do I show progress on the strategy later?',
        answer: 'Reuse the measures slide as the scorecard in a quarterly IT update, with the same measures each time.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['it-strategy-on-a-page', 'it-budget-planner', 'business-case-builder'],
    articles: ['it-strategy-on-a-page', 'it-budget-run-change-capex-opex'],
    walkthroughs: ['togaf-phase-a', 'baseline-to-target-architecture'],
    cheatsheets: ['togaf-adm'],
    related: ['quarterly-it-update', 'business-case-pitch', 'architecture-principles'],
  },
  {
    slug: 'project-status-report',
    inShort:
      'A project status report tells a steering committee where a project stands: overall RAG status, progress against milestones, budget, risks and issues, and the decisions it needs. This free PowerPoint template is built to be updated every reporting period with the same structure.',
    about: [
      'Use it for fortnightly or monthly steering committee meetings. Lead with the overall status and the headline, explain any amber or red, and be specific about the decisions you need; a clear ask is the fastest route through the meeting.',
      'The deck covers overall status, status by area, milestones, progress this period and next, a budget chart with actuals and forecast, top risks and issues, decisions needed and next steps. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What does RAG status mean?',
        answer: 'Red, amber, green. Green is on track, amber is at risk but with a recovery plan, and red is off track and needs help or a decision. Define it once and use it consistently.',
      },
      {
        question: 'What should go in a steering committee report?',
        answer: 'The overall position, what changed since last time, the risks and issues the committee should know about, and the decisions you need from them.',
      },
      {
        question: 'How do I avoid long status meetings?',
        answer: 'Send the deck before the meeting, lead with the headline and the decisions needed, and only walk through slides where something has changed.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['raid-log-generator', 'raci-matrix-builder', 'decision-matrix'],
    articles: ['raid-log-risk-register-guide', 'raci-matrix-guide'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['project-kick-off', 'project-initiation-document', 'business-case-pitch'],
  },
  {
    slug: 'executive-incident-briefing',
    inShort:
      'An executive incident briefing tells senior leaders what they need during or after a major incident: what happened, the impact, what is being done, the customer and regulatory position, the decisions needed and when the next update will come. This free PowerPoint template keeps it short and clear.',
    about: [
      'Use it for briefings during a severity 1 incident and for the first summary afterwards. Executives need impact in business terms, confidence that the incident is under control, and a clear ask; keep the technical detail for the response team.',
      'The deck covers a summary, impact, a timeline, actions under way, communications and regulatory obligations including the 72-hour ICO duty for personal data breaches, decisions needed, and the time of the next update. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What should executives be told during an incident?',
        answer: 'The business impact, what is being done and by whom, when it is expected to be resolved, any legal or regulatory obligations, and what decisions or help are needed from them.',
      },
      {
        question: 'How often should executives be updated?',
        answer: 'At a time you commit to, often hourly during a severe incident, even if there is nothing new to report.',
      },
      {
        question: 'Should we speculate about the cause?',
        answer: 'No. Say what is known and what is not. The cause is confirmed later in the post-incident review.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['incident-comms-builder', 'incident-priority-matrix', 'incident-response-playbooks'],
    articles: ['major-incident-communication-templates', 'incident-response-first-hour-m365-phishing-ransomware', 'incident-priority-matrix-impact-urgency'],
    walkthroughs: ['incident-lifecycle'],
    cheatsheets: [],
    related: ['post-mortem-readout', 'post-incident-review', 'security-incident-response-plan'],
  },
  {
    slug: 'business-case-pitch',
    inShort:
      'A business case pitch presents an investment to the people who approve it: the problem, the cost of doing nothing, the options, the recommendation, costs and benefits, risks, the plan and the decision you are asking for. This free PowerPoint template follows that order.',
    about: [
      'Use it alongside a written business case when you present to an investment board, executive team or budget holder. Lead with the ask, make the cost of the problem concrete, and always show the do-nothing option.',
      'The deck covers the decision requested, the problem, a headline number for the cost of doing nothing, options, a net benefit chart with payback and NPV, risks, the plan and a closing ask. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What is the difference between the business case document and the pitch?',
        answer: 'The document holds the full analysis and numbers. The pitch tells the story in ten slides for the meeting and points to the document for detail.',
      },
      {
        question: 'Should the pitch start with the recommendation?',
        answer: 'Yes. Decision makers listen better when they know from the start what they are being asked to approve.',
      },
      {
        question: 'Which numbers should appear in the pitch?',
        answer: 'A few: total cost, the cost of doing nothing, payback and NPV. Agree them with finance first.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['business-case-builder', 'ai-roi-calculator', 'cloud-vs-onprem-tco'],
    articles: ['it-business-case-npv-payback-five-case-model', 'ai-copilot-roi-business-case'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['business-case', 'it-strategy-roadmap', 'vendor-selection-outcome'],
  },
  {
    slug: 'project-kick-off',
    inShort:
      'A project kick-off deck gets a new team and its stakeholders aligned: why the project exists, what success looks like, the scope, how the team will work, who does what, the plan, the risks and the first steps. This free PowerPoint template follows that order.',
    about: [
      'Use it for the first meeting of a project with the team, the sponsor and key stakeholders. Have the sponsor explain the why, be explicit about what is out of scope, and leave the meeting with named actions.',
      'The deck covers why the project exists, objectives and measures, scope, roles and responsibilities, ways of working, a plan, key risks and first steps. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'Who should attend a project kick-off?',
        answer: 'The sponsor, the project team, business leads, key suppliers and anyone whose work will change. A short one for the core team can follow.',
      },
      {
        question: 'How long should a kick-off meeting be?',
        answer: 'About an hour for most projects, with time for questions. Longer workshops on requirements or design can follow.',
      },
      {
        question: 'What should come out of a kick-off?',
        answer: 'Shared understanding of the goal and scope, agreed ways of working, named owners and a list of first actions.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['raci-matrix-builder', 'raid-log-generator', 'decision-matrix'],
    articles: ['raci-matrix-guide', 'raid-log-risk-register-guide'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['project-initiation-document', 'project-status-report', 'test-plan'],
  },
  {
    slug: 'quarterly-it-update',
    inShort:
      'A quarterly IT update reports to leadership on how IT is performing: headline KPIs, service performance, security, the project portfolio, spend against budget, highlights and next quarter’s priorities. This free PowerPoint template keeps the same structure every quarter so trends are easy to see.',
    about: [
      'Use it for quarterly reports to an executive team or board. Keep the same measures each quarter, lead with a one-line summary, and end with the priorities and any decisions or support you need.',
      'The deck covers the quarter in one line, a KPI table with trends, a service performance chart, security posture and events, the project portfolio, spend against budget, highlights and next quarter. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'Which KPIs should an IT update include?',
        answer: 'A few that leadership cares about: availability of key services, major incidents, service desk performance, user satisfaction, security measures and spend against budget.',
      },
      {
        question: 'How do I show trends?',
        answer: 'Keep the same measures every quarter and show last quarter beside this one, with a trend arrow.',
      },
      {
        question: 'How is this different from the IT strategy deck?',
        answer: 'The strategy sets direction for several years. The quarterly update reports progress against it and on day-to-day services.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['golden-signals-dashboard', 'it-budget-planner', 'slo-error-budget'],
    articles: ['golden-signals-monitoring', 'it-budget-run-change-capex-opex'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['it-strategy-roadmap', 'security-posture-report', 'project-status-report'],
  },
  {
    slug: 'vendor-selection-outcome',
    inShort:
      'A vendor selection outcome deck presents the result of choosing a supplier: what was needed, how the selection ran, the weighted scores, why the recommended supplier won, the commercials, the risks and the next steps. This free PowerPoint template makes the decision easy to approve and defend.',
    about: [
      'Use it after an RFP or competitive selection to get approval to award the contract. Lead with the recommendation, show the weights and scores so the reasoning is visible, and be balanced about the winner’s weak points.',
      'The deck covers the recommendation, the need, the process timeline, evaluation results by weighted criterion, strengths and watch points, commercials and next steps. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'How do I show that a supplier selection was fair?',
        answer: 'Show the process, the criteria and weights agreed before responses arrived, the scores, and how the panel moderated them.',
      },
      {
        question: 'Should I show the losing suppliers’ scores?',
        answer: 'Inside the organisation, yes, so the decision is understood. Do not share one supplier’s scores or pricing with another.',
      },
      {
        question: 'What should happen after approval?',
        answer: 'Contract negotiation and signature, then notifying unsuccessful suppliers and agreeing a mobilisation plan.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['decision-matrix', 'vendor-security-questionnaire', 'raci-matrix-builder'],
    articles: ['weighted-decision-matrix-guide', 'vendor-security-assessment-questionnaire', 'it-contract-renewals'],
    walkthroughs: [],
    cheatsheets: [],
    related: ['rfp-vendor-evaluation', 'business-case-pitch', 'project-kick-off'],
  },
  {
    slug: 'cloud-migration-plan',
    inShort:
      'A cloud migration plan deck presents how an organisation will move its workloads to the cloud: why, how big the estate is, the target landing zone, the approach per workload, the waves, the cost during migration, risks, governance and the decisions needed. This free PowerPoint template covers each part.',
    about: [
      'Use it to get approval for a cloud migration programme or to brief stakeholders on its plan. Be honest about double-running costs and dependencies, and show that the landing zone comes before the first workload.',
      'The deck covers drivers, the size of the estate, a landing zone frame, approach per workload using the Rs, waves, a run-cost chart across the migration, risks, governance and decisions needed. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What is a landing zone?',
        answer: 'The foundation in the cloud that workloads move into: the account or subscription structure, network, identity, security, logging and policies.',
      },
      {
        question: 'Why do costs rise during a migration?',
        answer: 'You pay for the old datacentre and the new cloud at the same time until the exit is complete. Plan and budget for this double running.',
      },
      {
        question: 'How are migration waves chosen?',
        answer: 'By grouping workloads that depend on each other, starting with low-risk ones to prove the process, and avoiding business peaks.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['migration-wave-planner', 'cloud-vs-onprem-tco', 'reservation-breakeven'],
    articles: ['cloud-migration-waves-7-rs', 'cloud-vs-on-premises-tco-comparison', 'reserved-instances-savings-plans-breakeven'],
    walkthroughs: ['cloud-migration-7rs', 'cloud-landing-zones-compared', 'azure-landing-zone'],
    cheatsheets: [],
    related: ['migration-plan', 'cutover-plan', 'business-case-pitch'],
  },
  {
    slug: 'security-posture-report',
    inShort:
      'A security posture report tells a board how exposed the organisation is to cyber risk and what is being done about it: the overall position, key measures, incidents, top risks, progress on the improvement plan, compliance and the decisions needed. This free PowerPoint template is written for directors, not specialists.',
    about: [
      'Use it for regular board or audit committee reports on cyber security. Lead with an overall position and trend, keep the measures few and linked to risk, be open about incidents, and finish with the decisions or support you need.',
      'The deck covers the overall position, key measures with targets, incidents and lessons, top risks linked to the risk register, an improvement plan progress chart, compliance status and decisions needed. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'Which security measures should a board see?',
        answer: 'A few that reflect real risk, such as patching speed, MFA coverage, phishing results, backup testing and incident numbers, with targets and trends.',
      },
      {
        question: 'How often should the board get a security report?',
        answer: 'Quarterly is common, with an immediate briefing for serious incidents.',
      },
      {
        question: 'Should the report mention incidents?',
        answer: 'Yes. Boards need to know what happened and what was learned, and openness builds trust.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['cvss-calculator', 'compliance-readiness-mapper', 'vendor-security-questionnaire'],
    articles: ['cyber-essentials-iso-27001-soc2-gap-analysis', 'cvss-4-vs-3-1-vulnerability-scoring', 'it-security-policies-cyber-essentials-iso-27001'],
    walkthroughs: ['vulnerability-management-lifecycle', 'ransomware-kill-chain'],
    cheatsheets: [],
    related: ['security-incident-response-plan', 'quarterly-it-update', 'executive-incident-briefing'],
  },
  {
    slug: 'tech-radar',
    inShort:
      'A tech radar shows which technologies, tools and techniques an organisation recommends, in four rings from adopt to hold, and why each one sits where it does. This free PowerPoint template gives you the reading guide, a radar frame and a table per quadrant for the blips and their moves.',
    about: [
      'Use a tech radar to guide teams’ technology choices without a review for every decision. Publish a new edition regularly, explain every move between rings, and invite teams to propose changes.',
      'The deck covers how to read the radar, a radar frame with four rings and quadrants, tables for platforms, tools, techniques, and languages and frameworks with the ring, reason and movement for each blip, and how to propose a change. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What do the rings in a tech radar mean?',
        answer: 'Adopt means use it by default; trial means use it on a real project with support; assess means explore it; hold means don’t start new work with it.',
      },
      {
        question: 'How often should a tech radar be updated?',
        answer: 'Twice a year is common, with each edition showing what moved and why.',
      },
      {
        question: 'Who decides what goes on the radar?',
        answer: 'Usually an architecture group or community of practice, with proposals from delivery teams.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['decision-matrix', 'adr-generator', 'architecture-principles'],
    articles: ['architecture-decision-records-guide', 'writing-architecture-principles', 'managing-technical-debt'],
    walkthroughs: [],
    cheatsheets: ['c4-model'],
    related: ['architecture-principles', 'architecture-review-board-pack', 'it-strategy-roadmap'],
  },
  {
    slug: 'post-mortem-readout',
    inShort:
      'A post-mortem readout presents the findings of a post-incident review: what happened, the impact, the timeline, the root cause and contributing factors, what went well and badly, and the actions that will follow. This free PowerPoint template keeps the readout blameless and focused on learning.',
    about: [
      'Use it to share the results of a post-incident review with stakeholders, leadership or the wider engineering team, ideally within two weeks of the incident. Keep it about systems and decisions, not individuals, and make sure every action has an owner and a date.',
      'The deck covers a summary, impact, timeline, root cause with contributing factors and five whys, what went well and what did not, actions with owners and tickets, and how progress will be tracked. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What is the difference between the post-incident review and the readout?',
        answer: 'The review document records the full analysis. The readout presents its key findings and actions to a wider audience.',
      },
      {
        question: 'How do I keep a readout blameless?',
        answer: 'Describe what happened and why each decision made sense at the time, focus on systems and processes, and avoid naming individuals as causes.',
      },
      {
        question: 'How many actions should a readout have?',
        answer: 'A few high-value actions that change systems or processes, each with an owner, a date and a ticket.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['postmortem-generator', 'root-cause-worksheet', 'incident-comms-builder'],
    articles: ['blameless-postmortem-template', 'root-cause-analysis-5-whys-fishbone'],
    walkthroughs: ['alert-on-call-postmortem', 'incident-lifecycle'],
    cheatsheets: [],
    related: ['post-incident-review', 'executive-incident-briefing', 'change-request'],
  },
  {
    slug: 'it-onboarding',
    inShort:
      'A new starter IT onboarding deck welcomes people and gets them working safely: their accounts and devices, signing in with MFA, where files live, how to get help, staying secure and a first-week checklist. This free PowerPoint template is friendly, short and easy to adapt.',
    about: [
      'Use it in induction sessions or send it to new starters before day one. Replace the examples with your own systems and links, keep it positive, and make the first-week checklist something people can actually tick off.',
      'The deck covers accounts and devices, signing in safely with MFA, where files live, getting help with urgent contacts, staying secure, and a first-week checklist. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What should IT onboarding cover?',
        answer: 'Accounts and devices, MFA setup, where to store files, how to get help, the main security habits and the policies people must read.',
      },
      {
        question: 'When should new starters see this?',
        answer: 'Before or on their first day, ideally with MFA set up in the first hour.',
      },
      {
        question: 'Should onboarding include security training?',
        answer: 'Briefly, then point to the full training. The most useful habits are reporting suspicious emails, locking screens and using approved tools.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['jml-access-checklist', 'm365-license-matrix', 'intune-compliance-baseline'],
    articles: ['joiners-movers-leavers-process', 'windows-11-readiness-and-autopilot', 'password-policy-nist-ncsc-2026'],
    walkthroughs: ['mfa-number-matching', 'intune-compliance-conditional-access'],
    cheatsheets: [],
    related: ['acceptable-use-policy', 'password-authentication-policy', 'service-catalogue-entry'],
  },
  {
    slug: 'architecture-principles',
    inShort:
      'An architecture principles deck publishes the principles that guide technology decisions: why they exist, each principle with its statement, rationale and implications, how they are applied and how exceptions work. This free PowerPoint template has one slide per principle.',
    about: [
      'Use it to launch or refresh a set of architecture principles, or as the reference slides for a review board. Generate a first draft with our Architecture Principles tool, then put each principle on its own slide with its statement, rationale and implications.',
      'The deck covers why principles matter, an at-a-glance table, a section per category, one slide per principle with its implications in a sidebar, how principles are applied, and how exceptions are requested and approved. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'What makes a good architecture principle?',
        answer: 'A short statement, a rationale specific to your organisation, and implications that say what teams must actually do differently.',
      },
      {
        question: 'How many architecture principles should we have?',
        answer: 'Ten to fifteen. Too many and they are ignored; too few and they cannot guide real decisions.',
      },
      {
        question: 'Can I generate the principles first?',
        answer: 'Yes. The Architecture Principles tool on techieshelp.com drafts a set from a curated library, which you can then refine and paste into this deck.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['architecture-principles', 'adr-generator', 'well-architected-checklist'],
    articles: ['architecture-governance-framework', 'writing-architecture-principles', 'architecture-decision-records-guide'],
    walkthroughs: ['motivation-chain', 'arb-decision-flow'],
    cheatsheets: ['togaf-adm'],
    related: ['architecture-review-board-pack', 'tech-radar', 'solution-architecture-document'],
  },
  {
    slug: 'archimate-c4-diagram-kit',
    inShort:
      'The ArchiMate and C4 diagram kit gives you ready-made slide frames for architecture diagrams: C4 context, container and component levels, ArchiMate layered and application cooperation views, a legend and editable line icons. This free PowerPoint template helps you present diagrams consistently.',
    about: [
      'Use the kit when you need architecture diagrams in a deck: draw them with PowerPoint shapes on the frames, or paste them from your modelling tool. Keep one level of detail per slide and always include a legend when sharing outside the architecture team.',
      'The deck covers a C4 section with system context, container and component frames, an ArchiMate section with layered and application cooperation views, a legend slide and a toolkit of editable line icons. It contains frames and guidance only, not third-party stencils. It is built on the same fourteen named layouts as all our decks, with real placeholders, native charts you can edit with Edit Data, and speaker notes on every slide saying what the audience will look for.',
    ],
    faqs: [
      {
        question: 'Should I use ArchiMate or C4?',
        answer: 'C4 is simpler and suits software and delivery teams. ArchiMate covers business, application and technology layers and suits enterprise and cross-domain views. Many organisations use both.',
      },
      {
        question: 'Does the kit include ArchiMate symbols?',
        answer: 'It provides frames and guidance. For the notation, use the free ArchiMate and C4 cheat sheets, or our Architecture Diagram Generator, which draws both notations.',
      },
      {
        question: 'How much should one diagram show?',
        answer: 'About ten to twenty elements at one level of detail. Split larger diagrams by level or by domain.',
      },
      COMMON.licence,
      COMMON.rebrand('PowerPoint'),
      COMMON.fonts,
      COMMON.google('Slides'),
      COMMON.template('potx'),
    ],
    tools: ['architecture-diagram-generator', 'hld-generator', 'architecture-principles'],
    articles: ['c4-vs-archimate-architecture-diagrams', 'high-level-design-document-template'],
    walkthroughs: ['archimate-in-5-minutes', 'c4-in-5-minutes', 'c4-zoom'],
    cheatsheets: ['archimate-notation', 'c4-model'],
    related: ['architecture-review-board-pack', 'high-level-design', 'solution-architecture-document'],
  },
]

export const getTemplatePage = (slug: string) => TEMPLATE_PAGES.find((p) => p.slug === slug) ?? null
