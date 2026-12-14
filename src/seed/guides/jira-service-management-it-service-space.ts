/**
 * G8 (enterprise apps), guide 3: a Jira Service Management (cloud) IT service space: a company-managed space from a
 * Service management template, restricted channel access and customer sharing, agents in the Service Desk Team role,
 * a request type, a working-hours SLA calendar and an SLA.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026 (support.atlassian.com, Jira Service Management Cloud):
 * - Create a service space: plus icon next to Spaces; Service management category; Use template; company- or
 *   team-managed; name and key; Create space; welcome screen of request types; Continue to space. Only Jira admins
 *   can create spaces.
 * - Change service space customer permissions: Space settings > Access > Customer permissions; Channel access Open
 *   (site settings) or Restricted (invited customers only); Customer sharing options; Save. Chat isn't restricted.
 * - Add your service space agents to work on requests: Invite team; agents join the team role; space admins add
 *   existing agents, Jira admins anyone.
 * - What are space roles: Administrators, Service Desk Team (agents), Service Desk Customers; Space settings > Access >
 *   People and access.
 * - Create request types in company-managed spaces: Space settings > Request management > Request types; Create
 *   request type; Create blank; name, description, icon, portal group, work type; Save. Jira or space admin.
 * - Set up SLA calendars: SLAs; calendar icon; Add calendar; name and time zone; working days and time slots; holidays;
 *   Save. Calendars show in an SLA's Goals.
 * - Create and edit an SLA: Space settings > Request management > SLAs; Add SLA; name (can't be changed later);
 *   goals and conditions; Save; don't make the same person Reporter and Assignee.
 * Atlassian is mid-way through renaming projects to spaces and rolling out new navigation, and says its pages may not
 * match every site yet: the guide uses the space names from today's pages.
 */
import type { GuideSeed } from '.'

const D = 'https://support.atlassian.com/jira-service-management-cloud/docs'
const S = {
  create: { title: 'Create a service space (Atlassian)', url: `${D}/create-a-service-project/` },
  customers: { title: 'Change service space customer permissions (Atlassian)', url: `${D}/change-project-customer-permissions/` },
  agents: { title: 'Add your service space agents to work on requests (Atlassian)', url: `${D}/add-your-service-project-agents-to-work-on-requests/` },
  roles: { title: 'What are space roles in Jira Service Management? (Atlassian)', url: `${D}/what-service-desk-users-are-there-in-jira-service-management/` },
  requestTypes: { title: 'Create request types in company-managed spaces (Atlassian)', url: `${D}/create-request-types-in-company-managed-projects/` },
  calendars: { title: 'Set up SLA calendars (Atlassian)', url: `${D}/set-up-sla-calendars/` },
  sla: { title: 'Create and edit an SLA (Atlassian)', url: `${D}/create-an-sla/` },
}

export const jiraServiceManagementItServiceSpace: GuideSeed = {
  slug: 'jira-service-management-it-service-space',
  title: 'Jira Service Management: an IT service space with access, request types and SLAs',
  summary: 'Set up a Jira Service Management service space for an IT team: create it from a Service management template, restrict who can send requests and who customers can share with, add agents to the right role, add a request type, and measure response against working hours with an SLA calendar and SLA.',
  outcome: 'By the end your IT service space takes requests only from people you invite, agents work in the Service Desk Team role, and each request is timed against an SLA that counts only your working hours.',
  inShort: 'A Jira admin creates a company-managed service space from the Service management templates. Under Space settings, Access, Customer permissions, set Channel access to Restricted and limit customer sharing to organisations. Invite agents with Invite team. Add a request type under Request management, then create an SLA calendar for your working hours and an SLA that uses it.',
  keyPoints: [
    { point: 'Only Jira admins can create a service space; space admins set it up from there.' },
    { point: 'Restricted channel access means only customers you invite can use the portal and email.' },
    { point: 'Chat requests aren’t limited by channel access, so check chat channels separately.' },
    { point: 'An SLA’s name can’t be changed after you create it.' },
    { point: 'An SLA calendar makes the clock count only your team’s working hours and skip holidays.' },
  ],
  guideType: 'baseline',
  category: 'enterprise-apps',
  vendors: ['atlassian'],
  product: 'Jira Service Management',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'Agents need Jira Service Management licences; customers don’t',
  freeToTry: false,
  worksWith: 'Jira Service Management Cloud (December 2026)',
  licences: 'Jira Service Management Cloud; each agent needs a licence.',
  roles: [{ role: 'Jira admin (to create the space)' }, { role: 'Space admin (for the rest)' }],
  prerequisites: [
    { item: 'A Jira Service Management Cloud site, for example contoso.atlassian.net.' },
    { item: 'The agents’ email addresses, and a list of the requests your team handles.' },
    { item: 'Your team’s working hours, time zone and public holidays.' },
  ],
  blastRadius: 'One new service space. Customer permissions and SLAs here don’t change other spaces.',
  productionWarning: 'On a space that’s already in use, restricting channel access cuts off anyone who hasn’t been invited. Invite existing customers first.',
  sceneSlug: 'guide-jsm-service-space',
  variables: [
    { key: 'space', label: 'Space name', default: 'Contoso IT Help', pattern: '^[A-Za-z0-9 &._-]{2,60}$' },
    { key: 'spaceKey', label: 'Space key', default: 'ITH', pattern: '^[A-Z][A-Z0-9]{1,9}$' },
    { key: 'requestType', label: 'New request type', default: 'Request new software', pattern: '^[A-Za-z0-9 ,&()._-]{2,60}$' },
    { key: 'calendar', label: 'SLA calendar name', default: 'UK office hours', pattern: '^[A-Za-z0-9 &()._-]{2,60}$' },
    { key: 'timeZone', label: 'Time zone', default: 'Europe/London', pattern: '^[A-Za-z_]+(/[A-Za-z_+-]+)*$' },
  ],
  steps: [
    {
      key: 'create',
      title: 'Create the service space',
      diagramFocus: ['space'],
      why: 'Templates come with request types, workflows and other features ready to use. Only Jira admins can create a space.',
      portal: {
        breadcrumb: [{ item: 'Spaces' }, { item: '+' }],
        settings: [
          { setting: 'Category', value: 'Service management, then pick the template that fits your IT team and select Use template' },
          { setting: 'Space type', value: 'Company-managed (where the template offers a choice)' },
          { setting: 'Name and key', value: '{{space}}, key {{spaceKey}}' },
          { setting: 'Create space', value: 'Then review the default request types on the welcome screen and select Continue to space' },
        ],
      },
      watchOut: 'Share settings with an existing space copies that space’s set-up and overwrites your template choice. Leave it off unless that’s what you want.',
      verify: { expected: '{{space}} appears under Spaces with the key {{spaceKey}}.' },
      rollback: 'Ask a Jira admin to delete the space.',
      sources: [S.create],
    },
    {
      key: 'customers',
      title: 'Restrict who can send requests',
      diagramFocus: ['customers', 'portal'],
      why: 'Open channel access follows the site’s customer settings, which can let anyone on an approved domain, or anyone on the web, raise requests. Restricted means only customers an agent or admin has invited can use the portal and email. Limiting sharing to organisations stops requests being shared with people outside them.',
      portal: {
        breadcrumb: [{ item: 'Space settings' }, { item: 'Access' }, { item: 'Customer permissions' }],
        settings: [
          { setting: 'Channel access', value: 'Restricted (or Open, if the site’s customer settings already limit it to your domain)' },
          { setting: 'Customer sharing', value: 'The option that keeps sharing within customers’ own organisations' },
        ],
      },
      watchOut: 'Channel access doesn’t restrict chat (Slack or Microsoft Teams). People who raise a request by chat are invited to the space automatically.',
      verify: { expected: 'Customer permissions shows Restricted and your sharing choice after you select Save.' },
      rollback: 'Set Channel access and Customer sharing back to their previous values and select Save.',
      sources: [S.customers],
    },
    {
      key: 'agents',
      title: 'Add your agents',
      diagramFocus: ['agents'],
      why: 'Agents are licensed users who work on requests. Inviting them puts them in the team role, which can see the portal, queues, reports and SLAs; keep the Administrators role for the people who configure the space.',
      portal: {
        breadcrumb: [{ item: '{{space}}' }, { item: 'Invite team' }],
        settings: [
          { setting: 'Agents', value: 'Enter each agent’s email address and invite them' },
          { setting: 'Admins', value: 'Only the people who set up the space, under Space settings, Access, People and access' },
        ],
      },
      watchOut: 'Space admins can add only existing agents from other service spaces; Jira admins can add anyone.',
      verify: { expected: 'Space settings, Access, People and access lists each agent in the agents’ team role (Service Desk Team; some pages still say Service Space Team).' },
      rollback: 'Remove the person from the role under People and access.',
      sources: [S.agents, S.roles],
    },
    {
      key: 'request-type',
      title: 'Add a request type',
      diagramFocus: ['portal'],
      why: 'Request types are the forms customers see in the portal. Each one collects the details your team needs and is filed as a work type, so add one for each common request rather than using a catch-all.',
      portal: {
        breadcrumb: [{ item: 'Space settings' }, { item: 'Request management' }, { item: 'Request types' }],
        settings: [
          { setting: 'Create request type', value: 'Create blank' },
          { setting: 'Details', value: 'Name {{requestType}}, a description, an icon, a portal group and a work type, then Save' },
        ],
      },
      verify: { expected: '{{requestType}} shows in the portal under the group you chose.' },
      rollback: 'Edit or remove the request type under Request types.',
      sources: [S.requestTypes],
    },
    {
      key: 'calendar',
      title: 'Create an SLA calendar',
      diagramFocus: ['sla'],
      why: 'Without a working-hours calendar, an SLA counts nights, weekends and holidays. The calendar makes the clock follow the hours your agents actually answer requests.',
      portal: {
        breadcrumb: [{ item: 'SLAs' }, { item: 'Calendar icon' }, { item: 'Add calendar' }],
        settings: [
          { setting: 'Name and time zone', value: '{{calendar}}, {{timeZone}}' },
          { setting: 'Working days', value: 'Your working days and time slots (use + for a split day, such as a lunch break)' },
          { setting: 'Holidays', value: 'Your public holidays, then Save' },
        ],
      },
      verify: { expected: '{{calendar}} is offered in the Goals section when you edit an SLA.' },
      rollback: 'Stop using the calendar in your SLA goals.',
      sources: [S.calendars],
    },
    {
      key: 'sla',
      title: 'Add an SLA that uses the calendar',
      diagramFocus: ['sla', 'agents'],
      why: 'SLAs time how long requests take against a goal, so you can see breaches coming. Pick the name carefully: it can’t be changed once the SLA exists.',
      portal: {
        breadcrumb: [{ item: 'Space settings' }, { item: 'Request management' }, { item: 'SLAs' }],
        settings: [
          { setting: 'Add SLA', value: 'A name such as Time to first response' },
          { setting: 'Goals', value: 'A target time for your requests, with the {{calendar}} calendar, then Save' },
        ],
      },
      watchOut: 'Don’t make the same person both Reporter and Assignee on a request; Atlassian says SLAs can then behave inaccurately.',
      verify: { expected: 'A test request raised through the portal shows the SLA counting down only during working hours.' },
      rollback: 'Edit the SLA’s goals back, or stop using it.',
      sources: [S.sla, S.calendars],
    },
  ],
  goodLooksLike: [
    { item: 'Channel access is Restricted, or Open only because the site limits customers to your domain.' },
    { item: 'Customers can share requests only within their organisations.' },
    { item: 'Agents are in the Service Desk Team role; only the people who configure the space are Administrators.' },
    { item: 'Each common request has its own request type in a portal group.' },
    { item: 'Every SLA goal uses a working-hours calendar with your holidays.' },
  ],
  finalChecks: 'A customer you invited can raise {{requestType}} in the portal, someone you didn’t invite can’t, an agent sees it in a queue, and its SLA counts only working hours.',
  related: {
    tools: ['sla-ola-builder', 'service-catalogue-entry', 'incident-priority-matrix'],
    walkthroughs: ['incident-lifecycle'],
    articles: ['sla-ola-uc-explained', 'service-catalogue-entries'],
    cheatSheets: [],
    guides: ['atlassian-cloud-sso-entra-id'],
  },
  nextSteps: [
    { label: 'Build your SLA and OLA targets', href: '/apps/sla-ola-builder' },
    { label: 'SLAs, OLAs and underpinning contracts explained', href: '/articles/sla-ola-uc-explained' },
  ],
  faqs: [
    { question: 'Who can create a Jira Service Management space?', answer: 'Only Jira admins can create spaces. Space admins then set up access, request types, queues and SLAs.' },
    { question: 'How do I stop anyone raising requests in Jira Service Management?', answer: 'In Space settings, Access, Customer permissions, set Channel access to Restricted. Only customers invited by an agent or admin can then use the portal and email. Chat isn’t covered by this setting.' },
    { question: 'How do I make SLAs count only working hours?', answer: 'Create an SLA calendar from the SLAs page (calendar icon, Add calendar) with your working days, time slots and holidays, and use it in the SLA’s goals.' },
    { question: 'Can I rename an SLA?', answer: 'No. An SLA’s name can’t be changed once it’s created, so choose it carefully.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G8) under the label-to-source check. Atlassian is renaming projects to spaces and rolling out new navigation; its pages say they may not match every site yet, and some still say project or Service Project Team. The guide uses today’s space names and the Service Desk Team role from the space roles page. The pages read don’t say how to delete a request type or SLA calendar or where a space is deleted, so those rollbacks are worded generally. Atlassian doesn’t name an IT template on the create page, so the guide says to pick the template that fits. Not run against a live site. Nothing here comes from any employer’s set-up.',
}
