/**
 * VMware exit wave, guide V1 (content plan section 2): move VMware ESXi VMs to Proxmox VE with its built-in ESXi import wizard.
 * Sources checked 12 Dec 2026 (Proxmox VE 9.3, released 25 Nov 2026; docs 9.3.1):
 * - Proxmox wiki, Migrate to Proxmox VE (last edited 27 May 2026):
 *   - the ESXi import needs Proxmox VE 8 or later, fully updated, and was tested with ESXi 6.5 to 8.0;
 *   - add the source under Datacenter > Storage > Add > ESXi; importing through vCenter works but is much slower;
 *   - wizard: select the VM > Import > target storage and bridge, then the Advanced and Resulting Config tabs;
 *     power the source off and import; Live import loses data written since the start if it fails;
 *   - preparation: remove the old hypervisor's guest tools, note network settings, have VirtIO drivers ready,
 *     and disable vTPM-backed disk encryption (vTPM state can't move);
 *   - limitations: vSAN-backed disks, encrypted disks, special characters in datastore names; snapshots slow it down;
 *     run about four disks at a time at most;
 *   - after import: new NIC names, VirtIO SCSI single with IO thread and discard, ballooning, the guest agent.
 * - Proxmox wiki, Paravirtualized Block Drivers for Windows (11 Dec 2025): the temporary-disk method for switching a Windows
 *   boot disk to VirtIO SCSI without an INACCESSIBLE BOOT DEVICE stop.
 * - Proxmox wiki, Qemu-guest-agent (27 Nov 2025): qm set VMID --agent 1; apt-get install qemu-guest-agent; qemu-ga-x86_64.msi
 *   on Windows; qm agent VMID ping.
 * - qm(1) man page, Proxmox VE 9.3.1 (the CLI's own help): qm set --agent, qm agent <vmid> ping.
 * Not run here (there's no Proxmox host in this environment); commands and labels are copied from the pages above.
 */
import type { GuideSeed } from '.'

const WIKI = 'https://pve.proxmox.com/wiki'
const S = {
  migrate: { title: 'Migrate to Proxmox VE', url: `${WIKI}/Migrate_to_Proxmox_VE` },
  virtio: { title: 'Paravirtualized Block Drivers for Windows', url: `${WIKI}/Paravirtualized_Block_Drivers_for_Windows` },
  drivers: { title: 'Windows VirtIO Drivers', url: `${WIKI}/Windows_VirtIO_Drivers` },
  agent: { title: 'Qemu-guest-agent', url: `${WIKI}/Qemu-guest-agent` },
  qm: { title: 'qm(1): QEMU/KVM Virtual Machine Manager', url: 'https://pve.proxmox.com/pve-docs/qm.1.html' },
}

export const vmwareToProxmoxMigration: GuideSeed = {
  slug: 'vmware-to-proxmox-migration',
  title: 'Migrate VMware ESXi virtual machines to Proxmox VE',
  summary: 'Move virtual machines from VMware ESXi to Proxmox VE with Proxmox’s built-in ESXi import wizard: check each VM for blockers, prepare the guest, connect Proxmox to the ESXi host, import with the source powered off, switch Windows to VirtIO drivers, install the guest agent and fix the network. The VMware copy stays untouched as your way back.',
  outcome: 'By the end the virtual machine runs on Proxmox VE with VirtIO disks and network, the QEMU guest agent answers, its network settings are back, and the original VM is still on ESXi, powered off, until you’re sure.',
  inShort: 'Proxmox VE 8 and later can import VMs straight from VMware ESXi 6.5 to 8.0. Add the ESXi host under Datacenter > Storage > Add > ESXi, select a VM, choose Import, pick the target storage and network bridge, power the source VM off and run the import. Before you start, remove VMware Tools and note the VM’s network settings. Afterwards, switch Windows to VirtIO SCSI with the temporary-disk method and install the QEMU guest agent.',
  keyPoints: [
    { point: 'Proxmox’s ESXi import wizard was tested with ESXi 6.5 to 8.0; connect to the ESXi host, not vCenter, for speed.' },
    { point: 'vSAN-backed and encrypted disks can’t be imported: move or decrypt them first.' },
    { point: 'Remove VMware Tools and note the network settings before you migrate.' },
    { point: 'Switch Windows boot disks to VirtIO SCSI with the temporary-disk method, or Windows won’t boot.' },
    { point: 'The source VM is only powered off, so you can always go back to it.' },
  ],
  guideType: 'migrate',
  category: 'virtualisation',
  vendors: ['proxmox'],
  product: 'Proxmox VE',
  difficulty: 'intermediate',
  timeMinutes: 90,
  costNote: 'Free to run (Proxmox VE is open source); a Proxmox subscription adds the enterprise repository and support',
  costGbp: 0,
  freeToTry: true,
  worksWith: 'Proxmox VE 9.3 (works from 8 with the latest updates); VMware ESXi 6.5 to 8.0 (December 2026)',
  licences: 'None for Proxmox VE (AGPLv3). Keep your VMware licence until the migration is finished. Check your guest operating system licences allow the move to new virtual hardware.',
  roles: [{ role: 'root (or an account with full rights) on the ESXi host' }, { role: 'Proxmox VE administrator (root@pam or another administrator account)' }, { role: 'Administrator inside the guest, to install drivers' }],
  prerequisites: [
    { item: 'A Proxmox VE 9 host (or a host on 8 with the latest updates) with enough storage for the VM’s disks.' },
    { item: 'Network access from Proxmox VE to the ESXi host’s management address.' },
    { item: 'The VirtIO drivers ISO for Windows guests, uploaded to a Proxmox ISO storage.' },
    { item: 'A maintenance window: the source VM is powered off while its disks copy.' },
  ],
  blastRadius: 'The one VM you import. The source VM on ESXi is powered off but otherwise unchanged; nothing else on either host is touched.',
  productionWarning: 'Practise on a test VM first, then move one low-risk production VM before the rest. Import no more than about four disks at a time, as Proxmox advises.',
  sceneSlug: 'guide-vmware-to-proxmox',
  variables: [
    { key: 'esxiHost', label: 'ESXi host', default: 'esxi01.contoso.example', pattern: '^[A-Za-z0-9.-]{1,253}$' },
    { key: 'vmName', label: 'VM to migrate', default: 'APP01', pattern: '^[A-Za-z0-9 _.-]{1,80}$' },
    { key: 'vmid', label: 'New Proxmox VM ID', default: '120', pattern: '^[1-9][0-9]{2,8}$' },
    { key: 'bridge', label: 'Proxmox network bridge', default: 'vmbr0', pattern: '^vmbr[0-9]{1,4}$' },
    { key: 'storage', label: 'Proxmox target storage', default: 'local-zfs', pattern: '^[A-Za-z0-9_-]{1,64}$' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check the VM for blockers',
      diagramFocus: ['esxi'],
      why: 'A few VMware features stop the import outright. Finding them now saves a failed import in the maintenance window.',
      portal: {
        breadcrumb: [{ item: 'ESXi Host Client' }, { item: 'Virtual Machines' }, { item: '{{vmName}}' }],
        settings: [
          { setting: 'Disks on vSAN', value: 'Move them to another datastore first: vSAN-backed disks don’t import' },
          { setting: 'Encryption storage policy', value: 'Remove it first: encrypted disks don’t import' },
          { setting: 'Snapshots', value: 'Consolidate or delete them: they make the import much slower' },
          { setting: 'Datastore name', value: 'Rename it if it contains special characters such as +' },
          { setting: 'vTPM with BitLocker or LUKS', value: 'Suspend or turn off the encryption and keep the recovery key: vTPM state can’t move' },
        ],
      },
      verify: { expected: '{{vmName}} has no vSAN or encrypted disks, no snapshots, and its recovery keys are saved somewhere other than the VM.' },
      rollback: 'Nothing to undo: this only reads. Re-enable anything you suspended if you postpone.',
      sources: [S.migrate],
    },
    {
      key: 'prepare',
      title: 'Prepare the guest',
      diagramFocus: ['esxi'],
      why: 'Drivers and tools are easiest to change while the VM still runs on the old hypervisor.',
      portal: {
        settings: [
          { setting: 'Network settings', value: 'Note IP address, mask, gateway, DNS and any DHCP reservation: the network adapter changes' },
          { setting: 'Windows', value: 'Install the VirtIO drivers from the virtio-win ISO now, so they’re there on first boot' },
          { setting: 'Linux', value: 'Make sure the VirtIO drivers are in the initramfs' },
          { setting: 'VMware Tools', value: 'Uninstall them, as Proxmox advises (harder to remove afterwards)' },
        ],
      },
      watchOut: 'Uninstalling VMware Tools can remove the VMXNET3 network driver, so the VM may lose its network until it’s migrated. Do this step at the start of the maintenance window, from the console.',
      verify: { expected: 'The network settings are written down, the VirtIO drivers are installed (Windows) or available (Linux), and VMware Tools is gone.' },
      rollback: 'Reinstall VMware Tools from the ESXi Host Client if you postpone.',
      sources: [S.migrate, S.drivers],
    },
    {
      key: 'connect',
      title: 'Connect Proxmox VE to the ESXi host',
      diagramFocus: ['pve', 'esxi'],
      why: 'Adding the ESXi host as an import source lets Proxmox VE read the VM list and disks directly.',
      portal: {
        breadcrumb: [{ item: 'Proxmox VE' }, { item: 'Datacenter' }, { item: 'Storage' }, { item: 'Add' }, { item: 'ESXi' }],
        settings: [
          { setting: 'ID', value: 'esxi-import' },
          { setting: 'Server', value: '{{esxiHost}} (the ESXi host itself; vCenter works but is much slower)' },
          { setting: 'Username / Password', value: 'An ESXi administrator; type the password into the form' },
          { setting: 'Skip Certificate Verification', value: 'Only if the host uses a self-signed certificate and you can’t add its CA' },
        ],
      },
      verify: { expected: 'Selecting esxi-import in the resource tree lists {{vmName}} and the host’s other VMs.' },
      rollback: 'Datacenter > Storage > select esxi-import > Remove. Nothing on ESXi changes.',
      sources: [S.migrate],
    },
    {
      key: 'import',
      title: 'Import the VM with the source powered off',
      diagramFocus: ['esxi', 'pve'],
      why: 'Importing from a powered-off source gives a consistent copy of every disk.',
      portal: {
        breadcrumb: [{ item: 'esxi-import' }, { item: '{{vmName}}' }, { item: 'Import' }],
        settings: [
          { setting: 'VM ID', value: '{{vmid}}' },
          { setting: 'Storage', value: '{{storage}}' },
          { setting: 'Network bridge', value: '{{bridge}}' },
          { setting: 'Advanced', value: 'Per-disk storage, NIC model (VirtIO), skip disks or CD-ROMs you don’t need' },
          { setting: 'Resulting Config', value: 'Check it, then power off {{vmName}} on ESXi and select Import' },
        ],
      },
      watchOut: 'Live import starts the VM while data copies, but if the import fails everything written since it started is lost. Use it only after you’ve practised on a test VM.',
      verify: { expected: 'The import task finishes without errors and VM {{vmid}} appears under the Proxmox node.' },
      rollback: 'Delete VM {{vmid}} in Proxmox VE and power {{vmName}} back on in ESXi: the source wasn’t changed.',
      sources: [S.migrate],
    },
    {
      key: 'virtio',
      title: 'Boot it and switch Windows to VirtIO SCSI',
      diagramFocus: ['pve'],
      why: 'VirtIO SCSI is much faster than emulated SATA or IDE. Windows needs the driver loaded before its boot disk can move.',
      portal: {
        settings: [
          { setting: 'First boot', value: 'If it doesn’t boot, set the boot disk bus to SATA or IDE and try again' },
          { setting: '1. Temporary disk', value: 'Add a 1 GB disk on a VirtIO SCSI controller; Windows installs the vioscsi driver from the VirtIO ISO' },
          { setting: '2. Shut down', value: 'Remove the temporary disk, detach the boot disk and re-add it as SCSI' },
          { setting: '3. Boot order', value: 'Check the original boot disk is first in Options > Boot Order' },
          { setting: 'Best practice', value: 'VirtIO SCSI single controller, IO thread and discard on, a ballooning device' },
        ],
      },
      watchOut: 'Moving a Windows boot disk to VirtIO SCSI without the temporary-disk step causes an INACCESSIBLE BOOT DEVICE stop.',
      verify: { expected: 'Windows boots from the SCSI disk and Device Manager shows the Red Hat VirtIO SCSI controller. Linux guests boot with VirtIO without extra steps.' },
      rollback: 'Shut down, detach the boot disk and re-add it as SATA or IDE.',
      sources: [S.virtio, S.migrate],
    },
    {
      key: 'agent',
      title: 'Install the QEMU guest agent',
      diagramFocus: ['pve'],
      why: 'The agent lets Proxmox shut the VM down cleanly, see its IP addresses and freeze the file system for consistent backups.',
      cli: { tool: 'other', code: 'qm set {{vmid}} --agent 1' },
      portal: {
        settings: [
          { setting: 'Debian or Ubuntu guest', value: 'apt-get install qemu-guest-agent, then systemctl start qemu-guest-agent' },
          { setting: 'Windows guest', value: 'qemu-ga-x86_64.msi from the guest-agent folder on the VirtIO ISO' },
        ],
      },
      verify: { shell: 'bash', code: 'qm agent {{vmid}} ping', expected: 'No output and no error: the agent is answering.' },
      rollback: 'qm set {{vmid}} --agent 0',
      sources: [S.agent, S.qm],
    },
    {
      key: 'network',
      title: 'Put the network settings back',
      diagramFocus: ['pve', 'users'],
      why: 'The guest sees a new network adapter with a new name and MAC address, so its old settings don’t apply.',
      portal: {
        settings: [
          { setting: 'Static IP', value: 'Set the address you noted on the new adapter' },
          { setting: 'DHCP reservation', value: 'Update it to the new MAC address, or set the old MAC on the VM’s network device' },
        ],
      },
      verify: { expected: 'The VM has its old IP address, and users and dependent systems can reach it.' },
      rollback: 'Shut VM {{vmid}} down and power {{vmName}} back on in ESXi.',
      sources: [S.migrate],
    },
  ],
  finalChecks: 'Leave the VMware copy powered off for an agreed period (a week of normal use is common), then delete it. Once every VM has moved, remove the esxi-import storage entry.',
  teardown: 'Datacenter > Storage > remove esxi-import. Delete the old VMs from ESXi only once their owners have signed off.',
  related: {
    tools: ['vmware-exit-calculator', 'vm-rightsizing-calculator'],
    walkthroughs: ['vms-containers-serverless'],
    articles: ['vmware-exit-cost-comparison-hyper-v-proxmox'],
    guides: ['proxmox-cluster', 'proxmox-backup-server'],
  },
  nextSteps: [
    { label: 'Build a Proxmox VE cluster', href: '/guides/proxmox-cluster' },
    { label: 'Back up the VMs with Proxmox Backup Server', href: '/guides/proxmox-backup-server' },
  ],
  faqs: [
    { question: 'Can Proxmox import VMs from VMware ESXi?', answer: 'Yes. Proxmox VE 8 and later include an ESXi import wizard: add the ESXi host under Datacenter > Storage > Add > ESXi, select a VM and choose Import. Proxmox tested it with ESXi 6.5 to 8.0.' },
    { question: 'Should I connect to vCenter or the ESXi host?', answer: 'The ESXi host. Proxmox says importing through vCenter works but dramatically reduces performance.' },
    { question: 'Why won’t my Windows VM boot on VirtIO SCSI?', answer: 'Windows needs the vioscsi driver before its boot disk moves. Add a small temporary VirtIO SCSI disk so Windows installs the driver, then move the boot disk.' },
    { question: 'What can’t be imported?', answer: 'Disks on vSAN and disks encrypted through a storage policy. Datastore names with special characters can also fail, and VMs with snapshots import much more slowly.' },
    { question: 'How do I roll back?', answer: 'Shut the Proxmox VM down and power the original VM back on in ESXi. The import only reads from the source, so it’s unchanged.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, VMware exit wave). All labels and limits from Proxmox’s Migrate to Proxmox VE wiki page (27 May 2026), the Windows VirtIO block driver page and the guest agent page; qm syntax checked against the qm(1) man page for Proxmox VE 9.3.1. Not run here: there’s no Proxmox VE or ESXi host in this environment. The VMXNET3 watch-out is our inference from removing VMware Tools; Proxmox’s page says only to remove old guest tools first.',
}
