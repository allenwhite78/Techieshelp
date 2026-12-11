/**
 * G2 (lock-out risk, draft for Chalks): Privileged Identity Management for Entra roles (deploy). Sources checked
 * 11 Dec 2026 against Microsoft Learn: Assign Microsoft Entra roles in PIM (Privileged Role Administrator; ID
 * Governance → Privileged Identity Management → Microsoft Entra roles → Roles → Add assignments; Eligible vs Active;
 * Permanent vs Time-bound), Configure Microsoft Entra role settings in PIM (Role settings → Edit: Activation maximum
 * duration 1–24 hours; On activation, require multifactor authentication or a Conditional Access authentication
 * context; Require justification; Require ticket information; Require approval to activate, two approvers recommended;
 * assignment duration settings; Notifications), Licensing fundamentals (Entra ID P2 or Entra ID Governance for eligible
 * users, approvers and reviewers), and Manage emergency access accounts (make the emergency accounts' Global
 * Administrator assignment permanent active, not eligible; all-eligible plus approval with no approvers locks the
 * tenant).
 */
import type { GuideSeed } from '.'

const PIM = 'https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management'
const S = {
  assign: { title: 'Assign Microsoft Entra roles in Privileged Identity Management', url: `${PIM}/pim-how-to-add-role-to-user` },
  settings: { title: 'Configure Microsoft Entra role settings in Privileged Identity Management', url: `${PIM}/pim-how-to-change-default-settings` },
  licence: { title: 'Microsoft Entra ID Governance licensing fundamentals', url: 'https://learn.microsoft.com/en-us/entra/id-governance/licensing-fundamentals' },
  emergency: { title: 'Manage emergency access admin accounts', url: 'https://learn.microsoft.com/en-us/entra/identity/role-based-access-control/security-emergency-access' },
}

export const entraPrivilegedIdentityManagement: GuideSeed = {
  slug: 'entra-privileged-identity-management',
  title: 'Privileged Identity Management (PIM) for Entra roles',
  summary: 'Replace standing admin rights with just-in-time access: keep your emergency access accounts as permanent active Global Administrators, set activation rules (MFA, justification, a short maximum duration, approval for the most powerful roles), make each admin eligible instead of active, and remove their permanent assignments only after they’ve activated successfully.',
  outcome: 'By the end nobody but the emergency accounts holds a powerful Entra role all the time. Admins activate a role when they need it, with MFA and a reason, and it expires on its own.',
  inShort: 'To set up PIM for Microsoft Entra roles, go to ID Governance → Privileged Identity Management → Microsoft Entra roles. First make sure your emergency access accounts have Global Administrator as a permanent active assignment. Then, for each role, edit Role settings to require MFA and justification on activation with a short maximum duration, and require approval (with two approvers) for Global Administrator and Privileged Role Administrator. Add admins as Eligible, test an activation, then remove their old active assignment.',
  keyPoints: [
    { point: 'Emergency access accounts stay permanent active Global Administrators, never eligible.' },
    { point: 'If every top-level admin is eligible, activation needs approval and no approvers are set, nobody can administer the tenant.' },
    { point: 'Require MFA and a justification on activation, with a maximum duration of a few hours.' },
    { point: 'Require approval for the most powerful roles, with at least two approvers.' },
    { point: 'Remove an admin’s active assignment only after they’ve activated their eligible one successfully.' },
  ],
  guideType: 'deploy',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra Privileged Identity Management',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Needs Microsoft Entra ID P2 or Microsoft Entra ID Governance for each eligible admin, approver and reviewer',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center (December 2026)',
  licences: 'Microsoft Entra ID P2 or Microsoft Entra ID Governance for users with eligible or time-bound assignments, approvers and reviewers.',
  roles: [{ role: 'Privileged Role Administrator' }],
  prerequisites: [
    { item: 'Two working emergency access accounts.' },
    { item: 'A list of who holds which Entra roles today, and who should approve activations ({{approverGroup}}).' },
    { item: 'One admin to pilot with ({{pilotAdmin}}).' },
  ],
  blastRadius: 'Admins whose roles you change. If configured badly, nobody may be able to activate the roles needed to fix it.',
  productionWarning: 'Never make the last active Global Administrator or Privileged Role Administrator eligible, other than through the emergency accounts. Change one admin at a time.',
  lockout: {
    beforeYouStart: 'Sign in with both emergency access accounts today, and check in PIM that each holds Global Administrator as a permanent active assignment. Keep a second admin session open. Don’t remove anyone’s active assignment until their eligible assignment has been activated successfully.',
    undo: 'Sign in with an emergency access account (it’s a permanent active Global Administrator). In ID Governance → Privileged Identity Management → Microsoft Entra roles → Roles, add the affected admin back as Active, or edit Role settings to remove the approval requirement or add approvers, then try the activation again.',
  },
  sceneSlug: 'guide-pim',
  variables: [
    { key: 'pilotAdmin', label: 'Pilot admin', default: 'alex.admin@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
    { key: 'approverGroup', label: 'Approvers for top roles', default: 'PIM approvers', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'maxHours', label: 'Activation maximum duration (hours)', default: '4', pattern: '^([1-9]|1[0-9]|2[0-4])$' },
  ],
  steps: [
    {
      key: 'emergency',
      title: 'Make the emergency accounts permanent active Global Administrators',
      diagramFocus: ['emergency'],
      why: 'They’re your way back in if PIM is misconfigured, so they must never depend on activating anything.',
      portal: {
        breadcrumb: [{ item: 'ID Governance' }, { item: 'Privileged Identity Management' }, { item: 'Microsoft Entra roles' }, { item: 'Roles' }, { item: 'Global Administrator' }],
        settings: [{ setting: 'Emergency accounts', value: 'Assignment type Active, duration Permanent' }],
      },
      verify: { expected: 'Both emergency accounts appear under Global Administrator → Active assignments, with no end date.' },
      rollback: 'Nothing to undo: this is the safe state.',
      sources: [S.emergency, S.assign],
    },
    {
      key: 'settings',
      title: 'Set the activation rules for each role',
      diagramFocus: ['pim'],
      why: 'Activation rules are what make just-in-time access safe: proof of identity, a reason, and a short window.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra roles' }, { item: 'Roles' }, { item: 'The role' }, { item: 'Role settings' }, { item: 'Edit' }],
        settings: [
          { setting: 'Activation maximum duration (hours)', value: '{{maxHours}}' },
          { setting: 'On activation, require multifactor authentication', value: 'On' },
          { setting: 'Require justification on activation', value: 'On' },
          { setting: 'Require approval to activate', value: 'On for Global Administrator and Privileged Role Administrator; approvers {{approverGroup}} (at least two people)' },
          { setting: 'Notifications', value: 'Send activation alerts to a monitored mailbox' },
        ],
      },
      watchOut: 'If approval is required, check the approvers can actually approve (they need a licence) before anyone depends on it.',
      verify: { expected: 'Each role’s settings show the duration, MFA, justification and, for top roles, approval with named approvers.' },
      rollback: 'Edit Role settings back to their previous values.',
      sources: [S.settings, S.licence],
    },
    {
      key: 'eligible',
      title: 'Make the pilot admin eligible',
      diagramFocus: ['admins', 'pim'],
      why: 'An eligible admin has no rights until they activate, so a stolen session or password can’t use the role unnoticed.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra roles' }, { item: 'Roles' }, { item: 'Add assignments' }],
        settings: [
          { setting: 'Role', value: 'The role {{pilotAdmin}} needs' },
          { setting: 'Member', value: '{{pilotAdmin}}' },
          { setting: 'Assignment type', value: 'Eligible' },
          { setting: 'Duration', value: 'Time-bound (for example a year), to force a review' },
        ],
      },
      verify: { expected: '{{pilotAdmin}} appears under the role’s Eligible assignments, and still has the old active assignment.' },
      rollback: 'Remove the eligible assignment.',
      sources: [S.assign],
    },
    {
      key: 'activate',
      title: 'Test an activation',
      diagramFocus: ['admins', 'pim'],
      why: 'Proving the activation works, approval included, is what makes it safe to take the standing access away.',
      portal: {
        breadcrumb: [{ item: 'ID Governance' }, { item: 'Privileged Identity Management' }, { item: 'My roles' }, { item: 'Eligible assignments' }, { item: 'Activate' }],
        settings: [
          { setting: 'Who', value: '{{pilotAdmin}}, signed in as themselves' },
          { setting: 'Justification', value: 'A real reason' },
        ],
      },
      verify: { expected: 'The activation completes (after approval where required), the role works, and it expires after {{maxHours}} hours.' },
      rollback: 'Nothing to undo; fix Role settings if it failed.',
      sources: [S.settings],
    },
    {
      key: 'remove-active',
      title: 'Remove the standing assignment, then repeat for each admin',
      diagramFocus: ['admins'],
      why: 'Just-in-time access only helps once the permanent rights are gone.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra roles' }, { item: 'Roles' }, { item: 'The role' }, { item: 'Active assignments' }],
        settings: [
          { setting: 'Remove', value: '{{pilotAdmin}}’s active assignment (keep the eligible one)' },
          { setting: 'Then', value: 'Repeat steps 3–5 for each admin, one at a time' },
        ],
      },
      watchOut: 'Leave the emergency accounts as they are. Never remove the last working route to Global Administrator.',
      verify: { expected: 'Only the emergency accounts hold permanent active Global Administrator; everyone else is eligible.' },
      rollback: 'Add the admin back as Active.',
      sources: [S.assign, S.emergency],
    },
  ],
  goodLooksLike: [
    { item: 'Emergency accounts: permanent active Global Administrator. Everyone else: eligible.' },
    { item: 'Activation needs MFA and a justification, with a maximum of a few hours.' },
    { item: 'Approval required for Global Administrator and Privileged Role Administrator, with at least two approvers.' },
    { item: 'Activation alerts go to a monitored mailbox, and eligible assignments are reviewed.' },
  ],
  teardown: 'To back out: add admins back as Active assignments, then remove their eligible ones, and relax Role settings if you want. Keep the emergency accounts as permanent active either way.',
  related: {
    tools: ['conditional-access-planner', 'password-policy-checker'],
    walkthroughs: ['entra-pim-activation', 'tiered-admin-paws'],
    articles: ['least-privilege-entra-admin-roles'],
    guides: ['entra-break-glass-accounts', 'entra-access-reviews', 'entra-mfa-passkey-rollout'],
  },
  nextSteps: [
    { label: 'Entra access reviews', href: '/guides/entra-access-reviews' },
    { label: 'PIM activation (walkthrough)', href: '/walkthroughs/entra-pim-activation' },
  ],
  faqs: [
    { question: 'What is the difference between eligible and active in PIM?', answer: 'An eligible member must activate the role (for example with MFA, a justification or approval) before using it. An active member always has the role’s permissions.' },
    { question: 'Should emergency access accounts be eligible in PIM?', answer: 'No. Microsoft advises making their Global Administrator assignment permanent and active, so they work even if PIM is misconfigured.' },
    { question: 'Which licence does PIM need?', answer: 'Microsoft Entra ID P2 or Microsoft Entra ID Governance, for users with eligible or time-bound assignments, approvers and reviewers.' },
    { question: 'Can PIM lock me out of my tenant?', answer: 'Yes, if every Global Administrator and Privileged Role Administrator is eligible, activation needs approval and no approvers are set. Keep emergency accounts as permanent active to prevent it.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 90,
  reviewNotes: 'Audit 11 Dec 2026 (build chat 2, focus plan C.2.4), admin only: checked all 10 steps against Learn (PIM role settings, assign roles, emergency access, licensing). Paths and labels match (Activation maximum duration, On activation require multifactor authentication, Require justification, Require approval with two approvers recommended). No changes needed. Draft for Chalks’ review (lock-out risk), written 11 Dec 2026 from Microsoft Learn: PIM role assignment (path, eligible/active, permanent/time-bound), role settings (labels; no defaults stated, so the guide gives a choice rather than a default), licensing fundamentals and emergency access guidance. The four-hour default value in “Your values” is our suggestion.',
}
