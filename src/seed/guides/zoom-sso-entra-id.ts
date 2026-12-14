/**
 * SSO wave (content plan order 7, G5), guide 5: Microsoft Entra ID SAML single sign-on for Zoom on an approved vanity
 * URL, enforced for an associated domain only after testing, with an admin exempted. Lock-out draft.
 * Sources checked 14 Dec 2026:
 * - Zoom Support KB0064121, Configuring SSO with Microsoft Entra ID: the Zoom gallery app; Identifier = vanity URL without
 *   https:// (yourvanityurl.zoom.us); Reply URL https://<vanity>.zoom.us/saml/SSO; Sign on URL https://<vanity>.zoom.us;
 *   Certificate (Base 64); Login URL, Logout URL and Microsoft Entra Identifier; Zoom Admin > Advanced > Single Sign-On
 *   (zoom.us/account/sso): Sign-in page URL, Sign-out page URL (optional), Identity provider certificate, Issuer (IdP
 *   Entity ID), Service Provider (SP) Entity ID (vanity URL without https), Binding HTTP-Post; SAML response mapping
 *   (email, givenname, surname claims; groups optional); assign with a role type Basic, Licensed or On-Prem; optional SCIM
 *   needs an associated domain.
 * - Microsoft Learn, Zoom tutorial (updated June 2026): same Entra values and certificate; Microsoft's Zoom-side table
 *   says HTTP-Redirect and SHA-256. Zoom's own article (HTTP-Post) is followed here and the difference noted.
 * - Zoom Library, SSO field guide: an approved vanity URL is needed before SSO; enforcing SSO needs the email domain
 *   associated and managed; enforce on the Security page under Sign-in Methods; users (for example an admin) can be
 *   exempted from enforced SSO and exempt admins can still sign in at admin.zoom.us during a lockout; response logs (kept
 *   seven days) on the SSO page's Response Log tab; "does not match the current SSO Settings" means a stale certificate or
 *   issuer.
 * Not run here (no tenants).
 */
import type { GuideSeed } from '.'

const S = {
  zoom: { title: 'Configuring single sign-on with Microsoft Entra ID (Zoom Support)', url: 'https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0064121' },
  ms: { title: 'Configure Zoom for single sign-on with Microsoft Entra ID (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/entra/identity/saas-apps/zoom-tutorial' },
  configure: { title: 'Configuring with single sign-on (SSO) (Zoom Support)', url: 'https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0060673' },
  domains: { title: 'Getting started with associated domains (Zoom Support)', url: 'https://support.zoom.com/hc/en/article?id=zm_kb&sysparm_article=KB0066259' },
  field: { title: 'SSO field guide (Zoom Library)', url: 'https://library.zoom.com/admin-corner/account-and-endpoint-management/sso-field-guide' },
}

export const zoomSsoEntraId: GuideSeed = {
  slug: 'zoom-sso-entra-id',
  title: 'Zoom single sign-on with Microsoft Entra ID',
  summary: 'Put Zoom behind Microsoft Entra ID with SAML on your approved vanity URL. Add the gallery app, enter Entra’s details on Zoom’s Single Sign-On page, read the response log on a first sign-in, and only then require SSO for your associated domain, with an admin exempted as the way back in.',
  outcome: 'By the end people on your domain sign in to Zoom through Entra, under your Conditional Access and MFA, and new users get the Zoom licence type you assign in Entra.',
  inShort: 'Get a vanity URL approved and your email domain associated in Zoom. In Entra, add the “Zoom” app with Identifier set to your vanity URL without https://, Reply URL …/saml/SSO and Sign on URL set to the vanity URL, assign a pilot group with a Basic or Licensed role, and download the Base64 certificate. On Zoom’s Single Sign-On page, enter the Login URL, Entra Identifier as Issuer, the certificate and HTTP-Post binding. Test a sign-in, check the response log, exempt an admin, then require SSO for the domain.',
  keyPoints: [
    { point: 'SSO needs an approved Zoom vanity URL; requiring SSO also needs your email domain associated with the Zoom account.' },
    { point: 'Exempt at least one admin from enforced SSO: exempt admins can still sign in at admin.zoom.us if the SSO set-up breaks.' },
    { point: 'Entra’s app role sets the Zoom user type for new users (Basic, Licensed or On-Prem); Zoom says not to use the legacy Corp and Pro roles.' },
    { point: 'Turn on response logs on Zoom’s SSO page while testing; they show exactly what Entra sent for seven days.' },
    { point: 'Microsoft’s tutorial says HTTP-Redirect binding; Zoom’s own Entra article says HTTP-Post. This guide follows Zoom’s.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['microsoft', 'zoom'],
  product: 'Microsoft Entra ID and Zoom Workplace',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Needs a Zoom Business, Education or Enterprise account with an approved vanity URL; no extra cost in Entra',
  freeToTry: false,
  worksWith: 'Microsoft Entra ID and a Zoom account with an approved vanity URL (December 2026)',
  licences: 'A Zoom Business, Education or Enterprise account with an approved vanity URL. Microsoft Entra ID P1 if you want Conditional Access on Zoom sign-ins.',
  roles: [{ role: 'Entra: Application Administrator or Cloud Application Administrator' }, { role: 'Zoom: account owner or admin with SSO and security settings' }],
  prerequisites: [
    { item: 'An approved vanity URL ({{vanity}}.zoom.us) and, before enforcing, your email domain ({{domain}}) associated with the Zoom account.' },
    { item: 'A pilot group in Entra ({{pilotGroup}}) whose members use {{domain}} addresses in Zoom.' },
    { item: 'A second Zoom admin to exempt from enforced SSO.' },
  ],
  blastRadius: 'Adds SSO as a sign-in option for your Zoom account. Nobody is forced through Entra until you require SSO for the associated domain; then everyone on that domain is, except exempted users.',
  productionWarning: 'Don’t require SSO until a pilot sign-in works and an admin is exempted. If the certificate or issuer is wrong, every enforced user on the domain is locked out.',
  lockout: {
    beforeYouStart: 'Add a second Zoom admin under Specify users who can bypass SSO sign-in, keep a work email sign-in method enabled for them, and check they can sign in at admin.zoom.us with a password before you require SSO.',
    undo: 'Sign in as the exempted admin at admin.zoom.us, go to Admin Center → Security and trust → General → Sign-in Methods and untick Require users to sign in with SSO if their e-mail address belongs to one of the domains below. If no admin can get in, contact Zoom Support.',
  },
  sceneSlug: 'guide-zoom-sso',
  variables: [
    { key: 'vanity', label: 'Zoom vanity URL subdomain', default: 'contoso-example', pattern: '^[a-z0-9-]{1,40}$' },
    { key: 'domain', label: 'Associated email domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'pilotGroup', label: 'Pilot group', default: 'Zoom SSO pilot', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
  ],
  steps: [
    {
      key: 'zoom-prep',
      title: 'Check the vanity URL and associated domain',
      diagramFocus: ['zoom'],
      why: 'Zoom only offers SSO on an approved vanity URL, and you can only require SSO for a domain that’s associated and managed in your account.',
      portal: {
        breadcrumb: [{ item: 'Zoom web portal' }, { item: 'Account Profile' }],
        settings: [
          { setting: 'Vanity URL', value: '{{vanity}}.zoom.us, approved' },
          { setting: 'Associated domains', value: '{{domain}}, approved, with Manage users with the same domain on (needed to require SSO)' },
        ],
      },
      watchOut: 'Vanity URLs and associated domains are approved by Zoom, which can take time. Request them first.',
      verify: { expected: 'The vanity URL shows as approved and Advanced → Single Sign-On is available.' },
      rollback: 'Nothing to undo.',
      sources: [S.configure, S.domains, S.field],
    },
    {
      key: 'entra-app',
      title: 'Add Zoom in Entra with your vanity URL',
      diagramFocus: ['entra'],
      why: 'The gallery app carries Zoom’s SAML settings. The Identifier and Reply URL point at your vanity URL, and the role you assign decides what kind of Zoom user a new person becomes.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Enterprise apps' }, { item: 'New application' }],
        settings: [
          { setting: 'Gallery app', value: 'Zoom (rename it if you have other Zoom apps)' },
          { setting: 'Identifier (Entity ID)', value: '{{vanity}}.zoom.us (no https://)' },
          { setting: 'Reply URL', value: 'https://{{vanity}}.zoom.us/saml/SSO' },
          { setting: 'Sign on URL', value: 'https://{{vanity}}.zoom.us' },
          { setting: 'Users and groups', value: '{{pilotGroup}} with the role Basic or Licensed' },
          { setting: 'SAML Signing Certificate', value: 'Download Certificate (Base64)' },
          { setting: 'Set up Zoom', value: 'Copy the Login URL, Logout URL and Microsoft Entra Identifier' },
        ],
      },
      watchOut: 'Don’t use the legacy Corp or Pro roles; Zoom says to use Basic, Licensed or On-Prem.',
      verify: { expected: 'Basic SAML Configuration shows the three values, {{pilotGroup}} is assigned with a role, and the certificate and URLs are saved.' },
      rollback: 'Delete the enterprise app.',
      sources: [S.zoom, S.ms],
    },
    {
      key: 'zoom-saml',
      title: 'Enter Entra’s details on Zoom’s Single Sign-On page',
      diagramFocus: ['zoom'],
      why: 'Zoom needs Entra’s sign-in address, identifier and signing certificate to trust responses, and its own entity ID must match what Entra was given.',
      portal: {
        breadcrumb: [{ item: 'Zoom web portal' }, { item: 'Admin' }, { item: 'Advanced' }, { item: 'Single Sign-On' }],
        settings: [
          { setting: 'Sign-in page URL', value: 'The Login URL' },
          { setting: 'Sign-out page URL', value: 'The Logout URL (optional)' },
          { setting: 'Identity provider certificate', value: 'The text between BEGIN and END CERTIFICATE' },
          { setting: 'Issuer (IdP Entity ID)', value: 'The Microsoft Entra Identifier' },
          { setting: 'Service Provider (SP) Entity ID', value: '{{vanity}}.zoom.us' },
          { setting: 'Binding', value: 'HTTP-Post' },
          { setting: 'Save response logs', value: 'On while testing' },
        ],
      },
      verify: { expected: 'Save Changes succeeds and the page shows the vanity URL’s SSO configuration.' },
      rollback: 'Turn off Allow users to sign in with Single Sign-On (SSO) under Admin Center → Security and trust → General → Sign-in Methods.',
      sources: [S.zoom, S.field, S.domains],
    },
    {
      key: 'mapping-test',
      title: 'Map attributes and test a pilot sign-in',
      diagramFocus: ['user', 'zoom', 'entra'],
      why: 'Response mapping fills users’ Zoom profiles from Entra’s claims. Testing with a pilot user and reading the response log shows exactly what arrived before anyone is forced to use it.',
      portal: {
        breadcrumb: [{ item: 'Single Sign-On' }, { item: 'SAML Response Mapping' }],
        settings: [
          { setting: 'Email, first name, last name', value: 'The emailaddress, givenname and surname claim URIs from Zoom’s article' },
          { setting: 'Test', value: 'A {{pilotGroup}} member opens https://{{vanity}}.zoom.us in a private window and signs in with SSO' },
          { setting: 'Response Log tab', value: 'Check the asserted values' },
        ],
      },
      watchOut: 'A log message saying a value “does not match the current SSO Settings” means the certificate or issuer is out of date.',
      verify: { expected: 'The pilot user lands in Zoom signed in, and the response log shows their {{domain}} email.' },
      rollback: 'Nothing to undo.',
      sources: [S.zoom, S.field],
    },
    {
      key: 'enforce',
      title: 'Exempt an admin, then require SSO for the domain',
      diagramFocus: ['zoom', 'admins'],
      why: 'Requiring SSO sends everyone on the associated domain to Entra on every platform. An exempted admin can still sign in at admin.zoom.us to fix things if SSO breaks.',
      portal: {
        breadcrumb: [{ item: 'Zoom web portal' }, { item: 'Admin Center' }, { item: 'Security and trust' }, { item: 'General' }, { item: 'Sign-in Methods' }],
        settings: [
          { setting: 'Allow users to sign in with Single Sign-On (SSO)', value: 'On' },
          { setting: 'Require users to sign in with SSO if their e-mail address belongs to one of the domains below', value: 'Ticked; Select Domains → {{domain}}' },
          { setting: 'Specify users who can bypass SSO sign-in', value: '+ Add Users → your second admin’s email address (keep work email sign-in enabled for them)' },
          { setting: 'Entra assignments', value: 'Every group that uses Zoom' },
        ],
      },
      watchOut: 'Assign everyone in Entra before you require SSO: people on {{domain}} who aren’t assigned can’t sign in once it’s enforced.',
      verify: { expected: 'Users on {{domain}} are redirected to Entra; the exempted admin signs in at admin.zoom.us with a password.' },
      rollback: 'Untick Require users to sign in with SSO… and Save.',
      sources: [S.domains, S.field],
    },
  ],
  finalChecks: 'SSO is required for {{domain}}, users sign in through Entra with MFA, new users get the role assigned in Entra, response logs are turned off again, and an exempted admin can still sign in at admin.zoom.us.',
  teardown: 'Untick the SSO requirement, turn off Allow users to sign in with Single Sign-On (SSO), and delete the enterprise app in Entra.',
  related: {
    tools: ['jwt-decoder', 'conditional-access-planner', 'entra-role-finder', 'cert-path-planner'],
    walkthroughs: ['saml-single-sign-on'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['entra-saml-sso-enterprise-app', 'slack-sso-entra-id', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'SAML single sign-on explained', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Conditional Access planner', href: '/apps/conditional-access-planner' },
  ],
  faqs: [
    { question: 'Do I need a vanity URL for Zoom SSO?', answer: 'Yes. Zoom only lets you configure SSO once a vanity URL has been approved for the account.' },
    { question: 'How do I avoid locking everyone out?', answer: 'Exempt at least one admin from enforced SSO. Exempt admins can still sign in at admin.zoom.us to fix a broken configuration.' },
    { question: 'What Zoom licence do new SSO users get?', answer: 'The role you assign in Entra (Basic, Licensed or On-Prem) sets the user type; mappings in Zoom can also assign licences.' },
    { question: 'HTTP-Post or HTTP-Redirect?', answer: 'Microsoft’s tutorial says HTTP-Redirect; Zoom’s own Entra article says HTTP-Post. This guide follows Zoom’s article.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave). Lock-out risk (enforced SSO for a domain), so a draft for Chalks. From Zoom Support KB0064121 (Entra ID), Microsoft Learn’s Zoom tutorial and the Zoom Library SSO field guide (vanity URL, associated domain, enforcement, exemptions, response logs). Microsoft and Zoom disagree on the binding (Redirect vs Post); Zoom’s article is followed. Label check 14 Dec: vanity URL on the Account Profile page (KB0060673); the Sign-in Methods labels, Select Domains and Specify users who can bypass SSO sign-in from Zoom’s associated domains article (KB0066259), which also says up to 1,000 users can bypass SSO. Not run here (no tenants).',
}
