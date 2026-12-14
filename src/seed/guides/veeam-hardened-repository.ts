/**
 * Backup wave (content plan order 4, G6), guide: Veeam Backup & Replication hardened (immutable) repository on a manually
 * prepared Ubuntu server. Removes sudo and SSH from the repository server at the end, so a lock-out-risk draft for Chalks.
 * Sources checked 13 Dec 2026 (helpcenter.veeam.com; the article text sits after ~840k characters of navigation, read
 * from there or from Veeam's own search snippets):
 * - Hardened Repository: protects backups from malware or unplanned actions; immutability period during which files
 *   can't be moved, modified or deleted but can be copied; single-use credentials used once to deploy Veeam Data Mover and
 *   not stored; no other roles except a VMware backup proxy in Network mode.
 * - Requirements and Limitations (manually configured Linux servers): physical machine with local storage recommended;
 *   block storage only (no NFS or SMB); file system must support chattr/setxattr immutable files, XFS recommended;
 *   firewalld, ufw or iptables; redundant network; managed server, not shared between backup servers; no Veeam Agent for
 *   Linux; repository directory owned by the connecting account (owner and group), 0700, no sticky bit, no symlinks; only
 *   forward incremental with active or synthetic fulls; backup copy jobs need GFS for immutability.
 * - Fast Clone for Linux repositories: mkfs.xfs -b size=4096 -m reflink=1,crc=1 /dev/sda1; 4 KB is the maximum block size.
 * - System requirements (backup repository): Ubuntu 22.04 and 24.04 LTS among the distributions supported for XFS
 *   integration.
 * - Adding Hardened Repositories: single-use SSH credentials for a non-root account with a home directory; if it's not in
 *   sudoers use "Use su if sudo fails" with the root password; if it is, remove it from sudoers after the server is added.
 * - Step 3. Specify Credentials and SSH Settings: Add > Single-use credentials; after adding, disable SSH for the account,
 *   or for the server if you can work from the console.
 * - Step 4. Configure Hardened Repository Settings: Use fast cloning on XFS volumes; immutability 7 to 9999 days.
 * - Configuring Ubuntu Linux Server (v12 archive): sudo deluser user1 sudo after the repository is added.
 * Run here (Ubuntu 24.04, xfsprogs): mkfs.xfs with the format string on a loop image, mount, xfs_info showing crc=1 and
 * reflink=1, chattr +i refusing deletion with lsattr showing i, the chown/chmod 700 folder, usermod -aG sudo and
 * deluser … sudo. Not run here: Veeam Backup & Replication itself.
 */
import type { GuideSeed } from '.'

const VD = 'https://helpcenter.veeam.com/docs/vbr/userguide'
const S = {
  overview: { title: 'Hardened Repository (Veeam user guide)', url: `${VD}/hardened_repository.html` },
  reqs: { title: 'Hardened repository requirements and limitations', url: `${VD}/hardened_repository_limitations.html` },
  fastClone: { title: 'Fast Clone (Veeam user guide)', url: `${VD}/backup_repository_block_cloning.html` },
  sysreq: { title: 'System requirements: backup repository', url: `${VD}/system_requirements_backup_repo.html` },
  add: { title: 'Adding hardened repositories', url: `${VD}/hardened_repository_add.html` },
  creds: { title: 'Specify credentials and SSH settings', url: `${VD}/linux_server_ssh_web.html` },
  deploy: { title: 'Deploying hardened repository (Veeam user guide, VMware vSphere)', url: 'https://helpcenter.veeam.com/docs/backup/vsphere/hardened_repository_deploy.html' },
  repoStep: { title: 'Configure hardened repository settings', url: `${VD}/hardened_repository_add_web_repository.html` },
  ubuntu: { title: 'Configuring Ubuntu Linux server (Veeam 12 archive)', url: 'https://helpcenter.veeam.com/archive/backup/120/vsphere/hardened_repository_ubuntu_configure.html' },
}

const DISK = `sudo mkfs.xfs -b size=4096 -m reflink=1,crc=1 /dev/{{dataDisk}}
sudo mkdir -p /mnt/backup
echo "UUID=$(sudo blkid -s UUID -o value /dev/{{dataDisk}}) /mnt/backup xfs defaults 0 0" | sudo tee -a /etc/fstab
sudo mount -a
xfs_info /mnt/backup | grep -oE "crc=1|reflink=1" | sort -u`

const FOLDER = `sudo mkdir -p /mnt/backup/{{repoFolder}}
sudo chown {{repoUser}}:{{repoUser}} /mnt/backup/{{repoFolder}}
sudo chmod 700 /mnt/backup/{{repoFolder}}
stat -c '%a %U:%G %n' /mnt/backup/{{repoFolder}}`

export const veeamHardenedRepository: GuideSeed = {
  slug: 'veeam-hardened-repository',
  title: 'Veeam hardened repository: immutable backups on Ubuntu',
  summary: 'Build a Veeam Backup & Replication hardened repository on a dedicated Ubuntu server. Format the backup disk as XFS with reflink, create a folder only the repository account can read, and add the server with single-use credentials. Set an immutability period with Fast Clone on, then remove the account’s sudo rights and SSH, so backups can’t be deleted for the period, even from a compromised backup server.',
  outcome: 'By the end your backups land on a Linux server that the backup server can only write to: each restore point is locked against change and deletion for the immutability period, and no stored credential or SSH login can unlock it.',
  inShort: 'Install Ubuntu 24.04 LTS on a dedicated server, ideally physical with local disks, and create a non-root account with a home directory, temporarily in the sudo group. Format the backup disk with mkfs.xfs -b size=4096 -m reflink=1,crc=1, mount it, and create a folder owned by that account with chmod 700. In Veeam, add the Linux server with single-use credentials, then add it as a hardened repository with Fast Clone and an immutability period of 7–9999 days. Finally remove the account from sudo and disable SSH.',
  keyPoints: [
    { point: 'Immutable restore points can be copied but not moved, changed or deleted until the immutability period ends, whoever asks.' },
    { point: 'Single-use credentials are used once to deploy Veeam’s Data Mover and never stored, so a compromised backup server can’t log in to the repository.' },
    { point: 'Format with reflink and CRC on (mkfs.xfs -b size=4096 -m reflink=1,crc=1) so Fast Clone works; 4 KB is the largest supported block size.' },
    { point: 'Remove the account from sudo and disable SSH once the repository is added: from then on the server is managed from its console only.' },
    { point: 'Block storage only: NFS and SMB shares can’t be a hardened repository.' },
  ],
  guideType: 'deploy',
  category: 'backup',
  vendors: ['veeam', 'canonical'],
  product: 'Veeam Backup & Replication',
  difficulty: 'intermediate',
  timeMinutes: 60,
  costNote: 'Needs a Veeam Backup & Replication licence (the hardened repository itself costs nothing extra) and a dedicated server with enough disk',
  freeToTry: true,
  worksWith: 'Veeam Backup & Replication 13 on a manually prepared Ubuntu Server 24.04 LTS (22.04 also supported for XFS integration) (December 2026)',
  licences: 'Veeam Backup & Replication (any edition that includes backup jobs to a Linux repository).',
  roles: [{ role: 'Veeam Backup Administrator in the console' }, { role: 'Console (keyboard and screen, iDRAC/iLO or hypervisor console) access to the repository server' }],
  prerequisites: [
    { item: 'A dedicated server for the repository, ideally physical with local disks (a RAID volume for backups and a separate small one for the OS), on a redundant network connection.' },
    { item: 'Ubuntu Server 24.04 LTS installed, updated and with SSH enabled for now; Veeam Agent for Linux not installed.' },
    { item: 'Out-of-band or physical console access to it, because SSH is turned off at the end.' },
  ],
  blastRadius: 'Formats one data disk on {{repoServer}} (everything on it is lost), creates a repository and points backups at it. At the end the repository account loses sudo and SSH is turned off on {{repoServer}}.',
  productionWarning: 'Immutability can’t be shortened for restore points already written. Start with a modest period (for example 14 days) and size the disk for it: a full disk with locked files can’t be cleared early.',
  lockout: {
    beforeYouStart: 'Make sure the server’s console works (physical, iDRAC/iLO or hypervisor) and that you know a root-capable login for it before removing sudo and SSH. Check the data disk name twice with lsblk before formatting.',
    undo: 'From the console: re-enable SSH with sudo systemctl enable --now ssh (as a user that still has sudo, or as root), and put the account back with sudo usermod -aG sudo {{repoUser}}. Immutability itself can’t be undone for files already locked.',
  },
  sceneSlug: 'guide-veeam-hardened-repo',
  variables: [
    { key: 'repoServer', label: 'Repository server name', default: 'vbr-repo01', pattern: '^[a-z0-9-]{1,63}$' },
    { key: 'repoUser', label: 'Repository account (non-root)', default: 'veeamrepo', pattern: '^[a-z_][a-z0-9_-]{0,31}$' },
    { key: 'dataDisk', label: 'Backup data disk or partition', default: 'sdb', pattern: '^[a-z0-9/_-]{2,40}$', help: 'Check with lsblk: this disk is wiped.' },
    { key: 'repoFolder', label: 'Repository folder', default: 'veeam', pattern: '^[A-Za-z0-9._-]{1,40}$' },
    { key: 'immutDays', label: 'Immutability period (days)', default: '14', pattern: '^\\d{1,4}$', help: '7 to 9999.' },
  ],
  steps: [
    {
      key: 'account',
      title: 'Create the repository account',
      diagramFocus: ['repo'],
      why: 'Veeam connects once, over SSH, as a non-root account with a home directory, to deploy its Data Mover. Putting the account in the sudo group for now means you don’t have to give Veeam the root password; you remove it again in the last step.',
      cli: { tool: 'other', code: 'sudo adduser {{repoUser}}\nsudo usermod -aG sudo {{repoUser}}\ngroups {{repoUser}}' },
      watchOut: 'Type the account’s password at adduser’s prompt and keep it in your password manager: you’ll enter it once in Veeam’s single-use credentials. Don’t use an existing admin account.',
      verify: { expected: '“{{repoUser}} : {{repoUser}} sudo” from groups, and /home/{{repoUser}} exists.' },
      rollback: 'sudo deluser --remove-home {{repoUser}}',
      sources: [S.add, S.ubuntu],
    },
    {
      key: 'disk',
      title: 'Format the backup disk as XFS with reflink',
      diagramFocus: ['repo', 'disk'],
      why: 'The hardened repository needs a file system that supports immutable files, and Veeam recommends XFS. Veeam’s Fast Clone format string sets a 4 KB block size (the maximum supported) and turns on reflink and CRC, so synthetic fulls are fast and don’t use extra space.',
      cli: { tool: 'other', code: `lsblk   # confirm /dev/{{dataDisk}} is the empty backup disk\n${DISK}` },
      watchOut: 'mkfs.xfs wipes the disk. Use block storage (local, iSCSI or Fibre Channel): NFS and SMB shares can’t be used. The fstab line uses the disk’s UUID so it survives device renaming.',
      verify: { expected: 'crc=1 and reflink=1, and df -h /mnt/backup showing the disk mounted.' },
      rollback: 'sudo umount /mnt/backup and remove the line from /etc/fstab (the data on the disk is already gone).',
      sources: [S.fastClone, S.reqs],
    },
    {
      key: 'folder',
      title: 'Create a folder only the repository account can use',
      diagramFocus: ['disk'],
      why: 'Veeam requires the repository folder to be owned (user and group) by the account it connects with, with permissions 0700 and no sticky bit or symlinks in the path.',
      cli: { tool: 'other', code: FOLDER },
      verify: { expected: '700 {{repoUser}}:{{repoUser}} /mnt/backup/{{repoFolder}}' },
      rollback: 'sudo rmdir /mnt/backup/{{repoFolder}}',
      sources: [S.reqs],
    },
    {
      key: 'add-server',
      title: 'Add the server with single-use credentials',
      diagramFocus: ['vbr', 'repo'],
      why: 'Single-use credentials are used once to deploy Veeam Data Mover and are never stored in Veeam’s configuration database, so a compromised backup server holds no password for the repository.',
      portal: {
        breadcrumb: [{ item: 'Veeam console' }, { item: 'Backup Infrastructure' }, { item: 'Managed Servers' }, { item: 'Add Server' }, { item: 'Linux' }],
        settings: [
          { setting: 'DNS name or IP address', value: '{{repoServer}}' },
          { setting: 'SSH credentials', value: 'Add → Single-use credentials: {{repoUser}} and its password' },
          { setting: 'Use "su" if "sudo" fails', value: 'Not needed (the account is in sudo for now)' },
        ],
      },
      watchOut: 'Check the server’s SSH fingerprint when the wizard asks you to trust it. Don’t give the server any other role: a hardened repository can only also be a VMware backup proxy in Network mode.',
      verify: { expected: '{{repoServer}} listed under Managed Servers → Linux, with the Data Mover installed.' },
      rollback: 'Remove the server from Managed Servers.',
      sources: [S.creds, S.add, S.overview],
    },
    {
      key: 'add-repo',
      title: 'Add it as a hardened repository with immutability',
      diagramFocus: ['vbr', 'disk'],
      why: 'This turns the folder into a hardened repository. Fast Clone uses the reflink support you formatted in, and the immutability period (7 to 9999 days) locks each restore point against change and deletion until it ends.',
      portal: {
        breadcrumb: [{ item: 'Backup Infrastructure' }, { item: 'Backup Repositories' }, { item: 'Add Repository' }, { item: 'Direct attached storage' }, { item: 'Linux (Hardened Repository)' }],
        settings: [
          { setting: 'Repository server', value: '{{repoServer}}' },
          { setting: 'Path to folder', value: '/mnt/backup/{{repoFolder}}' },
          { setting: 'Use fast cloning on XFS volumes', value: 'Ticked' },
          { setting: 'Make recent backups immutable for', value: '{{immutDays}} days' },
        ],
      },
      watchOut: 'Immutability needs forward incremental backups with active or synthetic fulls; reverse and forever-forward incremental aren’t allowed. Backup copy jobs only get immutability with GFS retention.',
      verify: { expected: 'The repository listed under Backup Repositories with type Hardened and the immutability period you set.' },
      rollback: 'Remove the repository from Backup Repositories (files already locked stay locked until their period ends).',
      sources: [S.repoStep, S.reqs, S.fastClone, S.deploy],
    },
    {
      key: 'lockdown',
      title: 'Remove sudo and turn off SSH',
      diagramFocus: ['repo'],
      why: 'Veeam needs SSH only to deploy the Data Mover. Taking the account out of sudo and disabling SSH leaves nothing on the network that can log in and remove the immutable flag; the server is managed from its console from now on.',
      cli: { tool: 'other', code: '# run at the server’s console, logged in as a separate admin account\nsudo deluser {{repoUser}} sudo\nsudo systemctl disable --now ssh\ngroups {{repoUser}}\nsystemctl is-active ssh' },
      watchOut: 'Do this from the console with a different admin account, not over SSH. Keep that admin account’s password offline and use it only at the console.',
      verify: { expected: '“{{repoUser}} : {{repoUser}}” (no sudo) and “inactive”; in Veeam, a rescan of the repository still succeeds.' },
      rollback: 'At the console: sudo systemctl enable --now ssh and sudo usermod -aG sudo {{repoUser}}.',
      sources: [S.ubuntu, S.add, S.creds],
    },
    {
      key: 'test',
      title: 'Back up to it and prove the files are locked',
      diagramFocus: ['vbr', 'disk'],
      why: 'Point a backup job at the repository and run it. The new backup files carry Linux’s immutable flag for the period, so even root can’t delete them until it ends.',
      cli: { tool: 'other', code: '# at the server’s console, after the first job\nsudo lsattr -R /mnt/backup/{{repoFolder}} | grep -m3 "\\.vbk"' },
      watchOut: 'Use a forward incremental job with periodic active or synthetic fulls. Keep a second copy elsewhere too (object storage with Object Lock, or tape): immutability protects against deletion, not against losing the server.',
      verify: { expected: 'The .vbk files listed with the i (immutable) attribute, and deleting the restore point from the Veeam console is refused until the period ends.' },
      rollback: 'Point the job back at its previous repository.',
      sources: [S.overview, S.reqs],
    },
  ],
  finalChecks: 'Backups complete to the hardened repository with Fast Clone in use. The backup files show the i attribute. {{repoUser}} isn’t in sudo, SSH is inactive on {{repoServer}}, and Veeam can still rescan the repository.',
  teardown: 'Move jobs to another repository, wait for the immutability period to pass, remove the repository and the managed server in Veeam, then reuse or wipe the server.',
  related: {
    tools: ['backup-retention-calculator', 'storage-iops-calculator', 'raid-calculator', 'fstab-mount-builder'],
    walkthroughs: ['backup-3-2-1-restore', 'dr-failover-failback'],
    articles: ['backup-storage-retention-gfs-3-2-1', 'storage-iops-throughput-raid-penalty'],
    cheatSheets: ['linux-permissions-chmod', 'bash-one-liners'],
    guides: ['aws-s3-object-lock-immutable-backups', 'proxmox-backup-server', 'ubuntu-server-hardening'],
  },
  nextSteps: [
    { label: 'Immutable offsite copies in S3 with Object Lock', href: '/guides/aws-s3-object-lock-immutable-backups' },
    { label: 'Backup retention and 3-2-1', href: '/articles/backup-storage-retention-gfs-3-2-1' },
  ],
  faqs: [
    { question: 'What does a Veeam hardened repository protect against?', answer: 'Deletion or encryption of backups by malware or by someone with access to the backup server: restore points can’t be moved, modified or deleted until the immutability period ends.' },
    { question: 'What immutability period can I set?', answer: 'Between 7 and 9999 days. Size the disk for it, because locked files can’t be removed early.' },
    { question: 'Can I use a NAS share as a hardened repository?', answer: 'No. It needs block storage (local, iSCSI or Fibre Channel); NFS and SMB shares aren’t supported.' },
    { question: 'Why remove sudo and SSH afterwards?', answer: 'SSH is only needed to deploy Veeam’s Data Mover. Without sudo and SSH there’s no remote login that could lift the immutable flag.' },
  ],
  status: 'draft',
  needsChalksReview: true,
  reviewIntervalDays: 60,
  reviewNotes: 'Written 13 Dec 2026 by build chat 2 (backup wave). Lock-out risk (removes sudo and SSH from the repository server), so a draft for Chalks. From Veeam’s user guide: hardened repository overview, requirements and limitations (read in full from the end of the page), Fast Clone, backup repository system requirements, adding hardened repositories, the credentials and repository wizard steps, and the Veeam 12 Ubuntu configuration page for deluser. Run here: the XFS format string, mount, xfs_info, the folder permissions, sudo group changes and a chattr +i file refusing deletion. Not run here: Veeam itself. The Add Repository menu path (Direct attached storage → Linux (Hardened Repository)) and “Make recent backups immutable for” are Veeam’s usual wizard labels, not read from a v13 page; check at the 60-day review.',
}
