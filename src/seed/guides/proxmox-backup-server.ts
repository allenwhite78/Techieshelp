/**
 * VMware exit wave, guide V4 (content plan section 2): back up Proxmox VE with Proxmox Backup Server.
 * Sources checked 12 Dec 2026 (Proxmox Backup Server 4.2, docs 4.2.15-1; Proxmox VE docs 9.3.1):
 * - PBS Installation: the ISO is recommended; installing on a Proxmox VE host is "not recommended"; 4+ cores, 4 GiB RAM plus
 *   about 1 GiB per TiB, enterprise SSDs for best results; web interface on port 8007.
 * - PBS Backup Storage: Add Datastore (Name, Backing Path, GC Schedule, Prune Schedule, Prune Options);
 *   proxmox-backup-manager datastore create store1 /backup/disk1/store1; gc-schedule example 'Tue 04:27';
 *   prune jobs as a ransomware-protection best practice.
 * - PBS User Management: proxmox-backup-manager user create; acl update /datastore/NAME ROLE --auth-id;
 *   DatastoreBackup = back up and restore owned backups; DatastorePowerUser adds prune; 2FA only for the web UI.
 * - PBS, Proxmox VE integration: pvesm add pbs NAME --server --datastore; pvesm set --username --password (with no value, it prompts);
 *   proxmox-backup-manager cert info | grep Fingerprint; pvesm set --fingerprint; pvesm status --storage.
 * - pvesm(1), Proxmox VE 9.3.1: pbs options --server, --datastore, --username, --password, --fingerprint, default port 8007.
 * - Proxmox VE Backup and Restore (vzdump) chapter: Datacenter > Backup jobs; snapshot mode recommended for VMs;
 *   restore from the guest's Backup panel or qmrestore; File Restore only with PBS.
 * Not run here: no Proxmox hosts in this environment.
 */
import type { GuideSeed } from '.'

const PBS = 'https://pbs.proxmox.com/docs'
const S = {
  install: { title: 'Proxmox Backup Server: Installation', url: `${PBS}/installation.html` },
  storage: { title: 'Proxmox Backup Server: Backup Storage', url: `${PBS}/storage.html` },
  users: { title: 'Proxmox Backup Server: User Management', url: `${PBS}/user-management.html` },
  pve: { title: 'Proxmox Backup Server: Proxmox VE integration', url: `${PBS}/pve-integration.html` },
  pvesm: { title: 'pvesm(1): Proxmox VE Storage Manager', url: 'https://pve.proxmox.com/pve-docs/pvesm.1.html' },
  vzdump: { title: 'Proxmox VE: Backup and Restore', url: 'https://pve.proxmox.com/pve-docs/chapter-vzdump.html' },
}

export const proxmoxBackupServer: GuideSeed = {
  slug: 'proxmox-backup-server',
  title: 'Back up Proxmox VE with Proxmox Backup Server',
  summary: 'Set up Proxmox Backup Server for your Proxmox VE hosts: install it on its own machine, create a datastore with retention and garbage collection, give Proxmox VE a backup-only account, add it as storage, schedule nightly snapshot-mode backups, and prove a restore works.',
  outcome: 'By the end every VM is backed up nightly to Proxmox Backup Server with a retention policy, Proxmox VE uses an account that can’t delete backups, and you’ve restored a VM to a new ID to prove it.',
  inShort: 'Install Proxmox Backup Server from its ISO on separate hardware, not on a Proxmox VE host. Create a datastore with a prune schedule and garbage collection, create a user with only the DatastoreBackup role, and add the server in Proxmox VE under Datacenter > Storage with its certificate fingerprint. Then create a nightly backup job in snapshot mode and test a restore.',
  keyPoints: [
    { point: 'Run Proxmox Backup Server on its own machine: Proxmox calls installing it on a Proxmox VE host “not recommended”.' },
    { point: 'Give Proxmox VE a backup-only account (DatastoreBackup), so a compromised host can’t prune the backups.' },
    { point: 'Pin the server’s certificate fingerprint when you add it to Proxmox VE.' },
    { point: 'Snapshot mode backs VMs up with the least downtime.' },
    { point: 'A backup isn’t proven until you’ve restored one.' },
  ],
  guideType: 'deploy',
  category: 'backup',
  vendors: ['proxmox'],
  product: 'Proxmox Backup Server',
  difficulty: 'beginner',
  timeMinutes: 60,
  costNote: 'Free to run (open source); the cost is the backup server’s hardware and disks, plus optional subscriptions',
  costGbp: null,
  freeToTry: true,
  worksWith: 'Proxmox Backup Server 4.2 with Proxmox VE 9.3 (December 2026)',
  licences: 'None (AGPLv3); optional Proxmox subscriptions for the enterprise repository and support.',
  roles: [{ role: 'root@pam on Proxmox Backup Server' }, { role: 'Proxmox VE administrator' }],
  prerequisites: [
    { item: 'A separate machine (physical or a VM outside the cluster it protects): 4+ cores, 4 GiB RAM plus about 1 GiB per TiB of backups, ideally enterprise SSDs.' },
    { item: 'The Proxmox Backup Server ISO, and a static IP address for the server.' },
    { item: 'Network access from every Proxmox VE node to the server on TCP 8007.' },
  ],
  blastRadius: 'New backup storage only. Backup jobs read from VMs while they run; snapshot mode keeps them online.',
  productionWarning: 'Keep a second copy of your backups somewhere else (another site or offline media). One backup server in the same room as the hosts isn’t a disaster recovery plan.',
  sceneSlug: 'guide-proxmox-backup',
  variables: [
    { key: 'pbsHost', label: 'Backup server address', default: 'pbs01.contoso.example', pattern: '^[A-Za-z0-9.-]{1,253}$' },
    { key: 'datastore', label: 'Datastore name', default: 'store1', pattern: '^[A-Za-z0-9_-]{1,32}$' },
    { key: 'datastorePath', label: 'Datastore path', default: '/mnt/datastore/store1', pattern: '^/[A-Za-z0-9/_.-]{1,200}$' },
    { key: 'pbsUser', label: 'Backup user for Proxmox VE', default: 'pve-backup@pbs', pattern: '^[A-Za-z0-9._-]{1,64}@pbs$' },
    { key: 'testVmid', label: 'VM ID for the restore test', default: '120', pattern: '^[1-9][0-9]{2,8}$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install Proxmox Backup Server on its own machine',
      diagramFocus: ['pbs'],
      why: 'Backups that live on the hosts they protect disappear with them.',
      portal: {
        settings: [
          { setting: 'Installer', value: 'The Proxmox Backup Server ISO (Proxmox’s recommended method)' },
          { setting: 'Where', value: 'Separate hardware or a VM outside the cluster it backs up' },
          { setting: 'Address', value: '{{pbsHost}}, static IP' },
          { setting: 'Root password', value: 'Typed at the installer prompt and stored in your password manager' },
        ],
      },
      verify: { expected: 'https://{{pbsHost}}:8007 shows the Proxmox Backup Server sign-in page.' },
      rollback: 'Nothing depends on the server yet; reinstall or decommission it.',
      sources: [S.install],
    },
    {
      key: 'datastore',
      title: 'Create a datastore with retention and garbage collection',
      diagramFocus: ['pbs'],
      why: 'Proxmox Backup Server deduplicates backups into a datastore. Pruning removes old snapshots and garbage collection frees the space.',
      cli: { tool: 'other', code: 'proxmox-backup-manager datastore create {{datastore}} {{datastorePath}}' },
      portal: {
        breadcrumb: [{ item: 'Proxmox Backup Server' }, { item: 'Datastore' }, { item: 'Add Datastore' }],
        settings: [
          { setting: 'Name', value: '{{datastore}}' },
          { setting: 'Backing Path', value: '{{datastorePath}} (on the backup disks)' },
          { setting: 'GC Schedule', value: 'Daily, outside the backup window' },
          { setting: 'Prune Schedule / Prune Options', value: 'Daily; for example keep 7 daily, 4 weekly and 6 monthly' },
        ],
      },
      verify: { expected: '{{datastore}} appears under Datastore with its usage, prune and GC schedules.' },
      rollback: 'Remove the datastore while it’s still empty.',
      sources: [S.storage],
    },
    {
      key: 'user',
      title: 'Create a backup-only account for Proxmox VE',
      diagramFocus: ['pbs', 'pve'],
      why: 'With only DatastoreBackup, Proxmox VE can write and restore backups but not prune them, so a compromised host can’t wipe your history.',
      cli: { tool: 'other', code: 'proxmox-backup-manager user create {{pbsUser}}\nproxmox-backup-manager acl update /datastore/{{datastore}} DatastoreBackup --auth-id {{pbsUser}}' },
      watchOut: 'Set the user’s password in the web interface’s user management, not on the command line, and store it in your password manager.',
      verify: { shell: 'bash', code: 'proxmox-backup-manager user permissions {{pbsUser}} --path /datastore/{{datastore}}', expected: 'Shows the DatastoreBackup privileges on /datastore/{{datastore}} and nothing more.' },
      rollback: 'Remove the ACL entry and delete the user.',
      sources: [S.users],
    },
    {
      key: 'connect',
      title: 'Add the backup server to Proxmox VE',
      diagramFocus: ['pve', 'pbs'],
      why: 'Proxmox VE treats the backup server as storage. Pinning its certificate fingerprint stops anything else pretending to be it.',
      cli: { tool: 'other', code: '# On the backup server: read the fingerprint\nproxmox-backup-manager cert info | grep Fingerprint\n\n# On a Proxmox VE node\npvesm add pbs pbs-{{datastore}} --server {{pbsHost}} --datastore {{datastore}} --fingerprint <fingerprint>\n# --password with no value prompts for it, so it never lands in your shell history\npvesm set pbs-{{datastore}} --username {{pbsUser}} --password' },
      portal: {
        breadcrumb: [{ item: 'Proxmox VE' }, { item: 'Datacenter' }, { item: 'Storage' }, { item: 'Add' }, { item: 'Proxmox Backup Server' }],
        settings: [
          { setting: 'Server / Datastore', value: '{{pbsHost}} / {{datastore}}' },
          { setting: 'Username', value: '{{pbsUser}}, password typed into the form' },
          { setting: 'Fingerprint', value: 'From proxmox-backup-manager cert info on the backup server' },
        ],
      },
      verify: { shell: 'bash', code: 'pvesm status --storage pbs-{{datastore}}', expected: 'pbs-{{datastore}} is active on every node.' },
      rollback: 'Datacenter > Storage > select pbs-{{datastore}} > Remove. The backups stay on the server.',
      sources: [S.pve, S.pvesm],
    },
    {
      key: 'job',
      title: 'Schedule nightly backups',
      diagramFocus: ['pve', 'pbs'],
      why: 'A scheduled job backs everything up without anyone remembering to.',
      portal: {
        breadcrumb: [{ item: 'Datacenter' }, { item: 'Backup' }, { item: 'Add' }],
        settings: [
          { setting: 'Storage', value: 'pbs-{{datastore}}' },
          { setting: 'Schedule', value: 'Nightly, e.g. 21:00, before garbage collection runs' },
          { setting: 'Selection', value: 'All VMs, or the ones you choose' },
          { setting: 'Mode', value: 'Snapshot (lowest downtime; Proxmox’s recommendation for VMs)' },
          { setting: 'Retention', value: 'Leave to the datastore’s prune schedule' },
        ],
      },
      watchOut: 'Install the QEMU guest agent in each VM so snapshot backups freeze the file system for a consistent copy.',
      verify: { expected: 'After the first run, every selected VM has a backup under pbs-{{datastore}} > Backups, and the task log shows no errors.' },
      rollback: 'Disable or remove the job.',
      sources: [S.vzdump],
    },
    {
      key: 'restore',
      title: 'Prove a restore works',
      diagramFocus: ['pbs', 'pve'],
      why: 'Until you’ve restored something, you only know that backups ran.',
      portal: {
        breadcrumb: [{ item: 'pbs-{{datastore}}' }, { item: 'Backups' }, { item: 'A backup of VM {{testVmid}}' }, { item: 'Restore' }],
        settings: [
          { setting: 'VM', value: 'A new, unused VM ID, so the original isn’t overwritten' },
          { setting: 'Start after restore', value: 'Off: disconnect its network first so the copy doesn’t clash with the original' },
          { setting: 'Single files', value: 'File Restore on the backup lets you browse and download files without a full restore' },
        ],
      },
      verify: { expected: 'The restored VM boots with its network disconnected and its data is intact. Note how long the restore took: that’s your real recovery time.' },
      rollback: 'Delete the restored copy.',
      sources: [S.vzdump],
    },
  ],
  finalChecks: 'Each month, restore one VM at random to a new ID and check it boots. Each week, check the datastore’s usage leaves room for growth.',
  teardown: 'Remove the backup job and the storage entry in Proxmox VE; the backups stay on the server until you remove the datastore.',
  related: {
    tools: ['backup-retention-calculator', 'raid-calculator'],
    walkthroughs: ['backup-3-2-1-restore'],
    articles: ['backup-storage-retention-gfs-3-2-1'],
    guides: ['proxmox-cluster', 'vmware-to-proxmox-migration'],
  },
  nextSteps: [
    { label: 'Build a Proxmox VE cluster', href: '/guides/proxmox-cluster' },
    { label: 'Work out your retention', href: '/apps/backup-retention-calculator' },
  ],
  faqs: [
    { question: 'Can I install Proxmox Backup Server on a Proxmox VE host?', answer: 'You can, but Proxmox calls it “not recommended”. Backups on the hosts they protect are lost with them, so use separate hardware or a VM outside the cluster.' },
    { question: 'What permissions should Proxmox VE have on the backup server?', answer: 'The DatastoreBackup role on its datastore: it can back up and restore its own backups. DatastorePowerUser adds pruning, so don’t give it to the hosts.' },
    { question: 'Which backup mode should I use for VMs?', answer: 'Snapshot. Proxmox recommends it as the lowest-downtime mode; stop mode is more consistent but shuts the VM down briefly.' },
    { question: 'Can I restore a single file?', answer: 'Yes, with Proxmox Backup Server: File Restore on a backup lets you browse it and download files without restoring the whole VM.' },
    { question: 'Which port does Proxmox Backup Server use?', answer: 'TCP 8007: the web interface listens there, and it’s the default port Proxmox VE uses to connect.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, VMware exit wave). Installation, datastore, user and integration steps from the Proxmox Backup Server 4.2.15-1 docs; backup job and restore from the Proxmox VE 9.3.1 Backup and Restore chapter. The example retention (7 daily, 4 weekly, 6 monthly) is our suggestion, not Proxmox’s. Combining --username and --fingerprint in one pvesm add is our condensation of the docs’ add-then-set example. Not run here: no Proxmox hosts in this environment.',
}
