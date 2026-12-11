/**
 * G2: Microsoft Entra access reviews for guests (operate). Sources checked 11 Dec 2026 against Microsoft Learn: Create
 * an access review of groups and applications (licence: Microsoft Entra ID Governance or Microsoft Entra Suite; at
 * least Identity Governance Administrator; group-owner setting; ID Governance → Access Reviews → New access review →
 * Review access to a resource type; Teams + Groups with All Microsoft 365 groups with guest users and Guest users only;
 * reviewer options with fallback; duration, start and end; Upon completion settings and their option labels; the
 * denied-guest action; decision helpers; advanced settings).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  create: { title: 'Create an access review of groups and applications', url: `${LEARN}/entra/id-governance/create-access-review` },
}

export const entraAccessReviews: GuideSeed = {
  slug: 'entra-access-reviews',
  title: 'Microsoft Entra access reviews for guests',
  summary: 'Stop guest accounts piling up: a recurring access review asks each Microsoft 365 group or team owner to confirm which guests still need access, applies the answers automatically, and removes guests nobody vouches for.',
  outcome: 'By the end a recurring review covers every Microsoft 365 group with guests, owners get a short list to approve or deny, results apply themselves, and denied guests are blocked and then removed from the tenant.',
  inShort: 'To review guest access in Microsoft Entra, go to ID Governance → Access Reviews → New access review, choose Teams + Groups → All Microsoft 365 groups with guest users (scope Guest users only), make group owners the reviewers with a fallback reviewer, set it to recur, and under Upon completion settings turn on Auto apply results to resource, choose what happens if reviewers don’t respond, and set denied guests to be blocked for 30 days then removed. It needs Microsoft Entra ID Governance or Microsoft Entra Suite.',
  keyPoints: [
    { point: 'Access reviews need Microsoft Entra ID Governance (or Microsoft Entra Suite).' },
    { point: 'Reviewing “All Microsoft 365 groups with guest users” picks up new groups automatically.' },
    { point: 'Group owners know their guests best: make them reviewers, with a fallback for groups without owners.' },
    { point: 'Auto-apply results, or the review only produces a report.' },
    { point: 'Blocking denied guests for 30 days before removing them gives a window to undo a mistake.' },
  ],
  guideType: 'operate',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID Governance',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Needs Microsoft Entra ID Governance or Microsoft Entra Suite licences',
  costGbp: null,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center (December 2026)',
  licences: 'Microsoft Entra ID Governance or Microsoft Entra Suite.',
  roles: [{ role: 'Identity Governance Administrator' }],
  prerequisites: [
    { item: 'Microsoft 365 groups and teams that have guests in them.' },
    { item: 'A fallback reviewer for groups without an owner, for example {{fallbackReviewer}}.' },
    { item: 'Guest invitation rules in place (see the B2B guest settings guide), so the list doesn’t simply refill.' },
  ],
  blastRadius: 'Guests denied (or not vouched for, depending on your settings) lose access to the groups and teams reviewed, and are later removed from the tenant.',
  productionWarning: 'Choose “If reviewers don’t respond” carefully: Remove access means silence removes guests. Start with a short pilot review and tell group owners what the email will look like.',
  sceneSlug: 'guide-entra-access-reviews',
  variables: [
    { key: 'reviewName', label: 'Review name', default: 'Quarterly guest access review', pattern: '^[A-Za-z0-9 ._()-]{3,80}$' },
    { key: 'fallbackReviewer', label: 'Fallback reviewer', default: 'it-governance@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
    { key: 'durationDays', label: 'Review duration (days)', default: '14', pattern: '^([1-9]|[1-9][0-9])$' },
  ],
  steps: [
    {
      key: 'start',
      title: 'Start a new access review',
      diagramFocus: ['review'],
      why: 'One review over all groups with guests is easier to run, and catches new groups without anyone adding them.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'ID Governance' }, { item: 'Access Reviews' }, { item: 'New access review' }],
        settings: [
          { setting: 'Template', value: 'Review access to a resource type' },
          { setting: 'Select what to review', value: 'Teams + Groups' },
          { setting: 'Review scope', value: 'All Microsoft 365 groups with guest users' },
          { setting: 'Scope', value: 'Guest users only' },
        ],
      },
      verify: { expected: 'The wizard shows All Microsoft 365 groups with guest users, Guest users only.' },
      rollback: 'Cancel the wizard.',
      sources: [S.create],
    },
    {
      key: 'reviewers',
      title: 'Make group owners the reviewers',
      diagramFocus: ['owners', 'review'],
      why: 'Owners know which guests are still working with them. A fallback reviewer covers groups with no owner.',
      portal: {
        breadcrumb: [{ item: 'New access review' }, { item: 'Reviews' }],
        settings: [
          { setting: 'Select reviewers', value: 'Group owner(s)' },
          { setting: 'Fallback reviewers', value: '{{fallbackReviewer}}' },
        ],
      },
      verify: { expected: 'Reviewers are Group owner(s) with {{fallbackReviewer}} as fallback.' },
      rollback: 'Change the reviewer option in the wizard.',
      sources: [S.create],
    },
    {
      key: 'recurrence',
      title: 'Make it recur',
      diagramFocus: ['review'],
      why: 'A one-off review cleans up once; a recurring one keeps guest access tidy. Give owners long enough to respond.',
      portal: {
        breadcrumb: [{ item: 'New access review' }, { item: 'Specify recurrence of review' }],
        settings: [
          { setting: 'Duration (in days)', value: '{{durationDays}}' },
          { setting: 'Review recurrence', value: 'Quarterly is a common choice for guests' },
          { setting: 'End', value: 'Never' },
        ],
      },
      verify: { expected: 'The review recurs with a {{durationDays}}-day window and no end date.' },
      rollback: 'Edit the recurrence, or set an end date.',
      sources: [S.create],
    },
    {
      key: 'completion',
      title: 'Apply results automatically',
      diagramFocus: ['review', 'guests'],
      why: 'Without auto-apply, someone has to act on the results by hand. Blocking denied guests for 30 days before removal leaves time to restore access if an owner made a mistake.',
      portal: {
        breadcrumb: [{ item: 'New access review' }, { item: 'Settings' }, { item: 'Upon completion settings' }],
        settings: [
          { setting: 'Auto apply results to resource', value: 'On' },
          { setting: 'If reviewers don’t respond', value: 'Take recommendations (or No change for a cautious first run)' },
          { setting: 'Action to apply on denied guest users', value: 'Block user from signing-in for 30 days, then remove user from the tenant' },
          { setting: 'At end of review, send notification to', value: '{{fallbackReviewer}}' },
        ],
      },
      watchOut: '“Remove access” if reviewers don’t respond removes every guest whose owner ignored the email. Use it only once owners are used to reviews.',
      verify: { expected: 'The settings page shows auto-apply on, with the non-response and denied-guest actions you chose.' },
      rollback: 'Turn Auto apply results to resource off; results then need applying by hand.',
      sources: [S.create],
    },
    {
      key: 'helpers',
      title: 'Help reviewers decide',
      diagramFocus: ['owners'],
      why: 'Recommendations based on recent sign-ins and a required justification make owners’ decisions quicker and easier to audit.',
      portal: {
        breadcrumb: [{ item: 'New access review' }, { item: 'Settings' }],
        settings: [
          { setting: 'Enable review decision helpers', value: 'No sign-in within 30 days' },
          { setting: 'Justification required', value: 'On' },
          { setting: 'Email notifications and Reminders', value: 'On' },
          { setting: 'Additional content for reviewer email', value: 'A line on why you’re reviewing and who to ask' },
        ],
      },
      verify: { expected: 'Reviewers will see a recommendation for each guest and must give a reason.' },
      rollback: 'Turn the helpers off.',
      sources: [S.create],
    },
    {
      key: 'create',
      title: 'Create it and watch the first run',
      diagramFocus: ['review', 'guests'],
      why: 'The first run shows how many guests you have and how responsive owners are, before the next one runs on its own.',
      portal: {
        breadcrumb: [{ item: 'New access review' }, { item: 'Review + Create' }],
        settings: [
          { setting: 'Review name', value: '{{reviewName}}' },
          { setting: 'After creating', value: 'Open the review to see progress by group and reviewer' },
        ],
      },
      verify: { expected: 'The review shows as Active (or Not started until its start date), with reviewers notified.' },
      rollback: 'Stop or delete the review before results are applied.',
      sources: [S.create],
    },
  ],
  goodLooksLike: [
    { item: 'A recurring review covers all Microsoft 365 groups with guests.' },
    { item: 'Group owners review, with a fallback reviewer for ownerless groups.' },
    { item: 'Results apply automatically; denied guests are blocked, then removed.' },
    { item: 'Reviewers see sign-in-based recommendations and give reasons.' },
  ],
  related: {
    tools: ['entra-role-finder', 'm365-governance-generator', 'm365-license-matrix'],
    walkthroughs: ['conditional-access-evaluation'],
    articles: ['microsoft-365-teams-governance'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['entra-b2b-guest-settings', 'teams-external-access-guest-settings'],
  },
  nextSteps: [
    { label: 'Microsoft Entra B2B guest settings', href: '/guides/entra-b2b-guest-settings' },
    { label: 'Teams external access and guest settings', href: '/guides/teams-external-access-guest-settings' },
    { label: 'M365 Naming & Governance Policy Generator', href: '/apps/m365-governance-generator' },
  ],
  faqs: [
    { question: 'What licence do Microsoft Entra access reviews need?', answer: 'Microsoft Entra ID Governance or Microsoft Entra Suite.' },
    { question: 'Can one review cover every group with guests?', answer: 'Yes. Choose Teams + Groups → All Microsoft 365 groups with guest users; the scope is then Guest users only.' },
    { question: 'What happens if a reviewer doesn’t respond?', answer: 'You choose: No change, Remove access, Approve access or Take recommendations.' },
    { question: 'What happens to a denied guest?', answer: 'Either their membership of the group is removed, or they’re blocked from signing in for 30 days and then removed from the tenant.' },
    { question: 'Who can create access reviews?', answer: 'At least an Identity Governance Administrator. Group owners can create reviews of their own groups if that setting is turned on.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: Create an access review of groups and applications (licence; roles and the group-owner setting; portal path; Teams + Groups and the All Microsoft 365 groups with guest users scope; reviewer options and fallback; duration/start/end; Upon completion settings labels; denied-guest actions; decision helpers; advanced settings). The quarterly frequency is our suggestion; the page lists recurrence by duration, start and end.',
}
