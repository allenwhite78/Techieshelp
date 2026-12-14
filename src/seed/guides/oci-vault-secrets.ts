/**
 * G3 (OCI), guide 3: OCI Vault for application secrets: a default vault, an HSM-protected AES key, a secret entered in
 * the Console, least-privilege read access to that one secret, new versions and rollback, and scheduled deletion.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Always Free Resources: software-protected keys are free; 20 HSM key versions and 150 secrets free; virtual private
 *   vaults aren't included.
 * - Overview of Vaults: a virtual private vault is an isolated HSM partition; others share partitions.
 * - Managing Vaults: Identity & Security > Vault. Creating a Vault: Vaults list page > Create Vault; Name; Make it a
 *   virtual private vault (can't change the type later). CLI vault create (--compartment-id, --display-name,
 *   --vault-type DEFAULT|EXTERNAL|VIRTUAL_PRIVATE, --wait-for-state).
 * - Creating a Master Encryption Key: Master Encryption Keys > Create Key; Protection Mode HSM or Software (can't
 *   change); Name; Key Shape: Algorithm AES; length; Create Key.
 * - Creating a Secret: Secrets list page > Create secret; Compartment, Name, Description, Vault, Encryption key
 *   (symmetric, same vault); Manual secret generation; Secret Type Template; Secret Contents (max 25 KB); Create Secret.
 * - Common Policies: security admins manage vaults, keys, secret-family; a group can read secret-bundles.
 * - Details for the Vault Service: read secret-bundles = GetSecretBundle; target.secret.name variable.
 * - Getting a secret's contents / viewing secret bundles: oci secrets secret-bundle get --secret-id --stage CURRENT.
 * - Creating a Secret Version: Create Secret Version; Set to Pending; Versions table > Actions > Promote to Current.
 * - Deleting a Vault: keys go pending deletion; 7–30 days (default 30); Actions > Delete Vault; CLI schedule-deletion.
 * - SDK reference: secret bundle content is base64-encoded.
 * Not run here (no OCI tenancy; OCI CLI not installable here); CI checks every oci command against its help.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.oracle.com/en-us/iaas/Content'
const CLI = 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref'
const S = {
  free: { title: 'Always Free Resources', url: `${D}/FreeTier/freetier_topic-Always_Free_Resources.htm` },
  overview: { title: 'Overview of Vaults, Key Management, and Secret Management', url: `${D}/KeyManagement/Concepts/keyoverview.htm` },
  vault: { title: 'Creating a Vault', url: `${D}/KeyManagement/Tasks/managingvaults_topic-To_create_a_new_vault.htm` },
  key: { title: 'Creating a Master Encryption Key', url: `${D}/KeyManagement/Tasks/managingkeys_topic-To_create_a_new_key.htm` },
  secret: { title: 'Creating a Secret', url: `${D}/secret-management/Tasks/create-secret.htm` },
  version: { title: 'Creating a Secret Version', url: `${D}/secret-management/Tasks/create-secret-version.htm` },
  getSecret: { title: 'Getting a Secret’s Contents', url: `${D}/secret-management/Tasks/get-secrets-contents.htm` },
  common: { title: 'Common Policies', url: `${D}/Identity/Concepts/commonpolicies.htm` },
  vaultPolicy: { title: 'Details for the Vault Service', url: `${D}/Identity/Reference/keypolicyreference.htm` },
  deleteVault: { title: 'Deleting a Vault', url: `${D}/KeyManagement/Tasks/managingvaults_topic-To_delete_a_vault.htm` },
  cVault: { title: 'oci kms management vault create (reference)', url: `${CLI}/kms/management/vault/create.html` },
  cBundle: { title: 'oci secrets secret-bundle get (reference)', url: `${CLI}/secrets/secret-bundle/get.html` },
  cDelete: { title: 'oci kms management vault schedule-deletion (reference)', url: `${CLI}/kms/management/vault/schedule-deletion.html` },
}

export const ociVaultSecrets: GuideSeed = {
  slug: 'oci-vault-secrets',
  title: 'OCI Vault: store application secrets with least-privilege access',
  summary: 'Keep passwords and API keys out of code and config files on Oracle Cloud Infrastructure. Create a vault and an HSM-protected key, store a secret in the Console, let one group read only that secret, roll it forward and back with versions, and know how deletion works before you need it.',
  outcome: 'By the end a secret lives in an OCI vault, encrypted by your own key, readable only by the group that needs it, with a previous version you can promote back to current in one click.',
  inShort: 'Create a default (not virtual private) vault, then an AES key with HSM protection. Create the secret in the Console with Manual secret generation and paste the value there. Write a policy that lets the app group read secret-bundles only where target.secret.name matches. Read it with oci secrets secret-bundle get. Rotate by creating a new secret version, and roll back with Promote to Current.',
  keyPoints: [
    { point: 'Software-protected keys are free; HSM-protected keys are free up to 20 key versions, and 150 secrets are free.' },
    { point: 'Virtual private vaults aren’t part of Always Free, and a vault’s type can’t be changed after it’s created.' },
    { point: 'A secret needs a symmetric key in the same vault.' },
    { point: 'Read access to one secret is read secret-bundles with a target.secret.name condition.' },
    { point: 'Deleting a vault deletes its keys after a 7–30 day wait; anything those keys encrypted becomes unreadable.' },
  ],
  guideType: 'deploy',
  category: 'oci',
  vendors: ['oracle'],
  product: 'OCI Vault',
  difficulty: 'intermediate',
  timeMinutes: 40,
  costNote: 'Free within the Always Free key and secret allowances (a default vault, not a virtual private one)',
  freeToTry: true,
  worksWith: 'OCI tenancies with identity domains, OCI CLI 3 (December 2026)',
  licences: 'None beyond an OCI account.',
  roles: [{ role: 'A group allowed to manage vaults, keys and secret-family in the compartment (Oracle’s security admins policy)' }],
  prerequisites: [
    { item: 'A compartment for security resources ({{compartment}}) and its OCID ({{compartmentOcid}}), for example from the OCI compartments guide.' },
    { item: 'The group that runs the application ({{appGroup}}), in the Default identity domain.' },
    { item: 'The secret value itself, in your password manager, ready to paste into the Console.' },
  ],
  blastRadius: 'Adds one vault, key, secret and policy. Nothing existing changes until an application is pointed at the secret.',
  productionWarning: 'Never schedule deletion of a key or vault that still protects data: once the wait ends, that data can’t be decrypted.',
  sceneSlug: 'guide-oci-vault',
  variables: [
    { key: 'compartment', label: 'Compartment name', default: 'contoso-security', pattern: '^[A-Za-z0-9._:-]{1,100}$' },
    { key: 'compartmentOcid', label: 'Compartment OCID', default: 'ocid1.compartment.oc1..exampleuniqueid', pattern: '^ocid1\\.compartment\\.' },
    { key: 'vaultName', label: 'Vault name', default: 'contoso-app-vault', pattern: '^[A-Za-z0-9._-]{1,100}$' },
    { key: 'entryName', label: 'Name of the stored value', default: 'contoso-app-db-password', pattern: '^[A-Za-z0-9._-]{1,255}$' },
    { key: 'appGroup', label: 'App group', default: 'contoso-app-team', pattern: '^[A-Za-z0-9._/-]+$' },
    { key: 'adminGroup', label: 'Security admin group', default: 'contoso-security-admins', pattern: '^[A-Za-z0-9._/-]+$' },
  ],
  steps: [
    {
      key: 'admins',
      title: 'Let security admins manage vaults, keys and secrets',
      diagramFocus: ['admins'],
      why: 'Oracle’s common policy for security admins covers vaults, keys and every secret resource type. Scoping it to one compartment keeps it away from the rest of the tenancy.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Identity' }, { item: 'Policies' }],
        settings: [
          { setting: 'Create Policy', value: 'In the tenancy, Show manual editor' },
          { setting: 'Statements', value: 'The three below' },
        ],
      },
      cli: { tool: 'other', code: 'Allow group {{adminGroup}} to manage vaults in compartment {{compartment}}\nAllow group {{adminGroup}} to manage keys in compartment {{compartment}}\nAllow group {{adminGroup}} to manage secret-family in compartment {{compartment}}' },
      verify: { expected: 'The policy lists the three statements.' },
      rollback: 'Delete the policy.',
      sources: [S.common],
    },
    {
      key: 'vault',
      title: 'Create a default vault',
      diagramFocus: ['vault'],
      why: 'A default vault shares HSM partitions with other vaults and works with the Always Free allowance. A virtual private vault is a dedicated partition, isn’t Always Free, and the type can’t be changed later, so choose now.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Vault' }, { item: 'Create Vault' }],
        settings: [
          { setting: 'Create in compartment', value: '{{compartment}}' },
          { setting: 'Name', value: '{{vaultName}}' },
          { setting: 'Make it a virtual private vault', value: 'Unticked' },
        ],
      },
      cli: { tool: 'oci', code: 'oci kms management vault create --compartment-id {{compartmentOcid}} \\\n  --display-name {{vaultName}} --vault-type DEFAULT --wait-for-state ACTIVE' },
      verify: { expected: 'The vault shows as Active on the Vaults list page.' },
      rollback: 'Schedule the vault’s deletion (see Tear down); it waits 7–30 days first.',
      sources: [S.vault, S.overview, S.free, S.cVault],
    },
    {
      key: 'key',
      title: 'Create an HSM-protected AES key',
      diagramFocus: ['key'],
      why: 'Secrets are encrypted with a master encryption key that must be symmetric and in the same vault. HSM protection keeps the key in a hardware security module; it counts towards the 20 free HSM key versions, and the protection mode can’t be changed later.',
      portal: {
        breadcrumb: [{ item: '{{vaultName}}' }, { item: 'Master Encryption Keys' }, { item: 'Create Key' }],
        settings: [
          { setting: 'Protection Mode', value: 'HSM' },
          { setting: 'Name', value: '{{vaultName}}-key' },
          { setting: 'Key Shape: Algorithm', value: 'AES' },
          { setting: 'Length', value: '256 bits' },
        ],
      },
      watchOut: 'Software protection is free without a limit, but the key is stored and processed on a server rather than an HSM.',
      verify: { expected: 'The key appears in the vault’s Master Encryption Keys list.' },
      rollback: 'Disable or schedule deletion of the key only once nothing is encrypted with it.',
      sources: [S.key, S.free],
    },
    {
      key: 'secret',
      title: 'Store the secret in the Console',
      diagramFocus: ['vault', 'key'],
      why: 'Typing the value into the Console form keeps it out of shell history and scripts. The Console base64-encodes plain text before sending it.',
      portal: {
        breadcrumb: [{ item: '{{vaultName}}' }, { item: 'Secrets' }, { item: 'Create secret' }],
        settings: [
          { setting: 'Name', value: '{{entryName}}' },
          { setting: 'Encryption key', value: '{{vaultName}}-key' },
          { setting: 'Secret generation', value: 'Manual secret generation' },
          { setting: 'Secret Type Template', value: 'Plain-text' },
          { setting: 'Secret Contents', value: 'Paste the value from your password manager' },
        ],
      },
      watchOut: 'Don’t put the value in the name or description. The CLI can create secrets too, but it takes the value on the command line, so the Console is safer.',
      verify: { expected: 'The secret appears on the vault’s Secrets list page.' },
      rollback: 'Schedule the secret’s deletion from its details page.',
      sources: [S.secret],
    },
    {
      key: 'access',
      title: 'Let the app group read only this secret',
      diagramFocus: ['app', 'vault'],
      why: 'Read on secret-bundles is what lets a caller fetch a secret’s contents. The target.secret.name condition narrows it to this one secret, so the group can’t read anything else in the vault.',
      portal: {
        breadcrumb: [{ item: 'Identity & Security' }, { item: 'Identity' }, { item: 'Policies' }],
        settings: [{ setting: 'Create Policy', value: 'In the tenancy, Show manual editor, the statement below' }],
      },
      cli: { tool: 'other', code: "Allow group {{appGroup}} to read secret-bundles in compartment {{compartment}} where target.secret.name = '{{entryName}}'" },
      verify: { shell: 'bash', code: '# as a member of {{appGroup}}; the secret OCID is on its details page\noci secrets secret-bundle get --secret-id ocid1.vaultsecret.oc1..PASTE_HERE --stage CURRENT', expected: 'A secret bundle whose content is the base64-encoded value. Asking for any other secret is refused.' },
      rollback: 'Delete the policy.',
      sources: [S.vaultPolicy, S.common, S.getSecret, S.cBundle],
    },
    {
      key: 'rotate',
      title: 'Rotate with versions, and roll back if needed',
      diagramFocus: ['vault'],
      why: 'A new secret version becomes current straight away unless you set it to pending. The old version stays, so if the application can’t use the new value you can promote the previous one back.',
      portal: {
        breadcrumb: [{ item: '{{entryName}}' }, { item: 'Create Secret Version' }],
        settings: [
          { setting: 'Secret Contents', value: 'The new value from your password manager' },
          { setting: 'Set to Pending', value: 'Ticked if you want to switch over later' },
        ],
      },
      verify: { expected: 'The Versions table shows the new version as Current (or Pending) and the old one as Previous.' },
      rollback: 'In the Versions table, the old version’s Actions menu > Promote to Current.',
      sources: [S.version],
    },
  ],
  finalChecks: 'The vault is a default vault, the key is HSM-protected AES, the secret has a Current version, the app group can read only that secret, and you’ve practised Promote to Current.',
  teardown: 'Schedule deletion of the secret, then of the vault: Vaults list page > Actions menu > Delete Vault, confirm the name and pick a date 7–30 days ahead. The vault’s keys are deleted with it. From the CLI: oci kms management vault schedule-deletion --vault-id <vault OCID>.',
  related: {
    tools: ['secrets-scanner', 'password-policy-checker'],
    walkthroughs: ['oci-iam-policy-evaluation', 'oci-tenancy-compartments'],
    articles: ['finding-secrets-in-code-and-logs', 'password-passphrase-api-key-strength-entropy'],
    cheatSheets: [],
    guides: ['oci-compartments-iam-policies', 'azure-key-vault-managed-identity', 'oci-always-free-vm'],
  },
  nextSteps: [
    { label: 'How OCI evaluates IAM policies', href: '/walkthroughs/oci-iam-policy-evaluation' },
    { label: 'OCI compartments and IAM policies', href: '/guides/oci-compartments-iam-policies' },
  ],
  faqs: [
    { question: 'Is OCI Vault free?', answer: 'Software-protected keys are free, and every tenancy gets 20 HSM key versions and 150 secrets as Always Free. Virtual private vaults aren’t included.' },
    { question: 'Can I change a vault to a virtual private vault later?', answer: 'No. The vault type can’t be changed after the vault is created.' },
    { question: 'How do I let one application read one secret?', answer: 'Grant read secret-bundles with a condition on target.secret.name, so the group can fetch only that secret’s contents.' },
    { question: 'What happens when I delete a vault?', answer: 'The vault and its keys go into pending deletion for 7 to 30 days (30 by default), then are deleted. Anything encrypted with those keys can’t be decrypted afterwards.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, OCI) under the label-to-source check. Not run (no OCI tenancy; OCI CLI not installable in C2’s workspace). The key length label isn’t named on Oracle’s page (it lists Key Shape: Algorithm, then the length in bits), so the setting row says Length. The Secrets breadcrumb under the vault and Plain-text template wording follow Oracle’s create-secret pages (“Secrets list page”; plain-text or base64).',
}
