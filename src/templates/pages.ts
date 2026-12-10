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
    inShort:
      'An architecture decision record (ADR) captures one significant decision: the context, the options considered, what was decided and the consequences. A set of ADRs becomes the memory of why a system is the way it is. This free Word template gives you a one-decision record and a decision log.',
    about: [
      'Write an ADR when a decision is hard to reverse, affects several teams, or will puzzle someone later: choosing a database, an integration pattern, a hosting model. Write it when the decision is made, keep it short, and never rewrite an accepted one; supersede it instead.',
      'The template has sections for context, decision drivers, options with pros and cons, the decision stated in one sentence, positive and negative consequences, compliance and review, related decisions, and a decision log table to index the set.',
    ],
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
]

export const getTemplatePage = (slug: string) => TEMPLATE_PAGES.find((p) => p.slug === slug) ?? null
