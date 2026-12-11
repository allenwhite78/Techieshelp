/**
 * G2: SAML single sign-on for an enterprise app (integrate). Sources checked 11 Dec 2026 against Microsoft Learn: Enable
 * SAML single sign-on for an enterprise application (roles; Entra ID → Enterprise apps → All applications → app →
 * Single sign-on → SAML; Basic SAML Configuration fields; Set up <app> values; Certificate (Raw); Test), Manage
 * certificates for federated SSO (three-year self-signed certificate; up to five notification addresses; 60/30/7-day
 * emails; overlapping renewal; app must be updated or sign-in fails), Assign users and groups (Users and groups → Add
 * user/group; groups need P1/P2; no nested groups), Application properties (Assignment required Yes/No and its
 * effect on SAML apps; Global Administrators can still sign in; Visible to users), and Add an enterprise application.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  sso: { title: 'Enable SAML single sign-on for an enterprise application', url: `${LEARN}/entra/identity/enterprise-apps/add-application-portal-setup-sso` },
  certs: { title: 'Manage certificates for federated single sign-on', url: `${LEARN}/entra/identity/enterprise-apps/tutorial-manage-certificates-for-federated-single-sign-on` },
  assign: { title: 'Assign users and groups to an application', url: `${LEARN}/entra/identity/enterprise-apps/assign-user-or-group-access-portal` },
  props: { title: 'Properties of an enterprise application', url: `${LEARN}/entra/identity/enterprise-apps/application-properties` },
  add: { title: 'Add an enterprise application', url: `${LEARN}/entra/identity/enterprise-apps/add-application-portal` },
}

export const entraSamlSsoEnterpriseApp: GuideSeed = {
  slug: 'entra-saml-sso-enterprise-app',
  title: 'SAML single sign-on for an enterprise app',
  summary: 'Connect a SaaS application to Microsoft Entra ID with SAML so people sign in with their work account: exchange the identifiers, URLs and signing certificate between Entra and the app, restrict sign-in to assigned groups, test, and make sure the certificate never expires unnoticed.',
  outcome: 'By the end people in the assigned groups sign in to the application with their Microsoft Entra account, nobody else can, and the right people get warned before the signing certificate expires.',
  inShort: 'To set up SAML SSO with Microsoft Entra ID, add the app under Entra ID → Enterprise apps, open Single sign-on → SAML, enter the Identifier (Entity ID) and Reply URL (Assertion Consumer Service URL) from the application’s documentation, then give the application the Login URL, Microsoft Entra Identifier and the signing certificate. Set Assignment required to Yes, assign groups, test, and add notification emails for the certificate, which is valid for three years by default.',
  keyPoints: [
    { point: 'Each side needs the other’s details: the app’s Identifier and Reply URL go into Entra; Entra’s Login URL, Identifier and certificate go into the app.' },
    { point: 'Set Assignment required to Yes, or every user in the tenant (and invited guests) can sign in.' },
    { point: 'Assigning groups needs Microsoft Entra ID P1 or P2, and nested groups aren’t followed.' },
    { point: 'The signing certificate lasts three years by default; Entra emails warnings 60, 30 and 7 days before expiry.' },
    { point: 'Renew with an overlapping certificate and update the app before the old one expires, or sign-in fails.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'SAML SSO is included in Microsoft Entra ID; assigning groups needs P1 or P2',
  costGbp: 0,
  freeToTry: false,
  worksWith: 'Microsoft Entra admin center, any application that supports SAML 2.0 (December 2026)',
  licences: 'Microsoft Entra ID; P1 or P2 to assign groups rather than individual users.',
  roles: [{ role: 'Cloud Application Administrator (or Application Administrator, or owner of the app)' }, { role: 'An administrator of the application itself, for its SSO settings' }],
  prerequisites: [
    { item: 'The application’s SAML documentation: its Identifier (Entity ID) and Reply URL.' },
    { item: 'A group of people who should use the app, for example {{groupName}}.' },
    { item: 'A test account in that group, and a way back into the app as a local admin in case SSO goes wrong.' },
  ],
  blastRadius: 'One application. If the app is set to SSO-only and the settings are wrong, users can’t sign in to it until fixed.',
  productionWarning: 'Keep a local admin account in the application until SSO is proven, and don’t switch the app to “SSO only” until test sign-ins work.',
  sceneSlug: 'guide-entra-saml',
  variables: [
    { key: 'appName', label: 'Application name', default: 'Contoso HR', pattern: '^[A-Za-z0-9 ._()-]{2,64}$' },
    { key: 'entityId', label: 'App Identifier (Entity ID)', default: 'https://hr.contoso.example/saml', pattern: '^[^\\s]{3,300}$' },
    { key: 'replyUrl', label: 'App Reply URL (ACS URL)', default: 'https://hr.contoso.example/saml/acs', pattern: '^https://[^\\s]+$' },
    { key: 'groupName', label: 'Group that should use the app', default: 'App - Contoso HR users', pattern: '^[A-Za-z0-9 ._()-]{3,64}$' },
    { key: 'notifyEmail', label: 'Certificate expiry notifications', default: 'identity-team@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'add',
      title: 'In Microsoft Entra: add the application',
      diagramFocus: ['entra'],
      why: 'The enterprise application is where its SSO settings, assignments and certificate live. Gallery apps come with sensible defaults.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Enterprise apps' }, { item: 'New application' }],
        settings: [{ setting: 'Search the gallery', value: '{{appName}}', note: 'If it isn’t listed, create your own (non-gallery) application' }],
      },
      verify: { expected: '{{appName}} appears under Enterprise apps → All applications.' },
      rollback: 'Delete the enterprise application.',
      sources: [S.add],
    },
    {
      key: 'basic',
      title: 'In Microsoft Entra: enter the app’s SAML details',
      diagramFocus: ['entra', 'app'],
      why: 'The Identifier tells Entra which app is asking; the Reply URL is where Entra sends the signed SAML response. They must match the app’s values exactly.',
      portal: {
        breadcrumb: [{ item: 'Enterprise apps' }, { item: '{{appName}}' }, { item: 'Single sign-on' }, { item: 'SAML' }, { item: 'Basic SAML Configuration' }],
        settings: [
          { setting: 'Identifier (Entity ID)', value: '{{entityId}}' },
          { setting: 'Reply URL (Assertion Consumer Service URL)', value: '{{replyUrl}}' },
          { setting: 'Sign on URL', value: 'Only if the app documentation asks for it' },
        ],
      },
      verify: { expected: 'Basic SAML Configuration shows the Identifier and Reply URL exactly as in the app’s documentation.' },
      rollback: 'Edit or clear the values.',
      sources: [S.sso],
    },
    {
      key: 'collect',
      title: 'In Microsoft Entra: collect what the app needs',
      diagramFocus: ['entra', 'cert'],
      why: 'The app needs to know where to send people to sign in, which issuer to trust, and the certificate that signs the responses.',
      portal: {
        breadcrumb: [{ item: 'Single sign-on' }, { item: 'SAML' }],
        settings: [
          { setting: 'SAML Certificates', value: 'Download Certificate (Raw)' },
          { setting: 'Set up {{appName}}', value: 'Copy the Login URL, Microsoft Entra Identifier and Logout URL' },
        ],
      },
      verify: { expected: 'You have the certificate file and the three values.' },
      rollback: 'Nothing to undo: this step only copies values.',
      sources: [S.sso],
    },
    {
      key: 'app-side',
      title: 'In the application: configure Microsoft Entra as the identity provider',
      diagramFocus: ['app'],
      why: 'The application must trust Entra’s responses: same issuer, same certificate, same sign-in URL.',
      portal: {
        breadcrumb: [{ item: '{{appName}} admin settings' }, { item: 'Single sign-on / SAML' }],
        settings: [
          { setting: 'Identity provider sign-in URL', value: 'Login URL from Entra' },
          { setting: 'Identity provider issuer / Entity ID', value: 'Microsoft Entra Identifier' },
          { setting: 'Signing certificate', value: 'Upload Certificate (Raw)' },
          { setting: 'SSO only', value: 'Leave off until tests pass' },
        ],
      },
      watchOut: 'Field names differ between applications. Follow the vendor’s own SAML instructions, using these values.',
      verify: { expected: 'The application saves its SAML settings without errors.' },
      rollback: 'Turn SAML off in the application; local sign-in still works.',
      sources: [S.sso],
    },
    {
      key: 'assignment',
      title: 'In Microsoft Entra: allow only assigned groups',
      diagramFocus: ['users', 'entra'],
      why: 'With Assignment required set to No, every user in your tenant, and any guest, can sign in to the app. Setting it to Yes limits it to people you assign.',
      portal: {
        breadcrumb: [{ item: 'Enterprise apps' }, { item: '{{appName}}' }, { item: 'Properties' }],
        settings: [
          { setting: 'Assignment required', value: 'Yes' },
          { setting: 'Users and groups → Add user/group', value: '{{groupName}}', note: 'Groups need Microsoft Entra ID P1 or P2; nested groups aren’t followed' },
        ],
      },
      watchOut: 'Global Administrators can still sign in regardless of assignment.',
      verify: { expected: 'A user outside {{groupName}} is refused by Microsoft Entra when opening the app.' },
      rollback: 'Set Assignment required back to No (everyone can then sign in).',
      sources: [S.props, S.assign],
    },
    {
      key: 'test',
      title: 'Test from both sides',
      diagramFocus: ['users', 'app', 'entra'],
      why: 'A successful test sign-in proves both sides agree before anyone relies on it.',
      portal: {
        breadcrumb: [{ item: 'Single sign-on' }, { item: 'SAML' }, { item: 'Test single sign-on' }],
        settings: [
          { setting: 'In Entra', value: 'Select Test, signed in as a test user in {{groupName}}' },
          { setting: 'In the app', value: 'Start from the app’s own sign-in page, too' },
        ],
      },
      verify: { expected: 'The test user lands in {{appName}} signed in, from both Entra and the app’s sign-in page. Then you can turn on SSO only in the app.' },
      rollback: 'If sign-in fails, compare Identifier, Reply URL and certificate on both sides.',
      sources: [S.sso],
    },
    {
      key: 'certificate',
      title: 'Make sure the certificate can’t expire unnoticed',
      diagramFocus: ['cert'],
      why: 'Entra’s signing certificate lasts three years. Expiry warnings go to the notification list, which by default is just the admin who added the app.',
      portal: {
        breadcrumb: [{ item: 'Single sign-on' }, { item: 'SAML' }, { item: 'SAML Certificates' }, { item: 'Edit' }],
        settings: [
          { setting: 'Notification email', value: '{{notifyEmail}} (up to five addresses)' },
          { setting: 'Renewal', value: 'Before expiry: create a new certificate with an overlapping date, upload it to the app, then make it active' },
        ],
      },
      watchOut: 'If Entra switches to a new certificate before the app has it, sign-in fails. Update the app first, unless it reads Entra’s metadata automatically.',
      verify: { expected: '{{notifyEmail}} is on the notification list, and the expiry date is in your team’s calendar.' },
      rollback: 'Remove the address.',
      sources: [S.certs],
    },
  ],
  goodLooksLike: [
    { item: 'Users sign in to the app with their Microsoft Entra account; Assignment required is Yes.' },
    { item: 'Access is granted through groups, not individuals.' },
    { item: 'A shared mailbox gets certificate expiry warnings, and renewal is on the calendar.' },
    { item: 'A local admin account in the app is kept as a documented break-glass route.' },
  ],
  related: {
    tools: ['jwt-decoder', 'entra-role-finder', 'ssl-certificate-csr-toolkit'],
    walkthroughs: ['saml-single-sign-on', 'openid-connect-tokens'],
    articles: ['identity-architecture-oidc-saml-zero-trust', 'tls-certificates-200-day-validity-san-csr'],
    cheatSheets: ['graph-powershell-m365'],
    guides: ['entra-app-secret-certificate-rotation', 'conditional-access-baseline'],
  },
  nextSteps: [
    { label: 'App registration secret and certificate rotation', href: '/guides/entra-app-secret-certificate-rotation' },
    { label: 'SAML sign-in (walkthrough)', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Entra Role Finder', href: '/apps/entra-role-finder' },
  ],
  faqs: [
    { question: 'What do I enter in Basic SAML Configuration?', answer: 'The application’s Identifier (Entity ID) and Reply URL (Assertion Consumer Service URL), exactly as its documentation gives them. A Sign on URL only if the app asks for it.' },
    { question: 'Why can everyone sign in to my SAML app?', answer: 'Assignment required is set to No. Set it to Yes, then assign users or groups.' },
    { question: 'How long does the SAML signing certificate last?', answer: 'Three years by default. Microsoft Entra emails the notification list 60, 30 and 7 days before it expires.' },
    { question: 'How do I renew the SAML certificate without downtime?', answer: 'Create a new certificate with an overlapping date, give it to the application, then make it active in Microsoft Entra before the old one expires.' },
    { question: 'Can I assign groups to an enterprise app?', answer: 'Yes, with Microsoft Entra ID P1 or P2. Only direct members get access; nested groups aren’t followed.' },
  ],
  status: 'published',
  reviewNotes: 'Written 11 Dec 2026 from Microsoft Learn: SAML SSO setup page (roles, path, Basic SAML Configuration fields, Set up <app> values, Certificate (Raw), Test), certificate management (3 years, five addresses, 60/30/7 days, overlapping renewal, app must be updated), assign users and groups (path, P1/P2, nested groups), application properties (Assignment required effect; Global Administrators; Visible to users), add an enterprise application. The application-side field names are generic because they differ by vendor.',
}
