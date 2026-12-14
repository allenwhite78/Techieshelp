/**
 * SSO wave (content plan order 7, G5), guide 3: Microsoft Entra ID SAML single sign-on for Atlassian Cloud (Jira,
 * Confluence and the rest), tested on a separate authentication policy before the default one. Lock-out draft.
 * Sources checked 14 Dec 2026:
 * - Microsoft Learn, Atlassian Cloud tutorial (updated 26 May 2026): gallery app "Atlassian Cloud"; Atlassian
 *   Administration Security > Identity providers > Microsoft Entra ID, Directory name, Add, Set up SAML single sign-on;
 *   Entra Login URL → Identity provider SSO URL, Microsoft Entra Identifier → Identity provider Entity ID, Certificate
 *   (Base64); Atlassian's Service provider entity URL → Entra Identifier, Service provider assertion consumer service URL →
 *   Reply URL; Unique User Identifier user.mail (with Microsoft 365 licences) or the emailaddress claim from
 *   user.userprincipalname (without); enforce SSO on a subset first with a separate authentication policy.
 * - Atlassian Support, Configure SAML single sign-on with an identity provider: Atlassian Guard Standard and organisation
 *   admin; verify a domain, add an identity provider directory, link verified domains; Security > User security >
 *   Identity providers > the directory > Set up SAML single sign-on; Identity provider Entity ID, Identity provider SSO
 *   URL, Public x509 Certificate; a temporary account on an unverified domain isn't redirected (keep it as backup access);
 *   test in an incognito window; SSO applies only to accounts on verified domains; test with a policy via Edit > Enforce
 *   single sign-on; removal via View SAML configuration > Delete configuration once no policy uses SAML; users who joined
 *   after SAML must reset passwords.
 * - Atlassian Support, Authentication policy settings (Security > User security > Authentication policies, Edit,
 *   Enforce single sign-on).
 * Not run here (no tenants).
 */
import type { GuideSeed } from '.'

const S = {
  ms: { title: 'Configure Atlassian Cloud for single sign-on with Microsoft Entra ID (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/entra/identity/saas-apps/atlassian-cloud-tutorial' },
  saml: { title: 'Configure SAML single sign-on with an identity provider (Atlassian Support)', url: 'https://support.atlassian.com/security-and-access-policies/docs/configure-saml-single-sign-on-with-an-identity-provider/' },
  disconnect: { title: 'Disconnect your identity provider (Atlassian Support)', url: 'https://support.atlassian.com/provisioning-users/docs/disconnect-your-identity-provider/' },
  policies: { title: 'Authentication policy settings for your organizations (Atlassian Support)', url: 'https://support.atlassian.com/security-and-access-policies/docs/authentication-policy-settings-for-your-organizations/' },
}

export const atlassianCloudSsoEntraId: GuideSeed = {
  slug: 'atlassian-cloud-sso-entra-id',
  title: 'Atlassian Cloud single sign-on with Microsoft Entra ID',
  summary: 'Put Jira, Confluence and the rest of Atlassian Cloud behind Microsoft Entra ID with SAML. Keep a backup admin on an unverified domain, swap SAML details between Atlassian Administration and Entra, and enforce SSO on a test authentication policy before the default one.',
  outcome: 'By the end people on your verified domains sign in to Atlassian Cloud through Entra, under your Conditional Access and MFA, rolled out one authentication policy at a time.',
  inShort: 'Verify your domain and add a Microsoft Entra ID identity provider directory in Atlassian Administration. In Entra, add the “Atlassian Cloud” app, assign a pilot group and copy the Login URL, Microsoft Entra Identifier and Base64 certificate into Atlassian’s SAML details. Copy Atlassian’s service provider entity URL and ACS URL back into Entra, map the identifier to the user’s email, then enforce SSO on a test authentication policy before the default one.',
  keyPoints: [
    { point: 'SAML SSO in Atlassian Cloud needs Atlassian Guard Standard (included with Enterprise plans) and at least one verified domain.' },
    { point: 'SSO applies only to accounts on verified domains, so an org admin account on an unverified domain is your way back in if SAML breaks.' },
    { point: 'Enforce SSO on a separate test authentication policy first; the default policy comes last.' },
    { point: 'The SAML name identifier must match the Atlassian account email: user.mail where users have Microsoft 365 mailboxes.' },
    { point: 'If you remove SAML later, users who joined after it was enabled need to reset their passwords.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['microsoft', 'atlassian'],
  product: 'Microsoft Entra ID and Atlassian Cloud',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'Needs Atlassian Guard Standard (a paid add-on, included with Atlassian Enterprise plans)',
  freeToTry: false,
  worksWith: 'Microsoft Entra ID and Atlassian Cloud organisations with Atlassian Guard Standard (December 2026)',
  licences: 'Atlassian Guard Standard. Microsoft Entra ID P1 if you want Conditional Access on Atlassian sign-ins.',
  roles: [{ role: 'Entra: Application Administrator or Cloud Application Administrator' }, { role: 'Atlassian: organisation admin' }],
  prerequisites: [
    { item: 'A verified domain ({{domain}}) in Atlassian Administration, and an identity provider directory for Microsoft Entra ID with that domain linked.' },
    { item: 'An organisation admin account on a domain you haven’t verified, kept as backup access.' },
    { item: 'A pilot group in Entra ({{pilotGroup}}) and a test authentication policy in Atlassian with the same people in it.' },
  ],
  blastRadius: 'Saving the SAML configuration applies it to the organisation, but users are only forced through Entra by authentication policies that enforce SSO. Existing sessions aren’t signed out.',
  productionWarning: 'Don’t enforce SSO on the default authentication policy until the test policy works. Accounts on verified domains that aren’t in Entra can’t sign in once SSO is enforced for them.',
  lockout: {
    beforeYouStart: 'Create an organisation admin account on an unverified domain (it isn’t redirected to SSO) and test that it can sign in. Keep the pilot in a separate authentication policy.',
    undo: 'In Security → User security → Authentication policies, turn off Enforce single sign-on on the affected policy. To remove SAML entirely, take it off every policy, then Identity providers → the directory → View SAML configuration → Delete configuration.',
  },
  sceneSlug: 'guide-atlassian-sso',
  variables: [
    { key: 'domain', label: 'Verified domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'pilotGroup', label: 'Pilot group / test policy', default: 'Atlassian SSO pilot', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
  ],
  steps: [
    {
      key: 'atlassian-prep',
      title: 'Prepare Atlassian: domain, directory and a backup admin',
      diagramFocus: ['atlassian', 'backup'],
      why: 'Atlassian only applies SSO to accounts on verified domains, through an identity provider directory those domains are linked to. An admin on an unverified domain isn’t redirected, so it can always sign in to fix things.',
      portal: {
        breadcrumb: [{ item: 'Atlassian Administration' }, { item: 'Security' }, { item: 'User security' }, { item: 'Identity providers' }],
        settings: [
          { setting: 'Domains', value: '{{domain}} verified' },
          { setting: 'Identity provider', value: 'Microsoft Entra ID, with a Directory name' },
          { setting: 'Linked domains', value: '{{domain}}' },
          { setting: 'Backup access', value: 'An organisation admin on an unverified domain' },
        ],
      },
      verify: { expected: 'The Microsoft Entra ID directory listed with {{domain}} linked, and the backup admin can sign in.' },
      rollback: 'Disconnect the identity provider (Atlassian deletes its directory and moves its users and linked domains back to the local directory).',
      sources: [S.saml, S.ms, S.disconnect],
    },
    {
      key: 'entra-app',
      title: 'Add Atlassian Cloud in Entra and collect its details',
      diagramFocus: ['entra'],
      why: 'The gallery app provides the signing certificate and URLs Atlassian needs. Only users and groups assigned to it can sign in through Entra.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Enterprise apps' }, { item: 'New application' }],
        settings: [
          { setting: 'Gallery app', value: 'Atlassian Cloud' },
          { setting: 'Users and groups', value: '{{pilotGroup}}' },
          { setting: 'Single sign-on', value: 'SAML' },
          { setting: 'Copy', value: 'Login URL, Microsoft Entra Identifier, Certificate (Base64)' },
        ],
      },
      verify: { expected: 'The app with {{pilotGroup}} assigned, and the two URLs and certificate saved.' },
      rollback: 'Delete the enterprise app.',
      sources: [S.ms],
    },
    {
      key: 'atlassian-saml',
      title: 'Add the SAML details in Atlassian',
      diagramFocus: ['atlassian'],
      why: 'Atlassian needs to know where to send users and how to check Entra’s signature. Saving shows the service provider URLs that Entra needs in return.',
      portal: {
        breadcrumb: [{ item: 'Identity providers' }, { item: 'Your directory' }, { item: 'Set up SAML single sign-on' }],
        settings: [
          { setting: 'Identity provider Entity ID', value: 'The Microsoft Entra Identifier' },
          { setting: 'Identity provider SSO URL', value: 'The Login URL' },
          { setting: 'Public x509 certificate', value: 'The certificate, starting -----BEGIN CERTIFICATE-----' },
          { setting: 'After saving: copy', value: 'Service provider entity URL and Service provider assertion consumer service URL' },
        ],
      },
      watchOut: 'Saving applies SAML to the organisation, but no one is forced through it until an authentication policy enforces SSO.',
      verify: { expected: 'The SAML configuration saved and the two service provider URLs shown.' },
      rollback: 'View SAML configuration → Delete configuration (while no policy uses it).',
      sources: [S.saml, S.ms],
    },
    {
      key: 'entra-basic',
      title: 'Finish Entra’s SAML configuration and claims',
      diagramFocus: ['entra', 'atlassian'],
      why: 'Entra has to post its response to Atlassian’s ACS URL for Atlassian’s entity, and name the user by the email their Atlassian account uses.',
      portal: {
        breadcrumb: [{ item: 'The app' }, { item: 'Single sign-on' }, { item: 'Basic SAML Configuration' }],
        settings: [
          { setting: 'Identifier (Entity ID)', value: 'Service provider entity URL (default)' },
          { setting: 'Reply URL', value: 'Service provider assertion consumer service URL (default)' },
          { setting: 'Unique User Identifier, users with Microsoft 365 licences', value: 'user.mail' },
          { setting: 'Without Microsoft 365 licences', value: 'The emailaddress claim from user.userprincipalname, as Microsoft describes' },
        ],
      },
      verify: { expected: 'Basic SAML Configuration shows Atlassian’s two URLs and the claims carry the user’s email.' },
      rollback: 'Clear the values (the app stops working until set again).',
      sources: [S.ms],
    },
    {
      key: 'test-policy',
      title: 'Enforce SSO on a test authentication policy',
      diagramFocus: ['user', 'atlassian', 'entra'],
      why: 'Authentication policies decide who must use SSO. A test policy with only the pilot users limits any mistake to them.',
      portal: {
        breadcrumb: [{ item: 'Security' }, { item: 'User security' }, { item: 'Authentication policies' }],
        settings: [
          { setting: 'Test policy', value: '{{pilotGroup}}, with the pilot users as members' },
          { setting: 'Edit → Enforce single sign-on', value: 'On' },
        ],
      },
      watchOut: 'Test in a new private window with a pilot user’s {{domain}} account. Keep your own admin session open in another browser.',
      verify: { expected: 'A pilot user is sent to the Microsoft sign-in page and lands in Jira or Confluence; the backup admin still signs in with a password.' },
      rollback: 'Edit the test policy and turn off Enforce single sign-on.',
      sources: [S.policies, S.saml, S.ms],
    },
    {
      key: 'rollout',
      title: 'Widen the rollout to the default policy',
      diagramFocus: ['atlassian', 'backup'],
      why: 'Once the pilot works, assign the rest of the users in Entra and enforce SSO on the default authentication policy. Just-in-time provisioning needs SSO enforced on the default policy.',
      portal: {
        breadcrumb: [{ item: 'Authentication policies' }, { item: 'Default policy' }],
        settings: [
          { setting: 'Entra assignments', value: 'Every group that uses Atlassian' },
          { setting: 'Default policy → Enforce single sign-on', value: 'On' },
          { setting: 'Backup admin', value: 'Left on the unverified domain' },
        ],
      },
      watchOut: 'If a user’s email changes in Entra but not in Atlassian, their next SSO sign-in creates a second Atlassian account with no app access. Change both together.',
      verify: { expected: 'Users across {{domain}} sign in through Entra; the backup admin still signs in directly.' },
      rollback: 'Turn off Enforce single sign-on on the default policy.',
      sources: [S.saml, S.policies],
    },
  ],
  finalChecks: 'SSO is enforced on the policies you intended, pilot and default users sign in through Entra with MFA, and an organisation admin on an unverified domain can still sign in with a password.',
  teardown: 'Turn off Enforce single sign-on on every policy, delete the SAML configuration in Atlassian, delete the enterprise app in Entra, and tell users who joined after SAML to reset their passwords.',
  related: {
    tools: ['jwt-decoder', 'conditional-access-planner', 'entra-role-finder', 'cert-path-planner'],
    walkthroughs: ['saml-single-sign-on'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['entra-saml-sso-enterprise-app', 'github-enterprise-sso-entra-id', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'SAML single sign-on explained', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Conditional Access planner', href: '/apps/conditional-access-planner' },
  ],
  faqs: [
    { question: 'Do I need Atlassian Guard for SAML SSO?', answer: 'Yes. SAML single sign-on in Atlassian Cloud needs Atlassian Guard Standard, which is included with Enterprise plans.' },
    { question: 'Which accounts does SSO apply to?', answer: 'Only accounts on your verified domains, and only once an authentication policy they’re in enforces single sign-on.' },
    { question: 'How do I get back in if SAML breaks?', answer: 'Sign in with an organisation admin account on an unverified domain, which isn’t redirected, and turn off Enforce single sign-on or delete the SAML configuration.' },
    { question: 'What happens if I remove SAML later?', answer: 'Users who existed before SAML can use their old passwords; users who joined after it was enabled need to reset theirs.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave). Lock-out risk (enforced SSO), so a draft for Chalks. From Microsoft Learn’s Atlassian Cloud tutorial and Atlassian Support’s SAML and authentication policy pages. Microsoft still calls the prerequisite Atlassian Access; Atlassian’s own pages call it Atlassian Guard Standard, which this guide uses. Label check 14 Dec: every path and field matched to Atlassian’s SAML, authentication policy and disconnect pages. Not run here (no tenants).',
}
