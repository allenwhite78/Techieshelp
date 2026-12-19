import type { FrameworkNode, FrameworkRef, RefLinks } from '../engine/types'

/**
 * Reference R3a: NIST Cybersecurity Framework 2.0 (claude/build-handoff-reference-guides.md §R3). Written by build
 * chat 2. Every Function, Category and Subcategory of the CSF 2.0 Core (NIST CSWP 29, 26 Feb 2024), each in our own
 * plain words, with links to Techies Help content that helps meet it. NIST publications are US government works;
 * the links are our own mapping, not NIST's, and the page says so. Checked 16 Dec 2026.
 */

const CHECKED = '2026-12-16'
const OWNER = 'https://csrc.nist.gov/projects/cybersecurity-framework/filters#/csf/filters'

const SOURCES = {
  csf: { title: 'The NIST Cybersecurity Framework (CSF) 2.0, NIST CSWP 29, 26 February 2024', url: 'https://nvlpubs.nist.gov/nistpubs/CSWP/NIST.CSWP.29.pdf' },
  home: { title: 'NIST Cybersecurity Framework (nist.gov)', url: 'https://www.nist.gov/cyberframework' },
  tool: { title: 'CSF 2.0 Reference Tool (NIST CSRC)', url: OWNER },
  faq: { title: 'Cybersecurity Framework FAQs: changes from CSF 1.1 to 2.0 (NIST)', url: 'https://www.nist.gov/cyberframework/faqs' },
}

/** A subcategory: code like 'GV.OC-01'. */
const sub = (code: string, summary: string, links?: RefLinks): FrameworkNode => ({
  id: code.toLowerCase().replace('.', '-'),
  code,
  name: code,
  summary,
  src: ['csf'],
  ...(links ? { links } : {}),
})
const cat = (code: string, name: string, summary: string, children: FrameworkNode[], links?: RefLinks): FrameworkNode => ({
  id: code.toLowerCase().replace('.', '-'),
  code,
  name,
  summary,
  src: ['csf'],
  ownerUrl: OWNER,
  ...(links ? { links } : {}),
  children,
})
const fn = (code: string, name: string, summary: string, children: FrameworkNode[]): FrameworkNode => ({
  id: code.toLowerCase(),
  code,
  name,
  summary,
  src: ['csf'],
  ownerUrl: OWNER,
  children,
})

const BACKUP_GUIDES = ['aws-backup-plan-vault-lock', 'aws-s3-object-lock-immutable-backups', 'azure-backup-vms', 'proxmox-backup-server', 'postgresql-ubuntu-automated-backups']

const NODES: FrameworkNode[] = [
  fn('GV', 'Govern', 'Set and watch over the organisation’s cybersecurity risk strategy, expectations and policy. New in CSF 2.0, and it informs the other five Functions.', [
    cat('GV.OC', 'Organizational Context', 'Understand the mission, stakeholders and legal duties that shape your cyber risk decisions.', [
      sub('GV.OC-01', 'The mission is understood and steers how cyber risk is managed.'),
      sub('GV.OC-02', 'You know what internal and external stakeholders need and expect.'),
      sub('GV.OC-03', 'Legal, regulatory and contractual cyber requirements, including privacy, are understood and managed.', { tools: ['compliance-readiness-mapper', 'dpia-screening'] }),
      sub('GV.OC-04', 'The objectives and services others rely on from you are understood and communicated.', { tools: ['sla-ola-builder', 'service-catalogue-entry'] }),
      sub('GV.OC-05', 'The outside outcomes and services you depend on are understood and communicated.'),
    ]),
    cat('GV.RM', 'Risk Management Strategy', 'Agree priorities, risk appetite and assumptions, and use them for operational risk decisions.', [
      sub('GV.RM-01', 'Risk management objectives are set and agreed by stakeholders.'),
      sub('GV.RM-02', 'Risk appetite and tolerance statements are set, shared and kept up to date.'),
      sub('GV.RM-03', 'Cyber risk is part of enterprise risk management.'),
      sub('GV.RM-04', 'Strategic direction for risk responses (accept, mitigate, transfer, avoid) is set and shared.'),
      sub('GV.RM-05', 'There are clear lines for reporting cyber risks across the organisation, including risks from suppliers.'),
      sub('GV.RM-06', 'Cyber risks are calculated, recorded, ranked and shared in one standard way.', { tools: ['cvss-calculator', 'raid-log-generator'] }),
      sub('GV.RM-07', 'Strategic opportunities (positive risks) are described and discussed too.'),
    ]),
    cat('GV.RR', 'Roles, Responsibilities, and Authorities', 'Make cyber roles, accountability and authority clear and give them resources.', [
      sub('GV.RR-01', 'Leaders own cyber risk and build a culture that’s aware of it.'),
      sub('GV.RR-02', 'Cyber roles, responsibilities and authorities are set, shared, understood and enforced.', { tools: ['raci-matrix-builder'] }),
      sub('GV.RR-03', 'Enough resources go to the cyber risk strategy, roles and policies.', { tools: ['it-budget-planner'] }),
      sub('GV.RR-04', 'Cybersecurity is part of HR practices, from hiring to leaving.', { tools: ['jml-access-checklist'] }),
    ]),
    cat('GV.PO', 'Policy', 'Set, communicate and enforce cybersecurity policy.', [
      sub('GV.PO-01', 'A cyber risk policy is set from your context, strategy and priorities, then shared and enforced.', { tools: ['security-policy-generator', 'ai-acceptable-use-policy'] }),
      sub('GV.PO-02', 'The policy is reviewed and updated as requirements, threats and technology change.', { tools: ['security-policy-generator'] }),
    ]),
    cat('GV.OV', 'Oversight', 'Use the results of risk management to adjust the strategy.', [
      sub('GV.OV-01', 'Strategy outcomes are reviewed to inform and adjust direction.'),
      sub('GV.OV-02', 'The strategy is reviewed so it keeps covering requirements and risks.'),
      sub('GV.OV-03', 'Cyber risk management performance is measured and adjusted where needed.'),
    ]),
    cat('GV.SC', 'Cybersecurity Supply Chain Risk Management', 'Run a process to find, assess and manage the cyber risks that come from suppliers.', [
      sub('GV.SC-01', 'A supply chain risk programme, strategy and policies are set and agreed.'),
      sub('GV.SC-02', 'Cyber roles for suppliers, customers and partners are set and coordinated.'),
      sub('GV.SC-03', 'Supply chain risk is part of wider cyber and enterprise risk management.'),
      sub('GV.SC-04', 'You know your suppliers and rank them by how critical they are.', { tools: ['contract-renewal-calendar'] }),
      sub('GV.SC-05', 'Cyber requirements are written into contracts and agreements with suppliers.', { tools: ['vendor-security-questionnaire'] }),
      sub('GV.SC-06', 'Due diligence is done before a supplier relationship starts.', { tools: ['vendor-security-questionnaire', 'ai-vendor-questionnaire'] }),
      sub('GV.SC-07', 'Supplier risks are understood, recorded, ranked and monitored for as long as the relationship lasts.'),
      sub('GV.SC-08', 'Suppliers are part of incident planning, response and recovery.'),
      sub('GV.SC-09', 'Supply chain security is built into cyber programmes and monitored across the technology lifecycle.'),
      sub('GV.SC-10', 'Plans cover what happens when a supplier relationship ends.'),
    ]),
  ]),
  fn('ID', 'Identify', 'Understand the organisation’s current cyber risks: its assets, suppliers and weaknesses.', [
    cat('ID.AM', 'Asset Management', 'Know your data, hardware, software, systems, services and people, and manage them by how much they matter.', [
      sub('ID.AM-01', 'There’s an inventory of the hardware you manage.'),
      sub('ID.AM-02', 'There’s an inventory of the software, services and systems you manage.'),
      sub('ID.AM-03', 'Authorised network communications and internal and external data flows are documented.', { tools: ['architecture-diagram-generator', 'cidr-subnet-planner'] }),
      sub('ID.AM-04', 'There’s an inventory of the services suppliers provide.', { tools: ['saas-spend-tracker'] }),
      sub('ID.AM-05', 'Assets are ranked by classification, criticality, resources and impact on the mission.'),
      sub('ID.AM-07', 'There’s an inventory of data and its metadata, for the types you choose.', { tools: ['data-retention-planner'] }),
      sub('ID.AM-08', 'Systems, hardware, software, services and data are managed through their whole lifecycle.', { tools: ['it-deadline-calendar'] }),
    ]),
    cat('ID.RA', 'Risk Assessment', 'Understand the cyber risk to the organisation, its assets and its people.', [
      sub('ID.RA-01', 'Vulnerabilities in assets are found, checked and recorded.', { tools: ['cvss-calculator'] }),
      sub('ID.RA-02', 'Threat intelligence comes in from forums and other sources.', { tools: ['ioc-extractor'] }),
      sub('ID.RA-03', 'Internal and external threats are identified and recorded.'),
      sub('ID.RA-04', 'The likely impact and likelihood of threats exploiting vulnerabilities are estimated and recorded.', { tools: ['cvss-calculator'] }),
      sub('ID.RA-05', 'Threats, vulnerabilities, likelihood and impact are used to understand inherent risk and prioritise responses.'),
      sub('ID.RA-06', 'Risk responses are chosen, prioritised, planned, tracked and shared.', { tools: ['raid-log-generator'] }),
      sub('ID.RA-07', 'Changes and exceptions are managed, checked for risk impact, recorded and tracked.', { tools: ['change-risk-assessment'] }),
      sub('ID.RA-08', 'There are processes for receiving, analysing and responding to vulnerability reports.'),
      sub('ID.RA-09', 'The authenticity and integrity of hardware and software are checked before they’re bought and used.'),
      sub('ID.RA-10', 'Critical suppliers are assessed before you buy from them.', { tools: ['vendor-security-questionnaire'] }),
    ]),
    cat('ID.IM', 'Improvement', 'Find improvements to cyber risk management processes and activities across every Function.', [
      sub('ID.IM-01', 'Improvements come out of evaluations.'),
      sub('ID.IM-02', 'Improvements come out of security tests and exercises, including with suppliers.'),
      sub('ID.IM-03', 'Improvements come out of running operational processes.', { tools: ['postmortem-generator'] }),
      sub('ID.IM-04', 'Incident response plans and other cyber plans are written, shared, kept up to date and improved.', { tools: ['incident-response-playbooks'] }),
    ]),
  ]),
  fn('PR', 'Protect', 'Use safeguards to manage the organisation’s cyber risks.', [
    cat('PR.AA', 'Identity Management, Authentication, and Access Control', 'Limit access to physical and logical assets to authorised users, services and hardware.', [
      sub('PR.AA-01', 'Identities and credentials for users, services and hardware are managed.', { guides: ['entra-access-reviews', 'entra-app-secret-certificate-rotation'] }),
      sub('PR.AA-02', 'Identities are proofed and bound to credentials in a way that fits the interaction.'),
      sub('PR.AA-03', 'Users, services and hardware are authenticated.', { tools: ['conditional-access-planner', 'password-policy-checker'], guides: ['entra-self-service-password-reset'] }),
      sub('PR.AA-04', 'Identity assertions are protected, conveyed and verified.', { tools: ['jwt-decoder'], guides: ['entra-saml-sso-enterprise-app'] }),
      sub('PR.AA-05', 'Access permissions are defined, managed, enforced and reviewed with least privilege and separation of duties.',
        { tools: ['entra-role-finder', 'iam-blueprint-generator'], guides: ['entra-access-reviews', 'gcp-iam-least-privilege', 'oci-compartments-iam-policies'] }),
      sub('PR.AA-06', 'Physical access to assets is managed, monitored and enforced according to risk.'),
    ]),
    cat('PR.AT', 'Awareness and Training', 'Give people the awareness and training to do their cyber-related tasks.', [
      sub('PR.AT-01', 'Everyone gets awareness and training to do their general tasks with cyber risks in mind.', { tools: ['phishing-triage-checklist'] }),
      sub('PR.AT-02', 'People in specialised roles get the training to do their tasks with cyber risks in mind.', { tools: ['cert-path-planner', 'skills-matrix'] }),
    ]),
    cat('PR.DS', 'Data Security', 'Manage data in line with your risk strategy, protecting its confidentiality, integrity and availability.', [
      sub('PR.DS-01', 'Data at rest is protected.', { guides: ['intune-bitlocker', 'purview-sensitivity-labels', 'azure-key-vault-managed-identity'] }),
      sub('PR.DS-02', 'Data in transit is protected.', { tools: ['tls-config-generator', 'ssl-certificate-csr-toolkit', 'redact-documents', 'remove-document-metadata'], guides: ['automate-certificate-renewal'] }),
      sub('PR.DS-10', 'Data in use is protected.', { guides: ['purview-data-loss-prevention'] }),
      sub('PR.DS-11', 'Backups of data are made, protected, kept and tested.', { tools: ['backup-retention-calculator'], guides: BACKUP_GUIDES }),
    ]),
    cat('PR.PS', 'Platform Security', 'Manage the hardware, software and services of physical and virtual platforms in line with your risk strategy.', [
      sub('PR.PS-01', 'Configuration management practices are set and applied.', { tools: ['intune-compliance-baseline', 'gpo-intune-mapper'], guides: ['ansible-first-playbook-ubuntu'] }),
      sub('PR.PS-02', 'Software is maintained, replaced and removed according to risk.', { tools: ['it-deadline-calendar'], guides: ['intune-windows-update-rings-autopatch', 'wsus-windows-updates'] }),
      sub('PR.PS-03', 'Hardware is maintained, replaced and removed according to risk.', { tools: ['it-deadline-calendar'] }),
      sub('PR.PS-04', 'Log records are generated and made available for continuous monitoring.', { tools: ['logrotate-generator'], guides: ['azure-log-analytics-alerts'] }),
      sub('PR.PS-05', 'Installing and running unauthorised software is prevented.', { guides: ['defender-antivirus-asr-baseline'] }),
      sub('PR.PS-06', 'Secure software development practices are built in and their performance monitored.', { tools: ['secrets-scanner'], guides: ['github-actions-pull-only-deploy'] }),
    ]),
    cat('PR.IR', 'Technology Infrastructure Resilience', 'Manage security architectures to protect assets and keep the organisation resilient.', [
      sub('PR.IR-01', 'Networks and environments are protected from unauthorised logical access and use.',
        { tools: ['firewall-rule-translator', 'ot-segmentation-planner'], guides: ['azure-hub-and-spoke-network', 'aws-vpc-public-private-subnets-nat'] }),
      sub('PR.IR-02', 'Technology assets are protected from environmental threats.', { tools: ['ups-runtime-estimator', 'power-cooling-calculator'] }),
      sub('PR.IR-03', 'Ways to stay resilient in normal and adverse situations are put in place.', { tools: ['ha-dr-planner'], guides: ['azure-site-recovery', 'hyper-v-failover-cluster'] }),
      sub('PR.IR-04', 'Enough resource capacity is kept to ensure availability.', { tools: ['capacity-planner'] }),
    ]),
  ]),
  fn('DE', 'Detect', 'Find and analyse possible cyber attacks and compromises.', [
    cat('DE.CM', 'Continuous Monitoring', 'Monitor assets to find anomalies, signs of compromise and other adverse events.', [
      sub('DE.CM-01', 'Networks and network services are monitored for possible adverse events.', { tools: ['packet-capture-filter-builder'], guides: ['prometheus-grafana-docker'] }),
      sub('DE.CM-02', 'The physical environment is monitored for possible adverse events.'),
      sub('DE.CM-03', 'Staff activity and technology use are monitored for possible adverse events.'),
      sub('DE.CM-06', 'External service provider activities and services are monitored for possible adverse events.'),
      sub('DE.CM-09', 'Computing hardware, software, runtimes and their data are monitored for possible adverse events.', { guides: ['defender-endpoint-onboarding-intune', 'defender-for-cloud-baseline'] }),
    ]),
    cat('DE.AE', 'Adverse Event Analysis', 'Analyse anomalies and signs of compromise to understand events and spot incidents.', [
      sub('DE.AE-02', 'Possible adverse events are analysed to understand what’s happening.', { tools: ['local-log-explainer', 'log-query-translator'] }),
      sub('DE.AE-03', 'Information from several sources is correlated.', { tools: ['log-query-translator', 'alert-rule-builder'] }),
      sub('DE.AE-04', 'The likely impact and scope of adverse events are understood.'),
      sub('DE.AE-06', 'Information on adverse events goes to the right staff and tools.', { tools: ['alert-rule-builder'] }),
      sub('DE.AE-07', 'Threat intelligence and other context are added to the analysis.', { tools: ['ioc-extractor'] }),
      sub('DE.AE-08', 'Incidents are declared when adverse events meet set criteria.', { tools: ['incident-priority-matrix'] }),
    ]),
  ]),
  fn('RS', 'Respond', 'Take action on a detected cybersecurity incident.', [
    cat('RS.MA', 'Incident Management', 'Manage responses to detected incidents.', [
      sub('RS.MA-01', 'The incident response plan is run with the relevant third parties once an incident is declared.', { tools: ['incident-response-playbooks'] }),
      sub('RS.MA-02', 'Incident reports are triaged and validated.', { tools: ['phishing-triage-checklist'] }),
      sub('RS.MA-03', 'Incidents are categorised and prioritised.', { tools: ['incident-priority-matrix'] }),
      sub('RS.MA-04', 'Incidents are escalated or elevated as needed.', { tools: ['incident-priority-matrix'] }),
      sub('RS.MA-05', 'Criteria for starting incident recovery are applied.'),
    ]),
    cat('RS.AN', 'Incident Analysis', 'Investigate to respond effectively and support forensics and recovery.', [
      sub('RS.AN-03', 'Analysis works out what happened and the root cause.', { tools: ['root-cause-worksheet'] }),
      sub('RS.AN-06', 'Investigation actions are recorded and the records kept intact.'),
      sub('RS.AN-07', 'Incident data and metadata are collected and their integrity and provenance preserved.', { tools: ['log-sanitizer'] }),
      sub('RS.AN-08', 'The size of the incident is estimated and checked.'),
    ]),
    cat('RS.CO', 'Incident Response Reporting and Communication', 'Coordinate response with internal and external stakeholders as laws, rules or policies require.', [
      sub('RS.CO-02', 'Internal and external stakeholders are told about incidents.', { tools: ['incident-comms-builder'] }),
      sub('RS.CO-03', 'Information is shared with the designated internal and external stakeholders.', { tools: ['incident-comms-builder'] }),
    ]),
    cat('RS.MI', 'Incident Mitigation', 'Stop incidents spreading and limit their effects.', [
      sub('RS.MI-01', 'Incidents are contained.', { tools: ['incident-response-playbooks'] }),
      sub('RS.MI-02', 'Incidents are eradicated.', { tools: ['incident-response-playbooks'] }),
    ]),
  ]),
  fn('RC', 'Recover', 'Restore the assets and operations affected by a cybersecurity incident.', [
    cat('RC.RP', 'Incident Recovery Plan Execution', 'Carry out restoration to get systems and services back.', [
      sub('RC.RP-01', 'The recovery part of the incident response plan is run once started.'),
      sub('RC.RP-02', 'Recovery actions are chosen, scoped, prioritised and carried out.', { tools: ['ha-dr-planner'], guides: ['azure-site-recovery'] }),
      sub('RC.RP-03', 'Backups and other restore assets are checked for integrity before they’re used.', { tools: ['backup-retention-calculator'], guides: BACKUP_GUIDES }),
      sub('RC.RP-04', 'Critical functions and risk are considered when setting post-incident operating norms.'),
      sub('RC.RP-05', 'Restored assets are checked for integrity, and normal operating status confirmed.'),
      sub('RC.RP-06', 'The end of recovery is declared against criteria, and documentation is completed.', { tools: ['postmortem-generator'] }),
    ]),
    cat('RC.CO', 'Incident Recovery Communication', 'Coordinate restoration with internal and external parties.', [
      sub('RC.CO-03', 'Recovery activities and progress are shared with designated stakeholders.', { tools: ['incident-comms-builder'] }),
      sub('RC.CO-04', 'Public updates on recovery go out through approved methods and messages.', { tools: ['incident-comms-builder'] }),
    ]),
  ]),
]

export const nistCsf: FrameworkRef = {
  kind: 'framework',
  id: 'nist-csf',
  group: 'security',
  title: 'NIST Cybersecurity Framework 2.0: every Function, Category and Subcategory',
  shortName: 'NIST CSF 2.0',
  tagline: 'All 6 Functions, 22 Categories and 106 Subcategories of CSF 2.0 in plain English, with tools and guides that help.',
  description:
    'NIST CSF 2.0 explained: Govern, Identify, Protect, Detect, Respond and Recover, with every Category and Subcategory in plain English and links to practical help.',
  inShort:
    'CSF 2.0 sorts cybersecurity outcomes into six Functions: Govern, Identify, Protect, Detect, Respond and Recover. Each Function has Categories, and each Category has Subcategories, the specific outcomes to aim for. Below is every one in our own plain words, with the official identifier. Where a Techies Help tool or guide helps you meet an outcome, it’s linked; that mapping is ours, not NIST’s.',
  version: 'CSF 2.0 (NIST CSWP 29, 26 February 2024)',
  updated: CHECKED,
  faqs: [
    {
      question: 'What changed from CSF 1.1 to 2.0?',
      answer:
        'CSF 2.0 adds a sixth Function, Govern, and moves much of the old Identify content (business environment, governance, risk management strategy, supply chain) into it. NIST says nothing was removed: outcomes were moved or merged, which is why some identifier numbers have gaps.',
    },
    {
      question: 'Is CSF 2.0 a certification?',
      answer:
        'No. It’s a voluntary framework of outcomes, not a standard you’re certified against. Organisations use it to describe their current and target profile and plan the gap.',
    },
    {
      question: 'Why are some Subcategory numbers missing, like ID.AM-06?',
      answer: 'Those numbers belonged to CSF 1.1 outcomes that were moved elsewhere in 2.0. NIST kept the old numbers rather than renumbering.',
    },
    {
      question: 'Are the tool and guide links part of the framework?',
      answer:
        'No. They’re our own suggestions of Techies Help content that helps with each outcome. The framework itself doesn’t name products or tools.',
    },
    {
      question: 'Where is the official text?',
      answer:
        'In NIST CSWP 29, linked under Sources, and in NIST’s CSF 2.0 Reference Tool, which also has implementation examples and mappings to other standards.',
    },
  ],
  sources: SOURCES,
  mainSources: ['csf', 'tool'],
  notice:
    'Based on The NIST Cybersecurity Framework (CSF) 2.0, NIST CSWP 29 (National Institute of Standards and Technology, 2024), a US government work. Summaries and the links to Techies Help content are ours, not NIST’s, and don’t imply NIST endorsement.',
  termSetName: 'NIST Cybersecurity Framework 2.0',
  published: true,
  related: {
    tools: ['compliance-readiness-mapper', 'security-policy-generator', 'incident-response-playbooks'],
    references: ['cyber-essentials'],
  },
  levels: ['Function', 'Category', 'Subcategory'],
  nodes: NODES,
}
