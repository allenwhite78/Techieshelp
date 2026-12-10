/**
 * G2: App registration secret and certificate rotation (operate). Sources checked 10 Dec 2026 against Microsoft
 * Learn: Add and manage application credentials (certificate upload .cer/.pem/.crt, certificate recommended over
 * secrets, choose a secret expiry), az ad app credential (list/reset/delete; reset overwrites unless --append;
 * --create-cert with --keyvault), Migrate applications away from secret-based authentication (managed identity and
 * federated credentials first; rotate and store in Key Vault; least-privileged custom role), and Enforce secret and
 * certificate standards using application management policies (Graph-only, restrictForAppsCreatedAfterDateTime,
 * certificate lifetime P180D, copy the policy first).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  creds: { title: 'Add and manage application credentials in Microsoft Entra ID', url: `${LEARN}/entra/identity-platform/how-to-add-credentials` },
  cli: { title: 'az ad app credential', url: `${LEARN}/cli/azure/ad/app/credential` },
  migrate: { title: 'Migrate applications away from secret-based authentication', url: `${LEARN}/entra/identity/enterprise-apps/migrate-applications-from-secrets` },
  policy: { title: 'Tutorial: Enforce secret and certificate standards using application management policies', url: `${LEARN}/entra/identity/enterprise-apps/tutorial-enforce-secret-standards` },
  signIns: { title: 'Sign-in logs in Microsoft Entra ID', url: `${LEARN}/entra/identity/monitoring-health/concept-sign-ins` },
}

export const entraAppSecretCertificateRotation: GuideSeed = {
  slug: 'entra-app-secret-certificate-rotation',
  title: 'App registration secret and certificate rotation',
  summary: 'Find every app registration whose client secret or certificate is about to expire, replace it without downtime by adding the new credential before removing the old, move apps to certificates in Key Vault (or no credential at all), and stop the same outage happening next year.',
  outcome: 'By the end you have a list of expiring app credentials, a repeatable no-downtime rotation (add, switch, check, remove), certificates kept in Key Vault, and a plan to cut client secrets out over time.',
  inShort: 'To rotate an Entra app registration credential without downtime, list expiring credentials with az ad app credential list, add the new one alongside the old (in the portal under Certificates & secrets, or az ad app credential reset with --append, never without it), switch the app to the new credential, confirm it signs in, then delete the old one with az ad app credential delete. Prefer managed identities or federated credentials, then certificates kept in Key Vault, over client secrets.',
  keyPoints: [
    { point: 'Always add the new credential before removing the old one, so the app never has nothing to sign in with.' },
    { point: 'az ad app credential reset without --append deletes every existing secret and key on the app.' },
    { point: 'Microsoft recommends certificates over client secrets, and managed identities or federated credentials where they’re possible.' },
    { point: 'A secret value is shown once: put it straight into Key Vault, never into code, tickets or chat.' },
    { point: 'Rotation is recurring work: check expiry dates every month, not when something breaks.' },
  ],
  guideType: 'operate',
  category: 'identity',
  vendors: ['microsoft'],
  product: 'Microsoft Entra ID',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Free in Microsoft Entra ID; Key Vault charges a small amount per operation and per certificate',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Microsoft Entra admin center, Azure CLI (az ad app credential), Microsoft Graph PowerShell (December 2026)',
  licences: 'None for rotation. Application management policies (the optional last step) may need a premium licence: check before you rely on them.',
  roles: [
    { role: 'Application Administrator or Cloud Application Administrator, or the app’s owner' },
    { role: 'Key Vault Certificates Officer on the vault, if you keep certificates in Key Vault' },
  ],
  prerequisites: [
    { item: 'Azure CLI, signed in with az login.' },
    { item: 'A Key Vault for app certificates, for example {{vaultName}}.' },
    { item: 'Access to the app’s configuration, so you can switch it to the new credential.' },
  ],
  blastRadius: 'One app registration at a time. Removing the old credential too early breaks that app’s sign-in until it’s switched over.',
  productionWarning: 'Don’t delete the old credential until you’ve seen the app sign in with the new one. Plan the switch for a quiet period if the app can’t reload its configuration without a restart.',
  sceneSlug: 'guide-entra-app-rotation',
  variables: [
    { key: 'appId', label: 'Application (client) ID', default: '00000000-0000-0000-0000-000000000000', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$' },
    { key: 'vaultName', label: 'Key Vault name', default: 'kv-apps-uks-001', pattern: '^[A-Za-z][A-Za-z0-9-]{1,22}[A-Za-z0-9]$' },
    { key: 'certName', label: 'Certificate name in Key Vault', default: 'app-cert-2027', pattern: '^[A-Za-z0-9-]{1,127}$' },
    { key: 'oldKeyId', label: 'Old key ID', default: '11111111-1111-1111-1111-111111111111', pattern: '^[0-9a-fA-F]{8}-([0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$', help: 'The keyId of the credential you’re replacing, from the list in step 1.' },
  ],
  steps: [
    {
      key: 'inventory',
      title: 'Find credentials that expire soon',
      diagramFocus: ['app'],
      why: 'An expired secret stops the app signing in, usually noticed only when something breaks. Listing expiry dates turns that outage into a planned change.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Applications' }, { item: 'App registrations' }, { item: 'Your app' }, { item: 'Certificates & secrets' }],
        settings: [{ setting: 'Client secrets and Certificates tabs', value: 'Note each credential’s Expires date and ID' }],
      },
      cli: { tool: 'az', code: 'az ad app credential list --id {{appId}} --query "[].{id:keyId, name:displayName, expires:endDateTime}" --output table\naz ad app credential list --id {{appId}} --cert --query "[].{id:keyId, name:displayName, expires:endDateTime}" --output table' },
      watchOut: 'The list shows metadata only. A secret’s value can never be read back, so if nobody stored it, the only fix is a new credential.',
      verify: { expected: 'A table of key IDs and expiry dates for both secrets and certificates.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.cli, S.creds],
    },
    {
      key: 'choose',
      title: 'Decide whether the app needs a credential at all',
      diagramFocus: ['app', 'mi'],
      why: 'The best rotation is the one you never do. Apps running in Azure can use a managed identity, and many CI systems can use a federated credential, with no secret to leak or expire.',
      portal: {
        settings: [
          { setting: 'Runs in Azure (VM, App Service, Functions…)', value: 'Use a managed identity' },
          { setting: 'GitHub Actions or another supported identity provider', value: 'Use a federated credential' },
          { setting: 'Neither', value: 'Use a certificate kept in Key Vault' },
          { setting: 'Software that only accepts a secret', value: 'Short-lived client secret, stored in Key Vault' },
        ],
      },
      verify: { expected: 'Each expiring credential has a target: managed identity, federated credential, certificate or secret.' },
      rollback: 'Nothing to undo: this step is planning only.',
      local: true,
      sources: [S.migrate, S.creds],
    },
    {
      key: 'add-cert',
      title: 'Add a new certificate alongside the old credential',
      diagramFocus: ['app', 'vault'],
      why: 'Adding first means the app has two valid credentials during the switch. Creating the certificate in Key Vault keeps the private key out of files and laptops.',
      portal: {
        breadcrumb: [{ item: 'App registrations' }, { item: 'Your app' }, { item: 'Certificates & secrets' }, { item: 'Certificates' }, { item: 'Upload certificate' }],
        settings: [{ setting: 'File', value: 'The public certificate only (.cer, .pem or .crt)', note: 'Never the private key' }],
      },
      cli: { tool: 'az', code: 'az ad app credential reset --id {{appId}} --create-cert --cert {{certName}} --keyvault {{vaultName}} --append' },
      watchOut: 'Always include --append. Without it, reset clears every existing secret and key on the app and the current credential stops working immediately.',
      verify: { shell: 'bash', code: 'az ad app credential list --id {{appId}} --cert --query "[].{id:keyId, expires:endDateTime}" --output table', expected: 'The new certificate is listed next to the old credential.' },
      rollback: 'Delete the new certificate with az ad app credential delete --id {{appId}} --key-id <new key ID> --cert. The old credential is untouched.',
      sources: [S.cli, S.creds],
    },
    {
      key: 'add-secret',
      title: 'Only if a secret is unavoidable: add a short-lived one',
      diagramFocus: ['app', 'vault'],
      why: 'Some software only accepts a client secret. Keep its life short and put the value straight into Key Vault so it’s never pasted anywhere else.',
      portal: {
        breadcrumb: [{ item: 'App registrations' }, { item: 'Your app' }, { item: 'Certificates & secrets' }, { item: 'Client secrets' }, { item: 'New client secret' }],
        settings: [
          { setting: 'Description', value: 'The app and the date, for example “sync-2027-01”' },
          { setting: 'Expires', value: 'The shortest your rotation process can handle' },
          { setting: 'Value', value: 'Copy it into Key Vault {{vaultName}} straight away', note: 'It’s shown once and can’t be read again' },
        ],
      },
      watchOut: 'Don’t create secrets with az ad app credential reset here: it prints the value in your terminal and history. Use the portal and copy the value straight into Key Vault.',
      verify: { expected: 'The new secret is listed with its expiry date, and the value is stored in Key Vault, nowhere else.' },
      rollback: 'Delete the new secret from Client secrets.',
      sources: [S.creds, S.migrate],
    },
    {
      key: 'switch',
      title: 'Switch the app and check it signs in',
      diagramFocus: ['app', 'vault', 'entra'],
      why: 'Proving the app works with the new credential is what makes removing the old one safe.',
      portal: {
        breadcrumb: [{ item: 'Microsoft Entra admin center' }, { item: 'Monitoring & health' }, { item: 'Sign-in logs' }, { item: 'Service principal sign-ins' }],
        settings: [
          { setting: 'App configuration', value: 'Point it at the new certificate or Key Vault secret, then restart or reload it' },
          { setting: 'Filter', value: 'Application ID {{appId}}' },
        ],
      },
      verify: { expected: 'Successful service principal sign-ins for {{appId}} after the switch, and the app working normally.' },
      rollback: 'Point the app back at the old credential: it’s still valid until you remove it.',
      sources: [S.signIns],
    },
    {
      key: 'remove-old',
      title: 'Remove the old credential',
      diagramFocus: ['app'],
      why: 'An old credential that still works is one more thing that can leak. Remove it as soon as the app is happy without it.',
      cli: { tool: 'az', code: '# Old client secret\naz ad app credential delete --id {{appId}} --key-id {{oldKeyId}}\n# Old certificate: add --cert\n# az ad app credential delete --id {{appId}} --key-id {{oldKeyId}} --cert' },
      portal: {
        breadcrumb: [{ item: 'App registrations' }, { item: 'Your app' }, { item: 'Certificates & secrets' }],
        settings: [{ setting: 'Old credential', value: 'Delete' }],
      },
      verify: { shell: 'bash', code: 'az ad app credential list --id {{appId}} --query "[].keyId" --output tsv\naz ad app credential list --id {{appId}} --cert --query "[].keyId" --output tsv', expected: '{{oldKeyId}} no longer appears.' },
      rollback: 'A deleted credential can’t be restored. If the app breaks, add another new credential (steps 3–5).',
      sources: [S.cli],
    },
    {
      key: 'policy',
      title: 'Optional: limit credentials on new apps',
      diagramFocus: ['entra'],
      why: 'An application management policy can block client secrets and cap certificate lifetimes for apps created from a date you choose, so new apps start with good habits.',
      powershell: "Connect-MgGraph -Scopes 'Policy.Read.All'\n# Save the current policy first: the old settings can't be recovered after an update\nInvoke-MgGraphRequest -Method GET -Uri 'https://graph.microsoft.com/v1.0/policies/defaultAppManagementPolicy' | ConvertTo-Json -Depth 10 | Out-File app-policy-before.json",
      watchOut: 'Changes can break app sign-in. Test in a non-production tenant, set restrictForAppsCreatedAfterDateTime so existing apps aren’t affected, and keep the saved copy.',
      verify: { expected: 'app-policy-before.json holds your current policy. After any change, re-read the policy and confirm a test app can’t add a client secret.' },
      rollback: 'PATCH the saved settings back from app-policy-before.json.',
      sources: [S.policy, S.migrate],
    },
    {
      key: 'schedule',
      title: 'Make checking expiry a monthly job',
      diagramFocus: ['app'],
      why: 'Operate guides only work if they repeat. A monthly check with step 1’s command catches anything expiring in the next 60 days with plenty of time to rotate.',
      portal: {
        settings: [
          { setting: 'Every month', value: 'Run step 1 for each app (or across all apps) and note anything expiring within 60 days' },
          { setting: 'Owner', value: 'A named team, recorded on each app registration’s Owners blade' },
        ],
      },
      verify: { expected: 'A recurring task exists with an owner, and the next run date is in the calendar.' },
      rollback: 'Nothing to undo.',
      local: true,
      sources: [S.migrate],
    },
  ],
  goodLooksLike: [
    { item: 'No app has a credential that expires in the next 30 days without a rotation booked.' },
    { item: 'Apps in Azure use managed identities; CI uses federated credentials.' },
    { item: 'Remaining certificates are created in Key Vault; remaining secrets live only in Key Vault.' },
    { item: 'Every app registration has a named owner and a monthly expiry check.' },
  ],
  related: {
    tools: ['graph-permission-finder', 'secrets-scanner', 'entra-role-finder'],
    walkthroughs: ['azure-managed-identity-key-vault', 'pki-certificate-chain', 'openid-connect-tokens'],
    articles: ['finding-secrets-in-code-and-logs', 'tls-certificates-200-day-validity-san-csr'],
    cheatSheets: ['azure-cli', 'graph-powershell-m365'],
    guides: ['github-actions-pull-only-deploy', 'entra-id-tenant-security-baseline'],
  },
  nextSteps: [
    { label: 'Secrets Scanner', href: '/apps/secrets-scanner' },
    { label: 'Microsoft Graph Permission Finder', href: '/apps/graph-permission-finder' },
    { label: 'Managed identity and Key Vault (walkthrough)', href: '/walkthroughs/azure-managed-identity-key-vault' },
  ],
  faqs: [
    { question: 'How do I rotate a client secret without downtime?', answer: 'Add a new secret or certificate alongside the old one, switch the app to it, confirm it signs in, then delete the old credential. Never remove the old one first.' },
    { question: 'Why did az ad app credential reset break my app?', answer: 'Without --append it clears all existing secrets and keys on the app and creates a new password, so the old credential stops working immediately.' },
    { question: 'Should I use a certificate or a client secret?', answer: 'Microsoft recommends a certificate for production, and a managed identity or federated credential where possible, because they avoid secrets that can leak or expire unnoticed.' },
    { question: 'Can I see a client secret again after creating it?', answer: 'No. The value is shown once; listing credentials only returns metadata. Store it in Key Vault immediately, or create a new one if it was lost.' },
    { question: 'Can I stop people creating client secrets?', answer: 'Yes, with an application management policy set through Microsoft Graph. It can block secrets and cap certificate lifetimes for apps created after a date you choose.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Add and manage application credentials (certificate upload path and file types, certificate recommended over secrets, choose an expiry for a secret), az ad app credential (list --cert, reset --append/--create-cert/--keyvault/--cert naming the Key Vault certificate, reset overwrites all without --append, delete --key-id --cert, values not retrievable), Migrate away from secret-based authentication (managed identity, federated credentials, rotate and store in Key Vault), Enforce secret and certificate standards (Graph-only, Policy.Read.All to read, copy first, restrictForAppsCreatedAfterDateTime, test after). Sign-in logs page for service principal sign-ins. The guide only reads the policy (Policy.Read.All) and leaves the PATCH (Policy.ReadWrite.All per the tutorial) to the tutorial. Premium licence note per the migrate page; the tutorial itself states none.',
}
