/**
 * G2: Azure Key Vault with managed identity (deploy). Sources checked 10 Dec 2026 against Microsoft Learn: Azure RBAC
 * for Key Vault (RBAC default for new vaults from API 2026-02-01; built-in roles; one vault per app per environment
 * with roles at vault scope; role assignment syntax; several minutes to propagate), Use Key Vault references in App
 * Service (reference syntax, system-assigned identity by default, Key Vault Secrets User, versionless references
 * refresh within 24 h, config change restarts and refetches, status in Application settings and the diagnostics
 * detector, raw string used on failure), and the az keyvault / az webapp identity / az webapp config appsettings
 * references.
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const S = {
  rbac: { title: 'Provide access to Key Vault keys, certificates and secrets with Azure RBAC', url: `${LEARN}/azure/key-vault/general/rbac-guide` },
  refs: { title: 'Use Key Vault references as app settings in App Service', url: `${LEARN}/azure/app-service/app-service-key-vault-references` },
  kvCli: { title: 'az keyvault', url: `${LEARN}/cli/azure/keyvault` },
  identityCli: { title: 'az webapp identity', url: `${LEARN}/cli/azure/webapp/identity` },
  settingsCli: { title: 'az webapp config appsettings', url: `${LEARN}/cli/azure/webapp/config/appsettings` },
  roleCli: { title: 'az role assignment', url: `${LEARN}/cli/azure/role/assignment` },
}

export const azureKeyVaultManagedIdentity: GuideSeed = {
  slug: 'azure-key-vault-managed-identity',
  title: 'Azure Key Vault with managed identity',
  summary: 'Get connection strings and keys out of your App Service settings and code: put them in Key Vault, give the web app a managed identity with read-only access, and reference the value from an app setting, so nothing secret is stored in the app and nobody has a credential to leak.',
  outcome: 'By the end your web app reads its sensitive settings from Key Vault through its own managed identity, with Azure RBAC on the vault, no stored credentials, and a rotation that the app picks up on its own.',
  inShort: 'To use Key Vault from App Service without credentials, create a vault with Azure RBAC (az keyvault create --enable-rbac-authorization true), add the value to it, turn on the web app’s system-assigned managed identity (az webapp identity assign), give that identity the Key Vault Secrets User role on the vault, then set an app setting to @Microsoft.KeyVault(VaultName=…;SecretName=…). Versionless references pick up new versions within 24 hours, or straight away after a restart.',
  keyPoints: [
    { point: 'A managed identity means the app has no credential of its own to store, rotate or leak.' },
    { point: 'Use Azure RBAC on the vault: it’s the default for new vaults, and access policies are the legacy model.' },
    { point: 'Give the app Key Vault Secrets User (read only), at the vault scope, one vault per app per environment.' },
    { point: 'Leave the version out of the reference so rotation needs no app change.' },
    { point: 'If a reference fails, the app gets the raw @Microsoft.KeyVault(…) text, so check its status.' },
  ],
  guideType: 'deploy',
  category: 'azure',
  vendors: ['azure'],
  product: 'Azure Key Vault',
  difficulty: 'beginner',
  timeMinutes: 30,
  costNote: 'Key Vault Standard charges a small amount per 10,000 operations; managed identities are free',
  costGbp: null,
  freeToTry: true,
  worksWith: 'Azure CLI, Azure portal, App Service (Windows or Linux) and Azure Functions (December 2026)',
  licences: 'None beyond your Azure subscription.',
  roles: [
    { role: 'Contributor on the resource group (to create the vault and change the web app)' },
    { role: 'User Access Administrator or Role Based Access Control Administrator on the vault (to assign roles)' },
    { role: 'Key Vault Secrets Officer on the vault (to add values)' },
  ],
  prerequisites: [
    { item: 'An existing App Service web app, for example {{appName}} in {{rg}}.' },
    { item: 'Azure CLI, signed in with az login.' },
    { item: 'The value to protect (for example a database connection string), ready to paste into the portal.' },
  ],
  blastRadius: 'One new vault and one web app. Changing an app setting restarts the app.',
  productionWarning: 'Setting or changing an app setting restarts the web app. Do the switch-over in a quiet period, and keep the old setting value until the reference shows as resolved.',
  sceneSlug: 'guide-azure-key-vault-mi',
  variables: [
    { key: 'rg', label: 'Resource group', default: 'rg-app-uks-001', pattern: '^[A-Za-z0-9._()-]{1,89}[A-Za-z0-9_()-]$' },
    { key: 'location', label: 'Azure Region', default: 'uksouth', pattern: '^[a-z0-9]{3,30}$' },
    { key: 'vaultName', label: 'Key Vault name', default: 'kv-app-uks-001', pattern: '^[A-Za-z][A-Za-z0-9-]{1,22}[A-Za-z0-9]$', help: '3–24 characters, globally unique.' },
    { key: 'appName', label: 'Web app name', default: 'app-web-uks-001', pattern: '^[A-Za-z0-9-]{2,60}$' },
    { key: 'itemName', label: 'Name of the value in Key Vault', default: 'sql-connection', pattern: '^[A-Za-z0-9-]{1,127}$' },
    { key: 'settingName', label: 'App setting name', default: 'SQL_CONNECTION', pattern: '^[A-Za-z0-9_.-]{1,100}$' },
    { key: 'adminUpn', label: 'Your admin sign-in', default: 'admin@contoso.example', pattern: '^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$' },
  ],
  steps: [
    {
      key: 'vault',
      title: 'Create a vault that uses Azure RBAC',
      diagramFocus: ['vault'],
      why: 'Azure RBAC lets you grant access with the same role assignments as the rest of Azure. Microsoft recommends one vault per application per environment, so a mistake in test can’t reach production.',
      cli: { tool: 'az', code: 'az keyvault create --name {{vaultName}} --resource-group {{rg}} --location {{location}} --enable-rbac-authorization true' },
      portal: {
        breadcrumb: [{ item: 'Azure portal' }, { item: 'Key vaults' }, { item: 'Create' }],
        settings: [
          { setting: 'Key vault name', value: '{{vaultName}}' },
          { setting: 'Access configuration → Permission model', value: 'Azure role-based access control' },
        ],
      },
      verify: { shell: 'bash', code: 'az keyvault show --name {{vaultName}} --query properties.enableRbacAuthorization --output tsv', expected: 'true' },
      rollback: 'az keyvault delete --name {{vaultName}} (the vault is soft-deleted and can be recovered for the retention period).',
      sources: [S.rbac, S.kvCli],
    },
    {
      key: 'officer',
      title: 'Give yourself permission to add values',
      diagramFocus: ['vault', 'admin'],
      why: 'With RBAC, creating the vault doesn’t let you read or write what’s in it. Key Vault Secrets Officer lets you manage values without being able to change permissions.',
      cli: { tool: 'az', code: 'vaultId=$(az keyvault show --name {{vaultName}} --query id --output tsv)\naz role assignment create --role "Key Vault Secrets Officer" --assignee {{adminUpn}} --scope "$vaultId"' },
      watchOut: 'Role assignments can take several minutes to apply. If the next step says Forbidden, wait and refresh.',
      verify: { shell: 'bash', code: 'az role assignment list --scope "$(az keyvault show --name {{vaultName}} --query id --output tsv)" --query "[].{who:principalName, role:roleDefinitionName}" --output table', expected: '{{adminUpn}} with Key Vault Secrets Officer.' },
      rollback: 'az role assignment delete --role "Key Vault Secrets Officer" --assignee {{adminUpn}} --scope "$vaultId"',
      sources: [S.rbac, S.roleCli],
    },
    {
      key: 'value',
      title: 'Add the value in the portal',
      diagramFocus: ['vault'],
      why: 'Typing the value into the portal keeps it out of your shell history and scripts.',
      portal: {
        breadcrumb: [{ item: 'Key vaults' }, { item: '{{vaultName}}' }, { item: 'Objects' }, { item: 'Secrets' }, { item: 'Generate/Import' }],
        settings: [
          { setting: 'Name', value: '{{itemName}}' },
          { setting: 'Value', value: 'Paste it here', note: 'Never in a script, ticket or chat' },
          { setting: 'Set expiration date', value: 'Optional: set one if the value itself expires' },
        ],
      },
      verify: { shell: 'bash', code: 'az keyvault secret show --vault-name {{vaultName}} --name {{itemName}} --query "{name:name, enabled:attributes.enabled, updated:attributes.updated}"', expected: 'The name with enabled true (the command deliberately doesn’t print the value).' },
      rollback: 'Delete it from Secrets (soft-deleted, recoverable during the retention period).',
      sources: [S.refs, S.kvCli],
    },
    {
      key: 'identity',
      title: 'Turn on the web app’s managed identity',
      diagramFocus: ['app', 'mi'],
      why: 'A system-assigned identity lives and dies with the web app, and Key Vault references use it by default.',
      cli: { tool: 'az', code: 'az webapp identity assign --resource-group {{rg}} --name {{appName}}' },
      portal: {
        breadcrumb: [{ item: 'App Services' }, { item: '{{appName}}' }, { item: 'Settings' }, { item: 'Identity' }, { item: 'System assigned' }],
        settings: [{ setting: 'Status', value: 'On' }],
      },
      verify: { shell: 'bash', code: 'az webapp identity show --resource-group {{rg}} --name {{appName}} --query principalId --output tsv', expected: 'A GUID: the identity’s principal ID.' },
      rollback: 'az webapp identity remove --resource-group {{rg}} --name {{appName}}',
      sources: [S.refs, S.identityCli],
    },
    {
      key: 'grant',
      title: 'Let the identity read values (and nothing else)',
      diagramFocus: ['mi', 'vault'],
      why: 'Key Vault Secrets User can read secret contents but can’t change or delete them, which is all the app needs.',
      cli: { tool: 'az', code: 'principalId=$(az webapp identity show --resource-group {{rg}} --name {{appName}} --query principalId --output tsv)\nvaultId=$(az keyvault show --name {{vaultName}} --query id --output tsv)\naz role assignment create --role "Key Vault Secrets User" --assignee-object-id "$principalId" --assignee-principal-type ServicePrincipal --scope "$vaultId"' },
      verify: { shell: 'bash', code: 'az role assignment list --scope "$(az keyvault show --name {{vaultName}} --query id --output tsv)" --query "[?roleDefinitionName==\'Key Vault Secrets User\'].principalId" --output tsv', expected: 'The web app’s principal ID.' },
      rollback: 'az role assignment delete --role "Key Vault Secrets User" --assignee "$principalId" --scope "$vaultId"',
      sources: [S.rbac, S.refs, S.roleCli],
    },
    {
      key: 'reference',
      title: 'Point the app setting at Key Vault',
      diagramFocus: ['app', 'vault'],
      why: 'The app keeps reading the same setting name, so no code changes. App Service fetches the value using the managed identity.',
      cli: { tool: 'az', code: 'az webapp config appsettings set --resource-group {{rg}} --name {{appName}} \\\n  --settings "{{settingName}}=@Microsoft.KeyVault(VaultName={{vaultName}};SecretName={{itemName}})"' },
      watchOut: 'Changing app settings restarts the app. Leave SecretVersion out so new versions are picked up without editing the setting.',
      verify: { shell: 'bash', code: 'az webapp config appsettings list --resource-group {{rg}} --name {{appName}} --query "[?name==\'{{settingName}}\'].value" --output tsv', expected: '@Microsoft.KeyVault(VaultName={{vaultName}};SecretName={{itemName}})' },
      rollback: 'Set {{settingName}} back to its old value, then remove the old value from wherever it was stored.',
      sources: [S.refs, S.settingsCli],
    },
    {
      key: 'status',
      title: 'Check the reference resolved',
      diagramFocus: ['app'],
      why: 'If a reference can’t resolve, the app silently receives the raw @Microsoft.KeyVault(…) text, which usually shows up as a confusing connection error.',
      portal: {
        breadcrumb: [{ item: 'App Services' }, { item: '{{appName}}' }, { item: 'Application settings' }, { item: '{{settingName}}' }, { item: 'Edit' }],
        settings: [
          { setting: 'Source', value: 'Key Vault Reference, with a green tick', note: 'No status at all means the syntax wasn’t recognised' },
          { setting: 'Still failing?', value: 'Diagnose and solve problems → Key Vault Application Settings Diagnostics' },
        ],
      },
      verify: { expected: 'The setting shows as a resolved Key Vault reference, and the app works.' },
      rollback: 'Nothing to undo: this step only reads.',
      sources: [S.refs],
    },
    {
      key: 'rotate',
      title: 'Rotate by adding a new version',
      diagramFocus: ['vault', 'app'],
      why: 'Because the reference has no version, a new version is picked up within 24 hours, or immediately after any configuration change or restart.',
      portal: {
        breadcrumb: [{ item: 'Key vaults' }, { item: '{{vaultName}}' }, { item: 'Secrets' }, { item: '{{itemName}}' }, { item: 'New Version' }],
        settings: [
          { setting: 'Value', value: 'The new value' },
          { setting: 'Pick it up now', value: 'Restart {{appName}}' },
        ],
      },
      verify: { expected: 'The app works with the new value after a restart; the old version can then be disabled.' },
      rollback: 'Add another new version with the previous value (or pin SecretVersion in the reference to the old version), then restart the app. Don’t just disable the new version: a disabled latest version can’t be read, so the app gets the raw reference string.',
      sources: [S.refs],
    },
  ],
  goodLooksLike: [
    { item: 'No connection strings or keys stored directly in app settings or code.' },
    { item: 'One vault per app per environment, using Azure RBAC.' },
    { item: 'The app’s managed identity has only Key Vault Secrets User, at the vault scope.' },
    { item: 'References have no version, and every one shows as resolved.' },
  ],
  teardown: 'If this was a trial, remove what you added:\n\naz role assignment delete --role "Key Vault Secrets User" --assignee "$principalId" --scope "$vaultId"\naz webapp identity remove --resource-group {{rg}} --name {{appName}}\naz keyvault delete --name {{vaultName}}\n\nA deleted vault is soft-deleted and its name stays reserved until the retention period ends or it’s purged. Put the app setting back to a plain value first, or the app will get the raw reference text.',
  related: {
    tools: ['secrets-scanner', 'cloud-naming-generator', 'iac-snippet-generator'],
    walkthroughs: ['azure-managed-identity-key-vault', 'private-endpoint-dns'],
    articles: ['finding-secrets-in-code-and-logs'],
    cheatSheets: ['azure-cli'],
    guides: ['entra-app-secret-certificate-rotation', 'azure-hub-and-spoke-network'],
  },
  nextSteps: [
    { label: 'App registration secret and certificate rotation', href: '/guides/entra-app-secret-certificate-rotation' },
    { label: 'Managed identity and Key Vault (walkthrough)', href: '/walkthroughs/azure-managed-identity-key-vault' },
    { label: 'Secrets Scanner', href: '/apps/secrets-scanner' },
  ],
  faqs: [
    { question: 'What role does a web app need to read from Key Vault?', answer: 'Key Vault Secrets User on the vault, if the vault uses Azure RBAC. It can read secret contents but not change or delete them.' },
    { question: 'Should I use Azure RBAC or access policies for Key Vault?', answer: 'Azure RBAC. It’s the default for newly created vaults from API version 2026-02-01, and Microsoft labels access policies as legacy.' },
    { question: 'How quickly does an app see a new secret version?', answer: 'Within 24 hours for a reference without a version. Any configuration change or restart fetches it immediately.' },
    { question: 'What happens if a Key Vault reference fails?', answer: 'The app receives the raw @Microsoft.KeyVault(…) string as the value. Check the setting’s status in the portal or use the Key Vault Application Settings Diagnostics detector.' },
    { question: 'System-assigned or user-assigned identity?', answer: 'System-assigned is simplest: references use it by default and it’s removed with the app. Use a user-assigned identity, set through keyVaultReferenceIdentity, when several apps share one.' },
  ],
  status: 'published',
  reviewNotes: 'Written 10 Dec 2026 from Microsoft Learn: Key Vault RBAC guide (RBAC default for new vaults from API 2026-02-01; access policies “legacy”; built-in role meanings; one vault per app per environment, vault-scope assignments; role assignment syntax and scopes; several minutes to propagate), Key Vault references (syntax, system-assigned default, Key Vault Secrets User, keyVaultReferenceIdentity, 24 h refresh, config change restarts and refetches, portal status and diagnostics detector, raw string on failure). CLI flags (az keyvault create --enable-rbac-authorization, az webapp identity assign/show/remove, az webapp config appsettings set/list, az role assignment create --assignee-object-id --assignee-principal-type) per the CLI references; the freshness CI checks each against --help. The status check follows the page’s wording (Application settings → Edit); newer portals group app settings under Environment variables.',
}
