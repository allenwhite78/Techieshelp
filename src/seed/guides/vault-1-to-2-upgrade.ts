/**
 * Upgrade guide (C2 proposal round 5, batch N): HashiCorp Vault 1.19 or 1.21 to 2.2, on integrated storage.
 * Brings the /end-of-support/hashicorp-vault page. Label-to-source checked (npm run guides:labels).
 * Sources checked 25 Dec 2026, read from HashiCorp's documentation repository: upgrade, HA upgrade, rollback, snapshots,
 * important changes for 1.20, 1.21 and 2.x, deprecations, configuration, and the support policy.
 * Not run: Vault couldn't be built or downloaded here.
 */
import type { GuideSeed } from '.'

const D = 'https://developer.hashicorp.com/vault/docs'
const S = {
  support: { title: 'Vault Enterprise support (HashiCorp)', url: `${D}/enterprise/support` },
  upgrade: { title: 'Upgrade Vault (HashiCorp)', url: `${D}/upgrade` },
  ha: { title: 'Vault HA upgrades (HashiCorp)', url: `${D}/upgrade/vault-ha-upgrade` },
  back: { title: 'Rollback a Vault upgrade (HashiCorp)', url: `${D}/upgrade/rollback` },
  c2: { title: 'Important changes in Vault 2.x (HashiCorp)', url: `${D}/updates/important-changes` },
  c121: { title: 'Important changes in Vault 1.21 (HashiCorp)', url: `${D}/v1.21.x/updates/important-changes` },
  c120: { title: 'Important changes in Vault 1.20 (HashiCorp)', url: `${D}/v1.20.x/updates/important-changes` },
  dep: { title: 'Deprecation notices (HashiCorp)', url: `${D}/updates/deprecation` },
  save: { title: 'Save a Vault snapshot (HashiCorp)', url: `${D}/sysadmin/snapshots/save` },
  restore: { title: 'Restore a Vault snapshot (HashiCorp)', url: `${D}/sysadmin/snapshots/restore` },
  raft: { title: 'operator raft command (HashiCorp)', url: `${D}/commands/operator/raft` },
  config: { title: 'Vault configuration parameters (HashiCorp)', url: `${D}/configuration` },
}

export const vault1To2Upgrade: GuideSeed = {
  slug: 'vault-1-to-2-upgrade',
  title: 'Upgrade HashiCorp Vault 1.19 or 1.21 to 2.2',
  summary: 'Move a HashiCorp Vault cluster from 1.19 or 1.21 to 2.2 before Enterprise maintenance ends on 30 April 2027: fix the settings and policies that newer versions reject, rehearse on an isolated copy, then upgrade one node at a time.',
  outcome: 'By the end every Vault node runs 2.2, your applications still get their secrets, and you have a snapshot you’ve already restored once.',
  inShort: 'HashiCorp stops maintaining Vault Enterprise 1.19 and 1.21 on 30 April 2027. Vault upgrades its own data, but it can’t undo that: the only way back is a snapshot taken beforehand. Two things cause most surprises. Since version 1.20, a cluster on integrated storage needs the disable_mlock setting written in its configuration. And newer versions match access policies more strictly, so a policy that worked before can start refusing requests. Fix both while you’re still on 1.x. Then upgrade the standby nodes first and the active node last.',
  keyPoints: [
    { point: 'There’s no downgrade. A snapshot is the way back, and you need the original unseal keys to use it.' },
    { point: 'Set disable_mlock on every node before you upgrade, if you use integrated storage.' },
    { point: 'Look for capital letters in policy paths. Vault now compares many names in lower case.' },
    { point: 'Rehearse on a copy that can’t reach your network. A restored Vault can cancel live passwords.' },
    { point: 'Upgrade standby nodes first, then shut down the active one. Never let an older node take over from a newer one.' },
  ],
  guideType: 'migrate',
  category: 'linux-devops',
  vendors: ['hashicorp'],
  product: 'HashiCorp Vault',
  difficulty: 'advanced',
  timeMinutes: 240,
  costNote: 'Free for Vault Community. Enterprise needs a licence',
  freeToTry: true,
  worksWith: 'Vault 1.19 or 1.21 to 2.2.3, self-managed on Linux with integrated storage (December 2026)',
  roles: [
    { role: 'An account that can use sudo on every Vault node' },
    { role: 'A Vault token that can take snapshots and read policies and auth methods' },
  ],
  prerequisites: [
    { item: 'Enough people with unseal keys to unseal Vault after each restart, or a working auto-unseal.' },
    { item: 'An isolated test server that can’t reach production.' },
    { item: 'Somewhere safe, away from the cluster, to keep the snapshot.' },
    { item: 'A list of the applications that use Vault, and how each one signs in.' },
  ],
  blastRadius: 'Every application that reads secrets, certificates or encryption keys from this Vault.',
  productionWarning: 'Expect a short interruption when the active node hands over. If a restarted node can’t be unsealed, it stays unavailable until it is.',
  sceneSlug: 'guide-vault-2',
  variables: [
    { key: 'version', label: 'Version to install', default: '2.2.3', pattern: '^2\\.[0-9]+\\.[0-9]+$' },
    { key: 'node', label: 'Vault node address', default: 'vault1.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'snap', label: 'Snapshot file name', default: 'before-2.2.snap', pattern: '^[A-Za-z0-9._-]+$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Record what you run',
      diagramFocus: ['active', 'standby'],
      why: 'What you need to fix depends on your storage, how Vault is unsealed, and which sign-in methods you use.',
      cli: { tool: 'other', code: `export VAULT_ADDR=https://{{node}}:8200
vault login
vault status
vault operator raft list-peers
vault auth list
vault secrets list
vault audit list -detailed

# on each node:
sudo grep -nE 'disable_mlock|storage|seal|listener' /etc/vault.d/*.hcl` },
      watchOut: 'If list-peers fails, you may not be using integrated storage. Back up that other storage with its own tools instead of the snapshot in step 3.',
      verify: { expected: 'You know the version, the storage type, the seal type, which node is active, and every auth method in use.' },
      rollback: 'Nothing has changed.',
      sources: [S.support, S.upgrade, S.raft],
    },
    {
      key: 'fix',
      title: 'Fix the settings and policies 2.x rejects',
      diagramFocus: ['policy', 'active'],
      why: 'Some of these stop Vault starting. Others quietly refuse requests that used to work, which is harder to spot.',
      portal: {
        settings: [
          { setting: 'disable_mlock', value: 'Required for integrated storage since 1.20. Set it on every node. If it was missing, false keeps today’s behaviour' },
          { setting: 'Repeated settings', value: 'The same setting twice in a configuration file or policy is an error from 2.1' },
          { setting: 'Capital letters in policy paths', value: 'From 2.1.2, write role, user, certificate and policy names in lower case, for example auth/approle/role/myrole' },
          { setting: 'Policies that tune sign-in methods', value: 'From 2.2, sys/mounts/auth/<path>/tune needs the sudo capability' },
          { setting: 'Azure auth roles', value: 'Since 1.20, each role needs bound_group_ids or bound_service_principal_ids' },
          { setting: 'File audit logs', value: 'The file mode can’t be executable. The prefix option needs allow_audit_log_prefixing = true' },
          { setting: 'Auto-unseal with AWS KMS', value: 'From 2.2, set shared_creds_filename if the credentials come from a shared file' },
          { setting: 'Scripts that rekey or generate a root token', value: 'From 2.0, they also need a valid Vault token' },
        ],
      },
      cli: { tool: 'other', code: `# list policies whose auth or policy paths contain capital letters
for p in $(vault policy list); do
  vault policy read "$p" 2>/dev/null | grep -HnE --label="$p" 'path +"(auth|sys)/[^"]*[A-Z]'
done

# list policies that use tune
for p in $(vault policy list); do
  vault policy read "$p" 2>/dev/null | grep -Hn --label="$p" '/tune'
done` },
      watchOut: 'This table isn’t the whole list. Read the important changes for 1.20, 1.21 and 2.x, and check the removed features in the deprecation notices. Only names go in lower case: leave the names you gave to mounts exactly as they are.',
      verify: { expected: 'Every node’s configuration has disable_mlock, and you’ve corrected or explained every line that the two searches print.' },
      rollback: 'Put back the old policy or configuration file. Keep a copy of each before you edit it.',
      sources: [S.c120, S.c121, S.c2, S.dep, S.config],
    },
    {
      key: 'snapshot',
      title: 'Take a snapshot and copy the configuration',
      diagramFocus: ['active', 'snap'],
      why: 'Vault may change its stored data when the new version starts, and older versions may not be able to read it. This is the only way back.',
      cli: { tool: 'other', code: `vault operator raft snapshot save {{snap}}
ls -l {{snap}}

# on each node:
sudo cp -a /etc/vault.d /etc/vault.d.before-2.2` },
      watchOut: 'The snapshot holds every secret, encrypted. Store it as carefully as Vault itself. It doesn’t include the files of external plugins, so copy your plugin folder too.',
      verify: { expected: 'The file isn’t empty, and a copy is stored away from the cluster.' },
      rollback: 'Nothing has changed.',
      sources: [S.save, S.restore, S.upgrade],
    },
    {
      key: 'rehearse',
      title: 'Rehearse on an isolated copy',
      diagramFocus: ['snap', 'test'],
      why: 'This proves that the snapshot works, and shows which policies and sign-ins break, before anyone depends on the result.',
      cli: { tool: 'other', code: `# on the isolated test server, running your CURRENT version with empty storage:
vault operator init
vault operator unseal
vault login
vault operator raft snapshot restore -force {{snap}}

# unseal again, this time with the ORIGINAL cluster's keys
vault operator unseal
vault status

# now stop it, install {{version}}, start it, unseal it and test` },
      watchOut: 'Block the test server from your network before you restore. HashiCorp warns that a restored copy can try to cancel live database and cloud credentials that production still uses.',
      verify: { expected: 'The copy starts on the new version, your data is there, and a test user with each important policy can still read what it should.' },
      rollback: 'Delete the test server and its disk.',
      sources: [S.upgrade, S.restore],
    },
    {
      key: 'standby',
      title: 'Upgrade the standby nodes, one at a time',
      diagramFocus: ['standby'],
      why: 'Standby nodes aren’t answering for the cluster, so you can restart them without interrupting anyone.',
      cli: { tool: 'other', code: `sudo systemctl stop vault

# installed from HashiCorp's apt repository (Enterprise: use vault-enterprise):
sudo apt-get update
sudo apt-get install 'vault={{version}}*'

sudo systemctl start vault
export VAULT_ADDR=https://{{node}}:8200
vault operator unseal
vault status
sudo journalctl -u vault -n 50 --no-pager` },
      watchOut: 'Don’t use the step-down command at any time during the upgrade. If you replace the program file yourself and disable_mlock is false, run setcap again as HashiCorp’s installation page shows. On Enterprise, turn off autopilot’s automated upgrades first if you want to do this by hand.',
      verify: { expected: 'Version shows the new number, Sealed is false, HA Mode is standby, and the log has no errors. Check this before you start the next node.' },
      rollback: 'While the active node still runs the old version, stop this node, run vault operator raft remove-peer for it on the active node, empty its data folder, reinstall the old version and let it join again.',
      sources: [S.ha, S.raft, S.config],
    },
    {
      key: 'active',
      title: 'Shut down the active node, then upgrade it',
      diagramFocus: ['active', 'standby'],
      why: 'Stopping it cleanly lets an upgraded node take over almost at once. That’s when Vault upgrades its data.',
      cli: { tool: 'other', code: `# on the active node:
sudo systemctl stop vault

# on another node, check that an upgraded node is now active:
vault status

# back on the first node, install and start it as in step 5, then:
vault operator raft list-peers` },
      watchOut: 'Let it stop normally. If the process is killed, the other nodes have to wait before one can take over, which could be ten seconds or more.',
      verify: { expected: 'One node is the leader, the others are followers, every node shows the new version, and all are voters as before.' },
      rollback: 'Stop every node. Reinstall the old version, put back the old configuration, and start with empty storage. Then initialise it, restore the snapshot with -force and unseal with the original keys. Anything saved since the snapshot is lost.',
      sources: [S.ha, S.back, S.restore],
    },
    {
      key: 'test',
      title: 'Test every way in',
      diagramFocus: ['apps', 'policy', 'active'],
      why: 'Vault can be healthy while one application is being refused.',
      portal: {
        settings: [
          { setting: 'Each sign-in method', value: 'Sign in once with each: AppRole, Kubernetes, LDAP, cloud, certificates' },
          { setting: 'Each application', value: 'Restart one copy and check that it gets its secrets' },
          { setting: 'Dynamic passwords', value: 'Create one and cancel it' },
          { setting: 'Audit log', value: 'Still being written. Search it for permission denied' },
          { setting: 'Terraform', value: 'Run a plan. It reads sign-in settings that now need sudo' },
          { setting: 'Snapshots', value: 'Take a new one on 2.2' },
        ],
      },
      watchOut: 'From 2.0, Azure sign-in prefers the settings stored in Vault to AZURE_ environment variables. From 2.2, AWS prefers workload identity to environment variables.',
      verify: { shell: 'bash', code: 'vault status\nvault operator raft list-peers', expected: 'All nodes are healthy on the new version, and there are no new permission denied errors after a normal working day.' },
      rollback: 'Correct the policy or role that refuses the request. Restoring the snapshot is the last resort, because it loses everything saved since.',
      sources: [S.c2, S.upgrade],
    },
  ],
  finalChecks: 'Every node runs the same 2.2 version, each sign-in method works, the audit log is still being written, and a new snapshot exists.',
  teardown: 'Destroy the test server and its disk. Delete /etc/vault.d.before-2.2 when you no longer need it, and keep the old snapshot only as long as your policy says.',
  related: {
    tools: ['backup-retention-calculator', 'sla-downtime-calculator'],
    walkthroughs: ['secrets-management-rotation', 'change-advisory-board'],
    articles: ['it-end-of-support-dates'],
    cheatSheets: [],
    guides: ['azure-key-vault-managed-identity', 'terraform-s3-remote-state'],
  },
  nextSteps: [
    { label: 'Azure Key Vault with managed identity', href: '/guides/azure-key-vault-managed-identity' },
    { label: 'IT end-of-support dates 2027', href: '/articles/it-end-of-support-dates' },
  ],
  faqs: [
    { question: 'When does Vault 1.19 support end?', answer: 'For Vault Enterprise, 30 April 2027. The same date applies to 1.21. The free Community edition doesn’t get this long support, so use its newest release.' },
    { question: 'Can I go straight from 1.19 to 2.2?', answer: 'HashiCorp’s instructions don’t ask you to install the versions in between. They do ask you to read the important changes for each one, because you’ll meet all of them at once.' },
    { question: 'Can I downgrade Vault afterwards?', answer: 'No. Vault has no automatic rollback. You reinstall the old version with empty storage and restore the snapshot you took before the upgrade.' },
    { question: 'Why does Vault say disable_mlock is required?', answer: 'Since 1.20 you must write the setting yourself if you use integrated storage. HashiCorp recommends true for integrated storage, as long as the server has no swap or its swap is encrypted. If the setting was missing before, false keeps the old behaviour.' },
    { question: 'How long is Vault 2.x supported?', answer: 'Vault Enterprise 2.x gets two years of full support from its release in April 2026, then one year of critical fixes. You need to stay on its newest minor version to receive them.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 25 Dec 2026 by build chat 2 (C2 proposal round 5, batch N) under the label-to-source check, from HashiCorp’s documentation repository. NOT run: Vault’s downloads and Go’s module host can’t be reached from here, so no command was tried on a real cluster. Ours, not HashiCorp’s: the two policy searches, the rollback for a single standby (remove, empty, rejoin), the copy of /etc/vault.d, and the wait of a working day. The apt package names and version pattern are HashiCorp’s usual ones and weren’t installed. The table in step 2 is a selection; SCIM, OCSP, wildcard and payload-limit changes are left to the linked pages. Recheck when 2.3 or 3.0 is released.',
}
