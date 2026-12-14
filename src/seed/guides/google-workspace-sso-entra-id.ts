/**
 * SSO wave (content plan order 7, G5), guide 1: Microsoft Entra ID as the SAML identity provider for Google Workspace,
 * using Google's newer SSO profiles, piloted on one org unit or group. Redirects users' sign-in, so a lock-out-risk draft.
 * Sources checked 14 Dec 2026:
 * - Microsoft Learn, Google Cloud / G Suite Connector by Microsoft tutorial: prerequisites (Application Administrator,
 *   Cloud Application Administrator or Application Owner; a test environment recommended); Enterprise apps > New
 *   application > the gallery app; Sign on URL https://www.google.com/a/<domain>/ServiceLogin?continue=https://mail.google.com;
 *   the default logout URL is wrong, use https://login.microsoftonline.com/common/wsfederation?wa=wsignout1.0; map the
 *   Unique User Identifier to user.mail (Google expects the email); download Certificate (Base64); change password URL
 *   https://mysignins.microsoft.com/security-info/password/change; users must exist in Google (or be provisioned) first;
 *   provisioning tutorial.
 * - Google Workspace Admin Help, set up SSO with a third-party IdP: Security > Authentication > SSO with third party IdP >
 *   Add SAML profile; IdP entity ID, sign-in, sign-out and change password URLs, certificate (up to two); copy the SP
 *   details Entity ID and ACS URL into the IdP; Manage SSO profile assignments per org unit or group (not per user), None
 *   or a profile; group priority.
 * - Google Workspace Admin Help, Super administrator SSO: super admin SSO is only supported with the legacy profile; with
 *   the newer SSO profiles super admins sign in at admin.google.com with their Google password and aren't redirected;
 *   2-Step Verification recommended.
 * Not run here (no tenant).
 */
import type { GuideSeed } from '.'

const S = {
  ms: { title: 'Configure Google Cloud / G Suite Connector by Microsoft for SSO (Microsoft Learn)', url: 'https://learn.microsoft.com/en-us/entra/identity/saas-apps/google-apps-tutorial' },
  msProv: { title: 'Configure Google Cloud / G Suite Connector by Microsoft for automatic provisioning', url: 'https://learn.microsoft.com/en-us/entra/identity/saas-apps/g-suite-provisioning-tutorial' },
  google: { title: 'Set up SSO for your organization (Google Workspace Admin Help)', url: 'https://knowledge.workspace.google.com/admin/apps/setting-up-sso' },
  superAdmin: { title: 'Super administrator SSO (Google Workspace Admin Help)', url: 'https://knowledge.workspace.google.com/admin/apps/super-administrator-sso' },
}

export const googleWorkspaceSsoEntraId: GuideSeed = {
  slug: 'google-workspace-sso-entra-id',
  title: 'Google Workspace single sign-on with Microsoft Entra ID',
  summary: 'Make Microsoft Entra ID the identity provider for Google Workspace using Google’s newer SAML SSO profiles. Add the gallery app, swap SAML details both ways, map the sign-in name to the user’s email and pilot it on one org unit or group. Super admins keep signing in with their Google password, which is your way back in.',
  outcome: 'By the end users in the org units or groups you choose sign in to Gmail, Drive and the rest of Google Workspace with their Microsoft Entra account, under your Entra Conditional Access and MFA, while super admins still sign in directly with Google.',
  inShort: 'In Entra, add the “Google Cloud / G Suite Connector by Microsoft” app, assign a pilot group, download the Base64 certificate and note the Login URL and Microsoft Entra Identifier. In the Google Admin console, add a SAML profile with those values, Microsoft’s working logout URL and the certificate, then copy Google’s SP Entity ID and ACS URL back into Entra’s Basic SAML configuration. Map the unique user identifier to user.mail. Assign the profile to a pilot org unit or group, test, then widen it.',
  keyPoints: [
    { point: 'Use Google’s newer SSO profiles: they can be assigned to org units and groups, so you can pilot, and they never redirect super admins.' },
    { point: 'Super admins sign in at admin.google.com with their Google password and 2-Step Verification. That’s your break-glass route if Entra or the SAML set-up fails.' },
    { point: 'Google matches users by email, so the SAML name identifier must be the email address (user.mail), not the UPN, unless they’re the same.' },
    { point: 'Users must already exist in Google Workspace, created by hand, Google Cloud Directory Sync or Entra provisioning, before SSO can sign them in.' },
    { point: 'Microsoft’s default logout URL for this app is wrong: use the wsfederation sign-out URL from Microsoft’s tutorial.' },
  ],
  guideType: 'integrate',
  category: 'sso',
  vendors: ['microsoft', 'google'],
  product: 'Microsoft Entra ID and Google Workspace',
  difficulty: 'intermediate',
  timeMinutes: 45,
  costNote: 'No extra cost for SSO itself; Conditional Access on the app needs Microsoft Entra ID P1',
  freeToTry: true,
  worksWith: 'Microsoft Entra ID (any edition), Google Workspace editions with third-party SSO, Google’s SSO profiles (December 2026)',
  licences: 'Microsoft Entra ID Free covers SAML SSO; Entra ID P1 if you want Conditional Access on Google Workspace sign-ins.',
  roles: [{ role: 'Entra: Application Administrator or Cloud Application Administrator' }, { role: 'Google Workspace: super admin' }],
  prerequisites: [
    { item: 'Users in Google Workspace whose primary email matches their Entra mail attribute (for example {{testUser}}).' },
    { item: 'A pilot org unit or group in Google Workspace and a matching pilot group in Entra.' },
    { item: 'At least two super admins with strong passwords and 2-Step Verification, not in the pilot.' },
  ],
  blastRadius: 'Changes how users in the org units or groups you assign sign in to Google Workspace: they’re sent to Entra. Nobody else changes until you assign the profile to them.',
  productionWarning: 'Pilot first. If the SAML details are wrong, assigned users can’t sign in to Google until you fix them or set their assignment back to None.',
  lockout: {
    beforeYouStart: 'Confirm two super admins can sign in at admin.google.com with Google passwords and 2-Step Verification, and keep the pilot small. Super admins aren’t redirected by the newer SSO profiles, so they’re your way back in.',
    undo: 'In the Google Admin console, Security → Authentication → SSO with third party IdP → Manage SSO profile assignments: set the pilot org unit or group back to None (sign in with Google). Users then sign in with Google passwords again.',
  },
  sceneSlug: 'guide-google-workspace-sso',
  variables: [
    { key: 'domain', label: 'Google Workspace primary domain', default: 'contoso.example', pattern: '^([a-z0-9-]+\\.)+[a-z]{2,}$' },
    { key: 'pilotGroup', label: 'Pilot group / org unit', default: 'SSO pilot', pattern: '^[A-Za-z0-9 ._-]{1,60}$' },
    { key: 'testUser', label: 'Test user email', default: 'b.simon@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
  ],
  steps: [
    {
      key: 'entra-app',
      title: 'Add the Google app in Entra and assign the pilot',
      diagramFocus: ['entra'],
      why: 'The gallery app carries Google’s SAML settings and gives you a signing certificate and URLs to hand to Google. Only users and groups assigned to it can use it.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Entra ID' }, { item: 'Enterprise apps' }, { item: 'New application' }],
        settings: [
          { setting: 'Add from the gallery', value: 'Google Cloud / G Suite Connector by Microsoft' },
          { setting: 'Users and groups', value: 'Add the {{pilotGroup}} group' },
          { setting: 'Single sign-on', value: 'SAML' },
        ],
      },
      watchOut: 'Assignment controls who sees and can use the app in Entra; it doesn’t create users in Google. They must already exist there, or be provisioned.',
      verify: { expected: 'The app listed under Enterprise apps with {{pilotGroup}} assigned and the SAML set-up page open.' },
      rollback: 'Delete the enterprise app.',
      sources: [S.ms],
    },
    {
      key: 'entra-values',
      title: 'Collect Entra’s SAML details',
      diagramFocus: ['entra'],
      why: 'Google needs to know where to send users to sign in (Login URL), where to send them on sign-out, who Entra is (the Microsoft Entra Identifier) and the certificate that proves the response came from Entra.',
      portal: {
        breadcrumb: [{ item: 'The app' }, { item: 'Single sign-on' }, { item: 'Set up single sign-on with SAML' }],
        settings: [
          { setting: 'SAML Signing Certificate', value: 'Download Certificate (Base64)' },
          { setting: 'Set up Google Cloud / G Suite Connector by Microsoft', value: 'Copy the Login URL and Microsoft Entra Identifier' },
          { setting: 'Sign-out URL to use', value: 'https://login.microsoftonline.com/common/wsfederation?wa=wsignout1.0 (Microsoft says the default shown is incorrect)' },
        ],
      },
      verify: { expected: 'A .cer file and the two URLs saved in your notes.' },
      rollback: 'Nothing to undo.',
      sources: [S.ms],
    },
    {
      key: 'google-profile',
      title: 'Add a SAML profile in Google Workspace',
      diagramFocus: ['google'],
      why: 'A SAML profile in Google’s newer SSO model holds the identity provider’s details. Creating it changes nothing for users until you assign it, and saving it shows Google’s own SP details for the other half of the set-up.',
      portal: {
        breadcrumb: [{ item: 'admin.google.com' }, { item: 'Security' }, { item: 'Authentication' }, { item: 'SSO with third party IdP' }, { item: 'Add SAML profile' }],
        settings: [
          { setting: 'IDP entity ID', value: 'The Microsoft Entra Identifier' },
          { setting: 'Sign-in page URL', value: 'The Login URL' },
          { setting: 'Sign-out page URL', value: 'https://login.microsoftonline.com/common/wsfederation?wa=wsignout1.0' },
          { setting: 'Change password URL', value: 'https://mysignins.microsoft.com/security-info/password/change' },
          { setting: 'Verification certificate', value: 'Upload the Base64 certificate' },
          { setting: 'After saving: SP details', value: 'Copy the Entity ID and ACS URL' },
        ],
      },
      watchOut: 'Leave the legacy “SSO profile for your organization” off: it’s the only one that can apply SSO to super admins, and it can’t be piloted by group.',
      verify: { expected: 'The profile listed under Third-party SSO profiles, with SP details showing an Entity ID and ACS URL.' },
      rollback: 'Delete the SAML profile (only while it isn’t assigned).',
      sources: [S.google, S.superAdmin, S.ms],
    },
    {
      key: 'entra-basic',
      title: 'Finish Entra’s Basic SAML configuration and claims',
      diagramFocus: ['entra', 'google'],
      why: 'Entra must send its SAML response to Google’s ACS URL for Google’s Entity ID. Google matches the user by email, so the unique user identifier (the name ID) has to be their email address rather than the UPN.',
      portal: {
        breadcrumb: [{ item: 'The app' }, { item: 'Single sign-on' }, { item: 'Basic SAML Configuration' }],
        settings: [
          { setting: 'Identifier (Entity ID)', value: 'Google’s SP Entity ID' },
          { setting: 'Reply URL', value: 'Google’s ACS URL' },
          { setting: 'Sign on URL', value: 'https://www.google.com/a/{{domain}}/ServiceLogin?continue=https://mail.google.com' },
          { setting: 'Attributes & Claims → Unique User Identifier', value: 'user.mail' },
        ],
      },
      watchOut: 'If some users’ Entra mail is empty or differs from their Google primary email, fix that first or they won’t match. Avoid unusual characters in surnames, which Microsoft flags as a problem.',
      verify: { expected: 'Basic SAML Configuration shows Google’s Entity ID and ACS URL, and the claims list user.mail as the Unique User Identifier.' },
      rollback: 'Clear the values (the app stops working until set again).',
      sources: [S.ms, S.google],
    },
    {
      key: 'assign',
      title: 'Assign the profile to the pilot and test',
      diagramFocus: ['user', 'google', 'entra'],
      why: 'Profiles are assigned per org unit or group, not per user, which makes a contained pilot easy. Testing with a normal user shows the full redirect, sign-in and return.',
      portal: {
        breadcrumb: [{ item: 'SSO with third party IdP' }, { item: 'Manage SSO profile assignments' }],
        settings: [
          { setting: 'Org unit or group', value: '{{pilotGroup}}' },
          { setting: 'SSO profile', value: 'The Entra SAML profile' },
        ],
      },
      watchOut: 'Test in a private browser window as {{testUser}} at https://www.google.com/a/{{domain}}/ServiceLogin?continue=https://mail.google.com. Don’t test with a super admin: they aren’t redirected.',
      verify: { expected: '{{testUser}} is sent to the Microsoft sign-in page, completes MFA and lands in Gmail; signing out of Google sends them to Microsoft’s sign-out.' },
      rollback: 'Set the pilot assignment back to None (sign in with Google).',
      sources: [S.google, S.ms, S.superAdmin],
    },
    {
      key: 'rollout',
      title: 'Widen the rollout and keep the break-glass route',
      diagramFocus: ['google', 'admins'],
      why: 'Once the pilot works, assign the profile to more org units or groups. Super admins stay on Google sign-in with 2-Step Verification, so a broken IdP can’t lock you out of the Admin console. Automatic provisioning from Entra keeps Google users in step with Entra.',
      portal: {
        breadcrumb: [{ item: 'Manage SSO profile assignments' }],
        settings: [
          { setting: 'Each additional org unit or group', value: 'The Entra SAML profile' },
          { setting: 'Super admins', value: 'Unchanged: Google password and 2-Step Verification' },
          { setting: 'Next', value: 'Optional: automatic provisioning from Entra (Microsoft’s provisioning tutorial)' },
        ],
      },
      watchOut: 'Conditional Access policies on this enterprise app now apply to Google sign-ins; include it in your Conditional Access testing.',
      verify: { expected: 'Users in every assigned org unit or group sign in through Entra; a super admin still signs in at admin.google.com with their Google password.' },
      rollback: 'Set assignments back to None, org unit by org unit.',
      sources: [S.google, S.superAdmin, S.msProv],
    },
  ],
  finalChecks: 'Assigned users sign in to Google Workspace through Entra with MFA, sign-out returns them to Microsoft, unassigned users are unaffected, and two super admins can still sign in directly with Google passwords and 2-Step Verification.',
  teardown: 'Set every assignment to None, delete the SAML profile in Google, and delete the enterprise app in Entra.',
  related: {
    tools: ['jwt-decoder', 'conditional-access-planner', 'entra-role-finder', 'cert-path-planner'],
    walkthroughs: ['saml-single-sign-on'],
    articles: ['identity-architecture-oidc-saml-zero-trust'],
    cheatSheets: [],
    guides: ['entra-saml-sso-enterprise-app', 'conditional-access-baseline', 'google-workspace-spf-dkim-dmarc'],
  },
  nextSteps: [
    { label: 'SAML single sign-on explained', href: '/walkthroughs/saml-single-sign-on' },
    { label: 'Conditional Access planner', href: '/apps/conditional-access-planner' },
  ],
  faqs: [
    { question: 'Will super admins be redirected to Entra?', answer: 'Not with Google’s newer SSO profiles: super admins sign in at admin.google.com with their Google password. Only the legacy profile supports SSO for super admins, and only in some cases.' },
    { question: 'Can I pilot SSO for a few users?', answer: 'Yes. Assign the SAML profile to a pilot org unit or group; profiles can’t be assigned to individual users.' },
    { question: 'Why must the name ID be the email address?', answer: 'Google identifies the user by their email address, so the SAML response must carry it. Entra defaults to the UPN, which only works if it matches the Google email.' },
    { question: 'Does SSO create users in Google?', answer: 'No. Users must already exist in Google Workspace, or you set up automatic provisioning from Entra.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (SSO wave). Lock-out risk (redirects assigned users’ sign-in), so a draft for Chalks. From Microsoft Learn’s Google Cloud / G Suite Connector tutorial and Google Workspace Admin Help (SSO profiles; super administrator SSO). Microsoft’s tutorial still describes the legacy organisation-wide profile; this guide uses Google’s newer SAML profile, whose SP Entity ID and ACS URL go into Entra’s Basic SAML configuration as Google’s page says. Not run here (no tenants). Check the portal labels at the 60-day review.',
}
