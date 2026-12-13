import type { CatalogueEntry, TemplateCategory, TemplateFormat } from './types'

const T = (slug: string, title: string, format: TemplateFormat, category: TemplateCategory, summary: string, status: 'live' | 'planned' = 'planned'): CatalogueEntry => ({ slug, title, format, category, summary, status })

/** Every template on the roadmap (content expansion handoff §C.5), in the handoff's order. */
export const TEMPLATES: CatalogueEntry[] = [
  T('solution-architecture-document', 'Solution Architecture Document', 'word', 'architecture', 'Context, requirements, design, security, operations, risks and costs for one solution, ready for review.', 'live'),
  { ...T('arc42-architecture-document', 'Architecture Document (arc42)', 'word', 'architecture', 'A solution architecture document on arc42’s 12 sections, with our own guidance in each. Shared under CC BY-SA 4.0.', 'live'), licence: 'cc-by-sa-4.0' },
  T('high-level-design', 'High-Level Design', 'word', 'architecture', 'The components, integrations and key decisions of a design, before the detail.', 'live'),
  T('low-level-design', 'Low-Level Design', 'word', 'architecture', 'Build-ready detail: configuration, networking, identities and environments.', 'live'),
  T('architecture-decision-record', 'Architecture Decision Record', 'word', 'architecture', 'One decision with its context, options and consequences, plus a decision log.', 'live'),
  // Companions to the architecture governance article (governance article brief §6, 13 Dec 2026).
  T('architecture-governance-charter', 'Architecture Governance Charter', 'word', 'architecture', 'Terms of reference for architecture governance: scope, bodies, decision rights, review tiers, service levels and metrics.', 'live'),
  T('architecture-compliance-review', 'Architecture Compliance Review Checklist', 'word', 'architecture', 'Check a project against the agreed architecture at a stage gate, with a conformance level per area, findings and actions.', 'live'),
  T('architecture-dispensation-request', 'Architecture Dispensation (Waiver) Request', 'word', 'architecture', 'Ask for an approved exception to a standard, with the reason, risk, controls, owner and an expiry date.', 'live'),
  T('architecture-contract', 'Architecture Contract', 'word', 'architecture', 'A lightweight agreement of what a project commits to, what architecture provides, and the checkpoints.', 'live'),
  T('post-incident-review', 'Post-Incident Review', 'word', 'operations-incidents', 'A blameless review: impact, timeline, root cause, what you learned and the actions that follow.', 'live'),
  T('change-request', 'Change Request (CAB submission)', 'word', 'projects-change', 'What is changing, why, the risk, the test and the back-out plan, for the change board.', 'live'),
  T('disaster-recovery-plan', 'Disaster Recovery Plan', 'word', 'operations-incidents', 'Recovery objectives, scenarios, roles and the steps to bring services back.', 'live'),
  T('business-continuity-plan', 'Business Continuity Plan', 'word', 'operations-incidents', 'How the business keeps running when people, places or systems are lost.', 'live'),
  T('runbook', 'Runbook / Standard Operating Procedure', 'word', 'operations-incidents', 'Step-by-step operating instructions with checks and escalation.', 'live'),
  T('cutover-plan', 'Cutover Plan', 'word', 'projects-change', 'The go-live sequence hour by hour, with go/no-go points and rollback.', 'live'),
  T('migration-plan', 'Migration Plan', 'word', 'projects-change', 'Waves, dependencies, testing and sign-off for moving systems or data.', 'live'),
  T('business-case', 'Business Case', 'word', 'strategy-leadership', 'The problem, options, costs, benefits and risks behind an investment decision.', 'live'),
  T('rfp-vendor-evaluation', 'RFP and Vendor Evaluation', 'word', 'projects-change', 'Requirements for suppliers and a weighted scoring matrix to compare responses.', 'live'),
  T('project-initiation-document', 'Project Initiation Document', 'word', 'projects-change', 'Objectives, scope, governance, plan and risks agreed at the start of a project.', 'live'),
  T('service-catalogue-entry', 'Service Catalogue Entry', 'word', 'operations-incidents', 'What a service does, who it is for, how to request it and what support to expect.', 'live'),
  T('dpia', 'Data Protection Impact Assessment', 'word', 'security-risk', 'A UK GDPR-structured assessment of processing, risks and the measures that reduce them.', 'live'),
  T('security-incident-response-plan', 'Security Incident Response Plan', 'word', 'security-risk', 'Roles, severity, the response phases and who to tell, before you need them.', 'live'),
  T('acceptable-use-policy', 'Acceptable Use Policy', 'word', 'policies', 'What people may and may not do with company IT, in plain language.', 'live'),
  T('password-authentication-policy', 'Password and Authentication Policy', 'word', 'policies', 'Password, MFA and account rules in line with current guidance.', 'live'),
  T('test-plan', 'Test Plan', 'word', 'projects-change', 'Scope, approach, environments, entry and exit criteria for testing a change.', 'live'),
  T('service-handover', 'Service Handover Document', 'word', 'operations-incidents', 'Everything the run team needs to take over a service from a project.', 'live'),
  T('architecture-review-board-pack', 'Architecture Review Board Pack', 'powerpoint', 'architecture', 'Take a design to the review board: the decision, options, principles, risks, cost and delivery.', 'live'),
  T('it-strategy-roadmap', 'IT Strategy and Roadmap', 'powerpoint', 'strategy-leadership', 'Where IT is going, why, and the roadmap that gets it there.', 'live'),
  T('project-status-report', 'Project Status / Steering Committee Report', 'powerpoint', 'projects-change', 'RAG status, progress, risks and the decisions you need from the steering group.', 'live'),
  T('executive-incident-briefing', 'Executive Incident Briefing', 'powerpoint', 'operations-incidents', 'A short briefing for leaders during or after a major incident.', 'live'),
  T('business-case-pitch', 'Business Case Pitch', 'powerpoint', 'strategy-leadership', 'The business case as a deck for the people who sign it off.', 'live'),
  T('project-kick-off', 'Project Kick-off', 'powerpoint', 'projects-change', 'Goals, scope, team, ways of working and the first milestones.', 'live'),
  T('quarterly-it-update', 'Quarterly IT Update (KPIs)', 'powerpoint', 'strategy-leadership', 'Service KPIs, delivery, spend and what is coming next quarter.', 'live'),
  T('vendor-selection-outcome', 'Vendor Selection Outcome', 'powerpoint', 'projects-change', 'The shortlist, scores and recommendation from a supplier selection.', 'live'),
  T('cloud-migration-plan', 'Cloud Migration Plan', 'powerpoint', 'projects-change', 'Strategy per workload, waves, landing zone and the business case for the move.', 'live'),
  T('security-posture-report', 'Security Posture Board Report', 'powerpoint', 'security-risk', 'Risk, controls, incidents and investment for the board, in business terms.', 'live'),
  T('tech-radar', 'Tech Radar', 'powerpoint', 'architecture', 'Adopt, trial, assess and hold: your technology choices on one page.', 'live'),
  T('post-mortem-readout', 'Post-Mortem Readout', 'powerpoint', 'operations-incidents', 'Present a post-incident review back to the wider team.', 'live'),
  T('it-onboarding', 'New Starter IT Onboarding', 'powerpoint', 'operations-incidents', 'Accounts, devices, security basics and where to get help, for day one.', 'live'),
  T('architecture-principles', 'Architecture Principles', 'powerpoint', 'architecture', 'Principles with statement, rationale and implications, ready to agree and publish.', 'live'),
  T('archimate-c4-diagram-kit', 'ArchiMate and C4 Diagram Kit', 'powerpoint', 'architecture', 'Editable ArchiMate and C4 shapes drawn to the same spec as our diagram tools.', 'live'),
]

export const getCatalogueEntry = (slug: string) => TEMPLATES.find((t) => t.slug === slug) ?? null
