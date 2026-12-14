/**
 * SSO wave (content plan order 7, G5), guide 2: Microsoft Entra ID SAML single sign-on for a GitHub Enterprise Cloud
 * organisation, tested before it's enforced. Enforcing removes members without a linked identity, so a lock-out draft.
 * Sources checked 14 Dec 2026:
 * - Microsoft Learn, GitHub Enterprise Cloud - Organization tutorial: prerequisites (Application Administrator, Cloud
 *   Application Administrator or Application Owner; an organisation on GitHub Enterprise Cloud); gallery app
 *   "GitHub Enterprise Cloud - Organization"; Identifier https://github.com/orgs/<org>, Reply URL
 *   https://github.com/orgs/<org>/saml/consume, Sign on URL https://github.com/orgs/<org>/sso; map the Unique User
 *   Identifier to user.mail; download Certificate (Base64); on GitHub paste Login URL as Sign on URL, the Microsoft Entra
 *   Identifier as Issuer, the certificate; change RSA-SHA1/SHA1 to RSA-SHA256/SHA256; Test SAML configuration; Save.
 * - GitHub Docs, enabling and testing SAML SSO for your organisation: Settings > Authentication security > Enable SAML
 *   authentication; Sign on URL, Issuer (needed for team synchronisation), Public Certificate (expiry not enforced; a
 *   regenerated certificate not updated gives "digest mismatch"); signature and digest methods; Test SAML configuration
 *   must pass before saving; leave Require SAML SSO unticked while testing; enforcing removes members who haven't
 *   authenticated through the IdP; outside collaborators aren't required to use SSO; download recovery codes; disabling
 *   SAML removes linked identities; OAuth and GitHub App authorisations may need re-authorising.
 * Not run here (no Entra tenant or GitHub Enterprise Cloud organisation).
 */
import type { GuideSeed } from '.'

const S = {
  ms: { title: 'Configure GitHub Enterprise Cloud - Organization for SSO (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/entra/identity/saas-apps/github-tutorial' },
  gh: { title: 'Enabling and testing SAML single sign-on for your organization (GitHub Docs)', url: 'https://docs.github.com/en/enterprise-cloud@latest/organizations/managing-saml-single-sign-on-for-your-organization/enabling-and-testing-saml-single-sign-on-for-your-organization' },
  pat: { title: 'Authorizing a personal access token for use with single sign-on (GitHub Docs)', url: 'https://docs.github.com/en/enterprise-cloud@latest/authentication/authenticating-with-single-sign-on/authorizing-a-personal-access-token-for-use-with-single-sign-on' },
  members: { title: 'Viewing and managing a member’s SAML access to your organization (GitHub Docs)', url: 'https://docs.github.com/en/enterprise-cloud@latest/organizations/granting-access-to-your-organization-with-saml-single-sign-on/viewing-and-managing-a-members-saml-access-to-your-organization' },
}

export const githubEnterpriseSsoEntraId: GuideSeed = {
  slug: 'github-enterprise-sso-entra-id',
  title: 'GitHub Enterprise Cloud SAML SSO with Microsoft Entra ID',
  summary: 'Put a GitHub Enterprise Cloud organisation behind Microsoft Entra ID with SAML single sign-on. Add the gallery app, map the identity to the user’s email, and enter Entra’s details in GitHub with SHA-256 signing. Test before enforcing, keep the recovery codes, then require SSO once every member has linked their identity.',
  outcome: 'By the end access to the organisation’s repositories needs a current Entra sign-in, under your Conditional Access and MFA, and leavers lose access as soon as they’re disabled in Entra.',
  inShort: 'In Entra, add “GitHub Enterprise Cloud - Organization”, assign the developers’ group, and set Identifier, Reply URL and Sign on URL to your organisation’s https://github.com/orgs/… address, its /saml/consume URL and its /sso URL. Map the unique user identifier to user.mail and download the Base64 certificate. In GitHub, Settings → Authentication security → Enable SAML authentication with the Login URL, the Microsoft Entra Identifier as Issuer, the certificate and RSA-SHA256/SHA256. Pass Test SAML configuration, save and download the recovery codes. Tick Require SAML SSO only when everyone has linked.',
  keyPoints: [
    { point: 'Turn SAML on first and enforce later: enforcing removes organisation members who haven’t authenticated through Entra.' },
    { point: 'Download the recovery codes when you enable SAML: they get owners into the organisation if Entra is unavailable.' },
    { point: 'Switch GitHub’s signature and digest methods from SHA1 to SHA-256, as Microsoft’s tutorial says.' },
    { point: 'GitHub doesn’t enforce the certificate’s expiry, but if Entra rolls the certificate and GitHub isn’t updated, sign-ins fail with a digest mismatch.' },
    { point: 'Outside collaborators don’t have to use SSO, so review them separately.' },
    { point: 'Members must authorise personal access tokens (classic) and SSH keys for SSO after linking, or scripts stop reaching the organisation.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['microsoft', 'github'],
  product: 'Microsoft Entra ID and GitHub Enterprise Cloud',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Needs GitHub Enterprise Cloud (SAML SSO isn’t available on other GitHub plans); no extra cost in Entra',
  freeToTry: false,
  worksWith: 'Microsoft Entra ID, a GitHub Enterprise Cloud organisation with organisation-level SAML (December 2026)',
  licences: 'GitHub Enterprise Cloud. Microsoft Entra ID P1 if you want Conditional Access on GitHub sign-ins.',
  roles: [{ role: 'Entra: Application Administrator or Cloud Application Administrator' }, { role: 'GitHub: organisation owner' }],
  prerequisites: [
    { item: 'A GitHub Enterprise Cloud organisation ({{org}}) and its owners’ accounts.' },
    { item: 'An Entra group of the people who should be members ({{devGroup}}), with a mail attribute set on every user.' },
    { item: 'A plan to tell members they must authorise SSO (and re-authorise tokens and apps) before you enforce it.' },
  ],
  blastRadius: 'Adds SAML to one GitHub organisation. Enabling changes nothing for members until they’re asked to authenticate; enforcing removes members who haven’t linked an Entra identity.',
  productionWarning: 'Don’t tick Require SAML SSO until the people page shows every member with a linked identity. Members removed by enforcement have to be re-invited.',
  lockout: {
    beforeYouStart: 'Make sure at least two organisation owners exist, download and store the recovery codes as soon as SAML is enabled, and keep Require SAML SSO off until testing and linking are done.',
    undo: 'Untick Require SAML SSO to stop enforcement. If Entra is unavailable, an owner uses a recovery code to get in. Disabling SAML altogether removes every linked identity, so members would need to link again later.',
  },
  sceneSlug: 'guide-github-sso',
  variables: [
    { key: 'org', label: 'GitHub organisation name', default: 'contoso-example', pattern: '^[A-Za-z0-9-]{1,39}$' },
    { key: 'devGroup', label: 'Entra group for members', default: 'GitHub developers', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
  ],
  steps: [
    {
      key: 'entra-app',
      title: 'Add the GitHub app in Entra and set its SAML URLs',
      diagramFocus: ['entra'],
      why: 'The gallery app is preset for GitHub’s organisation-level SAML. Its three URLs point at your organisation’s SAML endpoints on GitHub, and only assigned users and groups can sign in through it.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Enterprise apps' }, { item: 'New application' }],
        settings: [
          { setting: 'Gallery app', value: 'GitHub Enterprise Cloud - Organization' },
          { setting: 'Users and groups', value: '{{devGroup}}' },
          { setting: 'Identifier (Entity ID)', value: 'https://github.com/orgs/{{org}}' },
          { setting: 'Reply URL', value: 'https://github.com/orgs/{{org}}/saml/consume' },
          { setting: 'Sign on URL', value: 'https://github.com/orgs/{{org}}/sso' },
        ],
      },
      watchOut: 'Check the URLs against what GitHub shows on its Authentication security page; the organisation name is case-insensitive but must be exact.',
      verify: { expected: 'Basic SAML Configuration shows the three URLs and {{devGroup}} is assigned.' },
      rollback: 'Delete the enterprise app.',
      sources: [S.ms],
    },
    {
      key: 'claims-cert',
      title: 'Map the identity to email and download the certificate',
      diagramFocus: ['entra'],
      why: 'GitHub expects the SAML name ID to be the user’s email, while Entra defaults to the UPN. The Base64 certificate is what GitHub uses to check that responses really come from Entra.',
      portal: {
        breadcrumb: [{ item: 'The app' }, { item: 'Single sign-on' }],
        settings: [
          { setting: 'Attributes & Claims → Unique User Identifier', value: 'user.mail' },
          { setting: 'SAML Signing Certificate', value: 'Download Certificate (Base64)' },
          { setting: 'Set up GitHub', value: 'Copy the Login URL and Microsoft Entra Identifier' },
        ],
      },
      verify: { expected: 'user.mail as the Unique User Identifier, and the certificate and two URLs saved.' },
      rollback: 'Set the Unique User Identifier back to user.userprincipalname.',
      sources: [S.ms],
    },
    {
      key: 'github-saml',
      title: 'Enable and test SAML on GitHub, without enforcing',
      diagramFocus: ['github', 'entra'],
      why: 'Enabling SAML lets members link their Entra identity while nobody is removed. The Issuer is optional on GitHub but needed for team synchronisation, so set it. Test SAML configuration has to pass before GitHub lets you save.',
      portal: {
        breadcrumb: [{ item: 'github.com' }, { item: 'Your organisation' }, { item: 'Settings' }, { item: 'Authentication security' }],
        settings: [
          { setting: 'Enable SAML authentication', value: 'Ticked' },
          { setting: 'Sign on URL', value: 'The Login URL from Entra' },
          { setting: 'Issuer', value: 'The Microsoft Entra Identifier' },
          { setting: 'Public certificate', value: 'The contents of the Base64 certificate' },
          { setting: 'Signature / Digest method', value: 'RSA-SHA256 / SHA256' },
          { setting: 'Require SAML SSO authentication', value: 'Unticked for now' },
          { setting: 'Test SAML configuration, then Save', value: 'Must pass first' },
        ],
      },
      watchOut: 'Download the recovery codes as soon as you save, and store them like a break-glass password. OAuth apps and GitHub Apps may need authorising again to reach the organisation.',
      verify: { expected: 'Test SAML configuration succeeds, the settings save, and you have the recovery codes.' },
      rollback: 'Untick Enable SAML authentication (this removes linked identities).',
      sources: [S.gh, S.ms],
    },
    {
      key: 'link',
      title: 'Have every member link their identity',
      diagramFocus: ['user', 'github', 'entra'],
      why: 'Each member signs in through Entra once to link their GitHub account to their Entra identity. The organisation’s people page shows who has linked, which is your check before enforcing.',
      portal: {
        breadcrumb: [{ item: 'Each member' }, { item: 'https://github.com/orgs/{{org}}/sso' }],
        settings: [
          { setting: 'Sign in', value: 'With their Entra account and MFA' },
          { setting: 'Personal access tokens (classic)', value: 'Settings → Developer settings → Personal access tokens → Configure SSO → Authorize next to the organisation' },
          { setting: 'Fine-grained tokens and SSH keys', value: 'Fine-grained tokens are authorised when created; SSH keys need authorising for SSO too (GitHub’s SSH key page)' },
        ],
      },
      watchOut: 'Outside collaborators aren’t required to use SSO; review their access separately. Users not assigned to the app in Entra can’t link.',
      verify: { expected: 'For each member, People → the member → SAML identity linked shows their Entra identity under Linked SSO identity.' },
      rollback: 'Nothing to undo.',
      sources: [S.gh, S.pat, S.members],
    },
    {
      key: 'enforce',
      title: 'Require SAML SSO',
      diagramFocus: ['github'],
      why: 'Enforcing means every access to the organisation needs a current Entra session. GitHub removes members who haven’t authenticated through the IdP, which is why everyone links first.',
      portal: {
        breadcrumb: [{ item: 'Settings' }, { item: 'Authentication security' }],
        settings: [{ setting: 'Require SAML SSO authentication for all members', value: 'Ticked, once every member has a linked identity' }],
      },
      watchOut: 'When Entra rolls its signing certificate, update GitHub’s Public certificate at the same time, or sign-ins fail with a digest mismatch; GitHub doesn’t warn on expiry.',
      verify: { expected: 'Requests to the organisation’s private repositories from a browser without an Entra session are sent to the Microsoft sign-in page; disabling a test user in Entra stops their access.' },
      rollback: 'Untick Require SAML SSO authentication; re-invite anyone removed by mistake.',
      sources: [S.gh],
    },
  ],
  finalChecks: 'SAML is enabled and enforced, every member has a linked identity, recovery codes are stored safely, signing uses RSA-SHA256, and a disabled Entra user can no longer reach the organisation’s private repositories.',
  teardown: 'Untick Require SAML SSO, disable SAML on the organisation (removing linked identities), and delete the enterprise app in Entra.',
  related: {
    tools: ['jwt-decoder', 'conditional-access-planner', 'cert-path-planner', 'entra-role-finder'],
    walkthroughs: ['saml-single-sign-on'],
    articles: ['identity-architecture-oidc-saml-zero-trust', 'secure-cicd-pipelines-github-actions-azure-devops'],
    cheatSheets: [],
    guides: ['entra-saml-sso-enterprise-app', 'google-workspace-sso-entra-id', 'github-actions-pull-only-deploy'],
  },
  nextSteps: [
    { label: 'SAML single sign-on explained', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Secure CI/CD pipelines', href: '/articles/secure-cicd-pipelines-github-actions-azure-devops' },
  ],
  faqs: [
    { question: 'What happens to members when I require SAML SSO?', answer: 'GitHub removes organisation members who haven’t authenticated through your identity provider. Enable SAML first, let everyone link, then enforce.' },
    { question: 'How do we get in if Entra is down?', answer: 'Use the recovery codes downloaded when SAML was enabled; they let organisation owners bypass SAML.' },
    { question: 'Do outside collaborators need SSO?', answer: 'No. Outside collaborators aren’t required to use SAML SSO, so review their access on its own.' },
    { question: 'Why SHA-256 rather than SHA-1?', answer: 'Microsoft’s tutorial says to change GitHub’s signature and digest methods from RSA-SHA1/SHA1 to RSA-SHA256/SHA256 to match Entra.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave). Lock-out risk (enforcement removes unlinked members), so a draft for Chalks. From Microsoft Learn’s GitHub Enterprise Cloud - Organization tutorial and GitHub Docs on enabling and testing SAML SSO for an organisation. Organisation-level SAML only; enterprise-level SAML and Enterprise Managed Users are separate choices not covered here. Token authorisation and the per-member linked-identity check are from GitHub’s token-authorisation and member SAML access pages (label check 14 Dec). Not run here (no tenants).',
}
