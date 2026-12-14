/**
 * SSO wave (content plan order 7, G5), guide 4: Microsoft Entra ID SAML single sign-on for a Slack workspace
 * (Business+), tested before SSO is required. Requiring SSO changes how every member signs in, so a lock-out draft.
 * Sources checked 14 Dec 2026:
 * - Microsoft Learn, Slack tutorial (updated June 2026): gallery app "Slack"; Identifier https://slack.com; Reply URL
 *   https://<workspace>.slack.com/sso/saml; Sign on URL https://<workspace>.slack.com; claims pre-populated; Certificate
 *   (Base64) pasted into Public Certificate; Login URL → SAML SSO URL, Microsoft Entra Identifier → Identity provider
 *   issuer; the Identifier is fixed so only one Slack instance per tenant unless you use https://<workspace>.slack.com in
 *   both places; just-in-time provisioning by default; AADSTS75011 fix: AuthnContextClassRef "Don't send this value".
 * - Slack Help Center, Set up SAML single sign-on for Slack: Admin > Workspace settings > Security > SSO & authentication >
 *   An identity provider or custom SAML > Configure SAML; SAML 2.0 Endpoint URL, Identity Provider issuer URL, service
 *   provider issuer (default https://slack.com, must match the IdP), x.509 certificate, response/assertion signing, Test
 *   configuration, Continue to Options; required for all members / all except guests / optional; profile settings; Turn on
 *   SSO. Workspace and org owners can bypass SSO with email and password; members get a 72-hour binding email; partially
 *   required recommended when you have guests. Business+ and Enterprise plans.
 * Not run here (no tenants).
 */
import type { GuideSeed } from '.'

const S = {
  ms: { title: 'Configure Slack for single sign-on with Microsoft Entra ID (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/entra/identity/saas-apps/slack-tutorial' },
  slack: { title: 'Set up SAML single sign-on for Slack (Slack Help Center)', url: 'https://slack.com/help/articles/203772216-Set-up-SAML-single-sign-on-for-Slack' },
  manage: { title: 'Manage single sign-on settings (Slack Help Center)', url: 'https://slack.com/help/articles/220403548-Manage-single-sign-on-settings' },
  disable: { title: 'Change your single sign-on provider (Slack Help Center)', url: 'https://slack.com/help/articles/360001845787-Change-your-single-sign-on-provider' },
  twofa: { title: 'Mandatory workspace two-factor authentication (Slack Help Center)', url: 'https://slack.com/help/articles/212221668-Mandatory-workspace-two-factor-authentication' },
}

export const slackSsoEntraId: GuideSeed = {
  slug: 'slack-sso-entra-id',
  title: 'Slack single sign-on with Microsoft Entra ID',
  summary: 'Make Microsoft Entra ID the sign-in for a Slack Business+ workspace. Add the gallery app with Slack’s URLs, paste Entra’s details into Slack, pass Slack’s configuration test, and start with SSO optional before you require it. Workspace owners can still sign in with a password if Entra has a problem.',
  outcome: 'By the end members sign in to Slack through Entra, under your Conditional Access and MFA, and new members are created in Slack the first time they sign in.',
  inShort: 'In Entra, add the “Slack” app, assign a pilot group, and set Identifier https://slack.com, Reply URL to your workspace’s /sso/saml address and Sign on URL to the workspace address. Download the Base64 certificate. In Slack, Admin → Workspace settings → Security → SSO & authentication → Configure SAML: paste the Login URL, the Microsoft Entra Identifier and the certificate, then Test configuration. Turn SSO on as optional, test, then make it required (excluding guests if you have them).',
  keyPoints: [
    { point: 'SAML SSO needs a Slack Business+ or Enterprise plan; this guide covers a single Business+ workspace.' },
    { point: 'Workspace owners can bypass SSO with their email and password, which is your way back in if Entra fails.' },
    { point: 'Start with SSO optional, then require it. When it becomes required, members get an email to bind their account, which expires after 72 hours.' },
    { point: 'If you have guests, choose “required for all members except guests” so they can still use email and password.' },
    { point: 'Entra’s Identifier for Slack is https://slack.com, so only one Slack instance per tenant can use it unless you switch both sides to your workspace URL.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['microsoft', 'slack'],
  product: 'Microsoft Entra ID and Slack',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Needs Slack Business+ or Enterprise; no extra cost in Entra',
  freeToTry: false,
  worksWith: 'Microsoft Entra ID and a Slack Business+ workspace (December 2026); Enterprise organisations use org-level settings instead',
  licences: 'Slack Business+ or Enterprise. Microsoft Entra ID P1 if you want Conditional Access on Slack sign-ins.',
  roles: [{ role: 'Entra: Application Administrator or Cloud Application Administrator' }, { role: 'Slack: workspace owner' }],
  prerequisites: [
    { item: 'A Slack workspace at {{workspace}}.slack.com on Business+.' },
    { item: 'Members’ Slack email addresses matching their Entra email addresses.' },
    { item: 'A pilot group in Entra ({{pilotGroup}}) and at least two workspace owners.' },
  ],
  blastRadius: 'Changes how members of one Slack workspace sign in. While SSO is optional nobody is forced through Entra; once required, every member (and guests, unless excluded) must use it.',
  productionWarning: 'Don’t make SSO required until a pilot user has signed in through Entra. Members not assigned to the app in Entra can’t sign in once it’s required.',
  lockout: {
    beforeYouStart: 'Confirm at least two workspace owners can sign in with email and password (owners can bypass SSO), and keep SSO optional until testing is done.',
    undo: 'Sign in as a workspace owner with email and password, go to Admin → Workspace settings → Security → SSO & authentication and set Require SSO authentication back to optional. To remove SSO entirely, use Disable SSO Config on the same page.',
  },
  sceneSlug: 'guide-slack-sso',
  variables: [
    { key: 'workspace', label: 'Slack workspace subdomain', default: 'contoso-example', pattern: '^[a-z0-9-]{1,40}$' },
    { key: 'pilotGroup', label: 'Pilot group', default: 'Slack SSO pilot', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
  ],
  steps: [
    {
      key: 'entra-app',
      title: 'Add Slack in Entra with your workspace URLs',
      diagramFocus: ['entra'],
      why: 'The gallery app comes with the attributes Slack expects. The Reply URL is where Entra posts its SAML response for your workspace, and only assigned users and groups can sign in.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Enterprise apps' }, { item: 'New application' }],
        settings: [
          { setting: 'Gallery app', value: 'Slack' },
          { setting: 'Users and groups', value: '{{pilotGroup}}' },
          { setting: 'Identifier (Entity ID)', value: 'https://slack.com' },
          { setting: 'Reply URL', value: 'https://{{workspace}}.slack.com/sso/saml' },
          { setting: 'Sign on URL', value: 'https://{{workspace}}.slack.com' },
        ],
      },
      watchOut: 'If your tenant already has another Slack app using https://slack.com, use https://{{workspace}}.slack.com as the Identifier here and as Slack’s service provider issuer.',
      verify: { expected: 'Basic SAML Configuration shows the three values and {{pilotGroup}} is assigned.' },
      rollback: 'Delete the enterprise app.',
      sources: [S.ms],
    },
    {
      key: 'entra-values',
      title: 'Collect Entra’s details',
      diagramFocus: ['entra'],
      why: 'Slack needs the address to send people to, Entra’s identifier and the certificate that proves a response came from Entra. Microsoft says the claims Slack needs are already filled in.',
      portal: {
        breadcrumb: [{ item: 'The app' }, { item: 'Single sign-on' }, { item: 'Set up single sign-on with SAML' }],
        settings: [
          { setting: 'SAML Signing Certificate', value: 'Download Certificate (Base64)' },
          { setting: 'Set up Slack', value: 'Copy the Login URL and Microsoft Entra Identifier' },
        ],
      },
      verify: { expected: 'The certificate and both URLs saved in your notes.' },
      rollback: 'Nothing to undo.',
      sources: [S.ms],
    },
    {
      key: 'slack-saml',
      title: 'Configure SAML in Slack and test it',
      diagramFocus: ['slack', 'entra'],
      why: 'Slack checks the configuration against Entra before you turn anything on, so mistakes show up here rather than at sign-in.',
      portal: {
        breadcrumb: [{ item: 'Slack' }, { item: 'Admin' }, { item: 'Workspace settings' }, { item: 'Security' }, { item: 'SSO & authentication' }, { item: 'Configure SAML' }],
        settings: [
          { setting: 'SAML 2.0 Endpoint URL', value: 'The Login URL' },
          { setting: 'Identity Provider issuer URL', value: 'The Microsoft Entra Identifier' },
          { setting: 'Service provider issuer URL', value: 'https://slack.com (must match Entra’s Identifier)' },
          { setting: 'x.509 certificate', value: 'The certificate’s contents' },
          { setting: 'Test configuration', value: 'Must succeed, then Continue to Options' },
        ],
      },
      watchOut: 'If Entra shows error AADSTS75011, set AuthnContextClassRef in Slack to “Don’t send this value”, as Microsoft suggests.',
      verify: { expected: 'Slack reports the test configuration succeeded.' },
      rollback: 'Leave without turning SSO on.',
      sources: [S.slack, S.ms],
    },
    {
      key: 'optional',
      title: 'Turn SSO on as optional and test with a pilot user',
      diagramFocus: ['user', 'slack', 'entra'],
      why: 'Optional SSO lets pilot users sign in through Entra while everyone else carries on with email and password.',
      portal: {
        breadcrumb: [{ item: 'Configure SAML' }, { item: 'Options' }],
        settings: [
          { setting: 'SSO requirement', value: 'Optional' },
          { setting: 'Profile settings', value: 'Decide whether members can edit their email and display name' },
          { setting: 'Turn on SSO', value: 'Selected' },
        ],
      },
      watchOut: 'Test in a private window as a {{pilotGroup}} member by opening https://{{workspace}}.slack.com and choosing the SSO button.',
      verify: { expected: 'The pilot user is sent to the Microsoft sign-in page, completes MFA and lands in the workspace.' },
      rollback: 'Admin → Workspace settings → Security → SSO & authentication → Disable SSO Config. People already signed in stay signed in.',
      sources: [S.slack, S.ms, S.disable],
    },
    {
      key: 'require',
      title: 'Assign everyone and require SSO',
      diagramFocus: ['slack', 'owners'],
      why: 'Requiring SSO makes Entra the only way in for members, so leavers lose Slack when they’re disabled in Entra. Owners keep a password route for emergencies.',
      portal: {
        breadcrumb: [{ item: 'SSO & authentication' }],
        settings: [
          { setting: 'Entra assignments', value: 'Every group that uses Slack' },
          { setting: 'Require SSO authentication (Edit)', value: 'All members except guests (or all members if you have no guests)' },
          { setting: 'Owners and admins', value: 'Can still bypass SSO with email and password, and must use two-factor authentication to do so' },
        ],
      },
      watchOut: 'Members get an email to bind their Slack account to Entra; the link expires after 72 hours, so tell people before you switch.',
      verify: { expected: 'Members sign in only through Entra, a disabled Entra test user can’t sign in, and an owner can still sign in with email and password.' },
      rollback: 'Set Require SSO authentication back to optional.',
      sources: [S.slack, S.manage, S.twofa],
    },
  ],
  finalChecks: 'SSO is required for members, guests are handled as you chose, pilot and wider users sign in through Entra with MFA, and at least two owners can still sign in with email and password.',
  teardown: 'Make sure members have Slack passwords, select Disable SSO Config on the SSO & authentication page, and delete the enterprise app in Entra.',
  related: {
    tools: ['jwt-decoder', 'conditional-access-planner', 'entra-role-finder', 'cert-path-planner'],
    walkthroughs: ['saml-single-sign-on'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['entra-saml-sso-enterprise-app', 'atlassian-cloud-sso-entra-id', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'SAML single sign-on explained', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Conditional Access planner', href: '/apps/conditional-access-planner' },
  ],
  faqs: [
    { question: 'Which Slack plans support SAML SSO?', answer: 'Business+ and Enterprise. Slack also allows it on Free and Pro if a Salesforce org is connected.' },
    { question: 'Can owners still get in if Entra is down?', answer: 'Yes. Workspace and org owners can bypass SSO and sign in with their email address and password.' },
    { question: 'Do I need to create Slack users first?', answer: 'No. Slack creates users just in time, the first time they sign in through Entra.' },
    { question: 'What about guests?', answer: 'Choose “required for all members except guests” so guests can keep using email and password.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave). Lock-out risk (required SSO), so a draft for Chalks. From Microsoft Learn’s Slack tutorial and the Slack Help Center’s SAML set-up article (Business+ workspace path). Microsoft’s tutorial uses the older Settings & administration menu; this guide follows Slack’s current Admin → Workspace settings → Security path. Label check 14 Dec: Require SSO authentication and Disable SSO Config from Slack’s SSO settings and change-provider pages; owners bypassing SSO need 2FA. Not run here (no tenants).',
}
