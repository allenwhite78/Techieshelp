/**
 * Upgrade guide (C2 proposal round 2, 22 Dec 2026): vSphere 8.0 Update 3 to 9.1 with VCF Operations, no NSX or SDDC Manager.
 * LOCK-OUT RISK: seeded as a draft for Chalks. Written under the label-to-source check (npm run guides:labels).
 * Sources checked 22 Dec 2026 (Broadcom TechDocs unless stated):
 * - Upgrading vSphere 8 and optionally vSAN and Aria Operations 8 to 9.1.x: scope, order (VCF Operations, license server,
 *   vCenter, ESX, vSAN format, vSAN File Service), VCF Operations and license server needed to license 9.1.x.
 * - Upgrading to vSphere Foundation 9.1.x: forward-only rule with the 9.1.0 and 9.1.1 examples; 9.1.2 released 24 Nov 2026.
 * - Upgrading the vCenter appliance (9.1), Prerequisites, GUI upgrade: VVF or VCF only, new appliance on ESX 8.0 U1 or later,
 *   temporary IP, two stages, old appliance powered off, snapshot first, DRS, ports 22 and 443, DNS.
 * - Prepare ESX hosts for the vCenter upgrade (9.0): hosts 8.0 or later, lockdown mode, custom certificates, HA.
 * - vSphere product support notes (9.0): removed and deprecated features.
 * - Switching from baselines to images; remediating against an image (9.0); Upgrade ESX to 9.1 (vCenter first).
 * - Add a license server (9.1); Assign a primary license; Licensing; Licensing overview (90 days, 180-day usage reports).
 * - KB 391170 (end-of-life devices), KB 438776 and 453081 (image Edit, Validate, Save, Run Pre-check, Remediate All),
 *   KB 320223 (going back to the old vCenter), KB 1033604 (Shift+R).
 * Not run here (no vSphere). The 9.1 wizard's own step pages couldn't be read, so its screens are described, not quoted.
 */
import type { GuideSeed } from '.'

const V91 = 'https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/9-1/vcenter-upgrade/upgrading-and-updating-the-vcenter-server-appliance'
const V90 = 'https://techdocs.broadcom.com/us/en/vmware-cis/vsphere/vsphere/9-0'
const VCF = 'https://techdocs.broadcom.com/us/en/vmware-cis/vcf/vcf-9-0-and-later'
const KB = 'https://knowledge.broadcom.com/external/article'
const S = {
  order: { title: 'Upgrading vSphere 8 and optionally vSAN and Aria Operations 8 to 9.1.x (Broadcom)', url: `${VCF}/9-1/deployment/upgrading-your-vsphere-foundation-to-9-1/upgrade-to-91-from-vsphere-8-and-aria-8-environments(1).html` },
  forward: { title: 'Upgrading to vSphere Foundation 9.1.x (Broadcom)', url: `${VCF}/9-1/deployment/upgrading-your-vsphere-foundation-to-9-1.html` },
  vcenter: { title: 'Upgrading the vCenter appliance to 9.1 (Broadcom)', url: `${V91}.html` },
  prereq: { title: 'Prerequisites for upgrading the vCenter appliance to 9.1 (Broadcom)', url: `${V91}/prerequisites-for-upgrading-the-appliance.html` },
  gui: { title: 'GUI upgrade of the vCenter appliance to 9.1 (Broadcom)', url: `${V91}/gui-upgrade-of-the-vcsa-and-psc-appliance.html` },
  hostsReady: { title: 'Prepare ESX hosts for the vCenter appliance upgrade (Broadcom)', url: `${V90}/vcenter-upgrade/upgrading-and-updating-the-vcenter-server-appliance/preparing-to-upgrade-vcenter-server-appliance/prepare-esxi-hosts-for-vcenter-server-appliance-upgrade.html` },
  removed: { title: 'vSphere 9.0 product support notes: removed and deprecated features (Broadcom)', url: `${VCF}/9-0/release-notes/vmware-cloud-foundation-90-release-notes/platform-product-support-notes/product-support-notes-vsphere.html` },
  images: { title: 'Convert a cluster or host from baselines to images (Broadcom)', url: `${V90}/managing-host-and-cluster-lifecycle/using-images-to-install-and-update-esxi-hosts-and-clusters/switching-from-baselines-to-images.html` },
  remediate: { title: 'Remediating a cluster or a standalone host against an image (Broadcom)', url: `${V90}/managing-host-and-cluster-lifecycle/using-images-to-install-and-update-esxi-hosts-and-clusters/remediating-a-cluster-or-a-standalone-host-against-a-single-image.html` },
  hcl: { title: 'Hardware compatibility checks for clusters and hosts (Broadcom)', url: `${V90}/managing-host-and-cluster-lifecycle/hardware-compatibility-checks.html` },
  ops: { title: 'Upgrade to or deploy VCF Operations 9.1 (Broadcom)', url: `${VCF}/9-1/deployment/upgrading-cloud-foundation/upgrade-backup-and-restore.html` },
  licServer: { title: 'Add a license server to VCF Operations 9.1 (Broadcom)', url: `${VCF}/9-1/fleet-management/manual-adding-vcf-components-post-deployment/add-license-server.html` },
  licensing: { title: 'Licensing in 9.1 (Broadcom)', url: `${VCF}/9-1/licensing.html` },
  assign: { title: 'Assign a primary license to a vCenter instance in 9.1 (Broadcom)', url: `${VCF}/9-1/licensing/assign-a-licenses-to-a-vcenter-instance.html` },
  licOverview: { title: 'Licensing overview for 9.1 (Broadcom)', url: `${VCF}/9-1/licensing/licensing-overview.html` },
  devices: { title: 'End-of-life I/O devices and drivers in ESX 9.0, KB 391170 (Broadcom)', url: `${KB}/391170` },
  offline: { title: 'Manual or offline upgrades with vSphere Lifecycle Manager, KB 453081 (Broadcom)', url: `${KB}/453081/manual-or-offline-esxi-upgrades-using-vs.html` },
  editImage: { title: 'Vendor add-ons in a cluster image, KB 438776 (Broadcom)', url: `${KB}/438776/missing-upgrade-options-for-vendor-addon.html` },
  revertVc: { title: 'Go back to the old vCenter after a failed upgrade, KB 320223 (Broadcom)', url: `${KB}/320223/revert-a-failed-migration-of-vcenter-ser.html` },
  revertEsx: { title: 'Reverting to a previous version of ESXi, KB 1033604 (Broadcom)', url: `${KB}?legacyId=1033604` },
}

export const vsphere8To9Upgrade: GuideSeed = {
  slug: 'vsphere-8-to-9-upgrade',
  title: 'Upgrade vSphere 8 to vSphere 9: vCenter first, then the ESX hosts',
  summary: 'Move a vSphere 8.0 Update 3 estate to 9.1 before support ends on 11 October 2027: check the hardware and builds, clear features version 9 removes, set up the new licensing, back up and upgrade vCenter, then upgrade the ESX hosts one at a time with a Lifecycle Manager image.',
  outcome: 'By the end vCenter and every ESX host run 9.1 with a licence assigned, your clusters are managed with images, and you kept the old vCenter appliance until you were sure you didn’t need it.',
  inShort: 'Check every host’s processor, server model and I/O devices against Broadcom’s Compatibility Guide, and pick a 9.1 release newer than your 8.0 build. Move clusters from baselines to images and replace sign-in methods version 9 removes. Set up VCF Operations and a license server, because 9.1 can’t be licensed without them. Snapshot vCenter, then run the 9.1 installer: it builds a new appliance, copies the data and powers off the old one. Assign the licence. Then set the cluster image to ESX 9.1, run the pre-check, upgrade one host, and do the rest.',
  keyPoints: [
    { point: 'The order is VCF Operations, license server, vCenter, ESX hosts, then vSAN.' },
    { point: 'You can only upgrade to a release that came out after the 8.0 build you run.' },
    { point: 'A host with an end-of-life device can lose its storage, network or configuration in the upgrade, so check hardware first.' },
    { point: 'vCenter 9 has no Lifecycle Manager baselines: clusters use images, and you can’t switch back.' },
    { point: 'The vCenter upgrade leaves the old appliance powered off, which is your quickest way back.' },
  ],
  guideType: 'migrate',
  category: 'virtualisation',
  vendors: ['vmware'],
  product: 'VMware vSphere',
  difficulty: 'advanced',
  timeMinutes: 480,
  costNote: 'Needs a vSphere Foundation or Cloud Foundation subscription',
  freeToTry: false,
  worksWith: 'vCenter and ESXi 8.0 Update 3 to 9.1.x, with or without vSAN and Aria Operations (December 2026). Not for NSX, SDDC Manager, Enhanced Linked Mode or vCenter High Availability, which have their own procedures.',
  licences: 'A VMware vSphere Foundation or VMware Cloud Foundation subscription. Broadcom supports the 9.1 vCenter upgrade only with one of those.',
  roles: [
    { role: 'Administrator on vCenter, and the appliance’s root account' },
    { role: 'Administrator in VCF Operations, to manage licences' },
    { role: 'A Broadcom Support Portal role that can download the software' },
    { role: 'Console access to the hosts (such as iDRAC or iLO), in case one doesn’t come back' },
  ],
  prerequisites: [
    { item: 'vCenter ({{vcenter}}) and every host on 8.0 Update 3 or later.' },
    { item: 'Spare capacity in {{cluster}} to run every VM with one host out of service.' },
    { item: 'Forward and reverse DNS for vCenter, VCF Operations and the license server, and a free temporary IP address on vCenter’s network.' },
    { item: 'Backup, monitoring and storage products that support vSphere 9.1. Check each vendor’s own list.' },
    { item: 'The 9.1 vCenter ISO, ESX 9.1 image, server vendor’s add-on, VCF Operations and license server downloads.' },
  ],
  blastRadius: 'Management of the whole estate while vCenter is upgraded: running VMs carry on, but you can’t manage them through vCenter. Then each host in turn, with its VMs moved off first.',
  productionWarning: 'Try it on a test cluster first. Don’t start the hosts until vCenter has been healthy for a while: once hosts run 9.1, going back to the old vCenter is no longer a simple step.',
  lockout: {
    beforeYouStart: 'Write down which ESX host runs the vCenter appliance and test signing in to that host directly with its root account from your password manager. Check you know the vCenter administrator@vsphere.local password, that lockdown mode is off on that host, and that you can reach the hosts’ out-of-band consoles. If you sign in with Integrated Windows Authentication, a smart card or RSA SecurID, move to a supported method first, because vCenter 9 removes them.',
    undo: 'vCenter: sign in to the ESX host directly, power off the new vCenter appliance, then power on the old one. Never run both at once, because they share a name and IP address. Wait for its services, sign in and check the inventory. If it won’t start, revert to the snapshot. Do this before any host moves to 9.1. ESX host: at the console, press Shift+R while the boot loader’s progress bar loads and choose the previous version. If that isn’t offered, reinstall ESXi 8 on that host and add it back.',
  },
  sceneSlug: 'guide-vsphere-9-upgrade',
  variables: [
    { key: 'vcenter', label: 'vCenter name', default: 'vcenter01.contoso.example', pattern: '^[A-Za-z0-9.-]+$' },
    { key: 'cluster', label: 'Cluster name', default: 'Cluster01', pattern: '^[A-Za-z0-9 ._-]+$' },
    { key: 'target', label: 'Target 9.1 release', default: '9.1.2', pattern: '^9\\.1\\.[0-9]+$', help: 'Must have been released after your 8.0 build' },
  ],
  steps: [
    {
      key: 'check',
      title: 'Check the hardware and your upgrade path',
      diagramFocus: ['hosts'],
      why: 'Some servers that run ESXi 8 can’t run version 9. Broadcom also blocks an upgrade to any release older than the one you’re on: 8.0 Update 3j can’t go to 9.1.0, but it can go to 9.1.1.',
      portal: {
        settings: [
          { setting: 'Release', value: 'A 9.1 release newer than both your vCenter and ESXi builds, confirmed in Broadcom’s Interoperability Matrix' },
          { setting: 'Server model and I/O devices', value: 'Listed for ESX 9.1 in the Broadcom Compatibility Guide' },
          { setting: 'End-of-life devices', value: 'None from the spreadsheet attached to KB 391170' },
          { setting: 'Processor', value: 'Not discontinued for version 9 in Broadcom’s CPU support article' },
        ],
      },
      cli: { tool: 'other', code: '# On each host, over SSH or in the ESXi Shell\nvmware -vl\nesxcli hardware platform get\nesxcli hardware cpu list | grep -m1 Brand\nesxcli network nic list\nesxcli storage core adapter list' },
      watchOut: 'Don’t skip the device list. Broadcom warns that upgrading a host with an end-of-life device can cost you access to its datastores, its network or its configuration, and that you can’t recover from it. Turn SSH off again when you’re done.',
      verify: { expected: 'Every host’s model, processor, network cards and storage adapters are on the 9.1 list, and you’ve written down each build.' },
      rollback: 'Nothing has changed yet.',
      sources: [S.order, S.forward, S.devices, S.hcl],
    },
    {
      key: 'clear',
      title: 'Clear what version 9 removes',
      diagramFocus: ['hosts', 'oldvc'],
      why: 'vCenter 9 drops several features. Moving off them while everything still runs version 8 means one change at a time.',
      portal: {
        settings: [
          { setting: 'Lifecycle Manager baselines', value: 'Convert each cluster to an image. Hosts must be 8.0 or later and boot from disk' },
          { setting: 'Integrated Windows Authentication, smart cards, RSA SecurID', value: 'Move to a supported identity source and test it' },
          { setting: 'Monitoring that uses CIM or SFCB', value: 'Ask the vendor for a version that doesn’t: ESX 9 removes both' },
          { setting: 'N-Port ID Virtualization, Storage I/O Control, Storage DRS I/O balancing', value: 'Stop relying on them' },
          { setting: 'Host Profiles, Auto Deploy, Virtual Volumes', value: 'Still there but deprecated. Plan their replacement' },
        ],
      },
      watchOut: 'Converting a cluster to an image can’t be reversed. A cluster with mixed hardware is different: Broadcom says to upgrade its hosts to version 9 first, then convert it to a composite image.',
      verify: { expected: 'Every cluster’s Updates tab shows an image, and an administrator has signed in with the new method.' },
      rollback: 'You can’t go back to baselines, but an image on version 8 keeps patching the hosts as before. For sign-in, keep the old identity source until the new one is proven.',
      sources: [S.removed, S.images],
    },
    {
      key: 'licensing',
      title: 'Set up VCF Operations and the license server',
      diagramFocus: ['ops'],
      why: 'Version 9.1 is licensed through VCF Operations and a license server, not with keys typed into vCenter. Broadcom’s order puts both before vCenter. If you have Aria Operations 8.18, upgrade it. If not, deploy VCF Operations 9.1 from its OVA file.',
      portal: {
        breadcrumb: [{ item: 'VCF Operations' }, { item: 'Manage' }, { item: 'Licensing' }, { item: 'Licenses & Registration' }],
        settings: [
          { setting: 'Manage > License Servers > Add License Server', value: 'Copy the registration key and keep it in your password manager' },
          { setting: 'License server OVA', value: 'In the vSphere Client, right-click vCenter, choose Deploy OVF template, and enter the name, network settings and registration key' },
          { setting: 'Connectivity to VCF Operations', value: 'Connected, on the License Server Details page' },
        ],
      },
      watchOut: 'If you’re upgrading Aria Operations, take a snapshot first and back up any built-in dashboards you’ve changed: the upgrade resets them. Delete the snapshot afterwards.',
      verify: { expected: 'The license server shows Connected, it’s registered with the VCF Business Services console, and your version 9 licence is in VCF Operations with enough capacity for every host.' },
      rollback: 'vCenter and the hosts haven’t changed. Remove the new appliances, or go back to the Aria Operations snapshot.',
      sources: [S.order, S.ops, S.licServer, S.licensing],
    },
    {
      key: 'backup',
      title: 'Back up vCenter and get it ready',
      diagramFocus: ['oldvc', 'backup'],
      why: 'Broadcom tells you to take a snapshot of the appliance in case the upgrade fails. A file-based backup kept somewhere else also covers you if the storage under the snapshot fails.',
      portal: {
        settings: [
          { setting: 'File-based backup', value: 'From the vCenter Management Interface at https://{{vcenter}}:5480, to a server outside this cluster' },
          { setting: 'Snapshot', value: 'Of the vCenter VM, just before you start' },
          { setting: 'DRS on the cluster that will hold the new appliance', value: 'Manual or Partially Automated until the upgrade ends' },
          { setting: 'Ports', value: '22 open on the old appliance, 443 open on the host it runs on' },
          { setting: 'Clocks', value: 'The same on every system' },
        ],
      },
      watchOut: 'If your hosts use custom certificates, read Broadcom’s host preparation page first, so vCenter’s own certificate authority doesn’t overwrite them. With vSphere HA, SSL certificate checking must be on, or HA won’t configure on upgraded hosts.',
      verify: { expected: 'The backup finished today, the snapshot exists, and the host holding vCenter isn’t in lockdown or maintenance mode.' },
      rollback: 'Set DRS back to its earlier level and delete the snapshot if you don’t go ahead.',
      sources: [S.prereq, S.hostsReady],
    },
    {
      key: 'vcenter',
      title: 'Upgrade vCenter',
      diagramFocus: ['oldvc', 'newvc'],
      why: 'The upgrade is a move to a new appliance. Stage 1 deploys it with a temporary IP address. Stage 2 copies the data, gives it the old name and address, starts its services and powers off the old one.',
      portal: {
        settings: [
          { setting: 'Where to run it', value: 'The installer on the {{target}} vCenter ISO, from a Windows, Linux or Mac computer on the same network as vCenter' },
          { setting: 'Stage 1', value: 'Point it at the old appliance and at the host or vCenter that will hold the new one. Choose a storage size that suits the database, and the temporary network settings' },
          { setting: 'Stage 2', value: 'Choose which data to copy, then let it finish' },
        ],
      },
      watchOut: 'Have a second way in open before stage 2: a browser signed in to the ESX host itself. vCenter is unavailable during the copy, and the vSphere Client can’t show you what’s happening. If you deploy straight to a host, only ephemeral distributed port groups are offered.',
      verify: { expected: 'You can sign in at https://{{vcenter}}, it reports {{target}}, all hosts and VMs are listed, and the old appliance is powered off.' },
      rollback: 'Before any host moves to 9.1: from the ESX host, power off the new appliance, then power on the old one and check the inventory. If it won’t start, use the snapshot.',
      sources: [S.vcenter, S.gui, S.prereq, S.revertVc],
    },
    {
      key: 'licence',
      title: 'Assign the licence and check vCenter',
      diagramFocus: ['newvc', 'ops'],
      why: 'You give a licence to the vCenter, and its hosts are covered automatically. It needs enough capacity for every host on that vCenter, including those still on ESXi 8.',
      portal: {
        breadcrumb: [{ item: 'VCF Operations' }, { item: 'Manage' }, { item: 'Licensing' }, { item: 'Licenses & Registration' }],
        settings: [
          { setting: 'Version 9+ tab, vCenter Systems table', value: 'Select {{vcenter}}. A vCenter you’ve just connected to VCF Operations can take 20 minutes to appear' },
          { setting: 'Assign Primary License', value: 'Your vSphere Foundation or Cloud Foundation licence, then Assign' },
          { setting: 'Usage reports', value: 'At least every 180 days. Automatic or one click when connected, a manual upload when disconnected' },
        ],
      },
      watchOut: 'If the licence lapses, you have 90 days to update it. After that the hosts disconnect from vCenter and you can’t start VMs, although running ones aren’t stopped. Put the reports in someone’s calendar. Set DRS back to its normal level now.',
      verify: { expected: 'The Primary Licenses column shows the licence on {{vcenter}}, and backups, monitoring and one test vMotion work.' },
      rollback: 'As for the vCenter step, as long as every host is still on version 8.',
      sources: [S.assign, S.licensing, S.licOverview],
    },
    {
      key: 'hosts',
      title: 'Upgrade the ESX hosts',
      diagramFocus: ['newvc', 'hosts'],
      why: 'With DRS on automatic, Lifecycle Manager moves the VMs off a host, upgrades it and goes on to the next. Do one host by itself first and let it run before you do the others.',
      portal: {
        breadcrumb: [{ item: '{{cluster}}' }, { item: 'Updates' }, { item: 'Hosts' }, { item: 'Image' }],
        settings: [
          { setting: 'Lifecycle Manager > Actions > Import Updates', value: 'Only if vCenter has no internet access: the ESX and vendor add-on bundles' },
          { setting: 'Edit', value: 'ESX {{target}} and the matching add-on from your server vendor' },
          { setting: 'Validate, then Save', value: 'No conflicts. Saving doesn’t change the hosts' },
          { setting: 'Run Pre-check', value: 'No errors on any host' },
          { setting: 'First host, then Remediate All', value: 'One host, a day or so of normal running, then the rest' },
        ],
      },
      watchOut: 'VMs that can’t move, such as those with a passed-through device or on local storage, need shutting down first. If one host fails, the rest of the cluster stops, so check it’s finished rather than assume. Without automatic DRS you have to move the VMs yourself.',
      verify: { expected: 'The Image page shows every host compliant, and vmware -vl on a host reports ESX {{target}}.' },
      rollback: 'At the host’s console, restart and press Shift+R while the boot loader’s progress bar loads, then choose the previous version. This works only after some kinds of upgrade, so if it isn’t offered, reinstall ESXi 8 on that host.',
      sources: [S.remediate, S.editImage, S.offline, S.revertEsx],
    },
    {
      key: 'finish',
      title: 'Finish with vSAN and clean up',
      diagramFocus: ['newvc', 'hosts'],
      why: 'Broadcom’s order ends with the vSAN on-disk format and then vSAN File Service. Both wait until every host in the cluster is on 9.1.',
      watchOut: 'Leave the vSAN format and the VMs’ hardware version until you’re certain you won’t go back: older hosts can’t use the newer ones. If you don’t use vSAN, there’s nothing to do here.',
      verify: { expected: 'No health alarms you can’t explain, every host on {{target}}, and a VM restored from last night’s backup starts.' },
      rollback: 'There’s no way back once the vSAN format is upgraded.',
      sources: [S.order],
    },
  ],
  finalChecks: '{{vcenter}} and every host in {{cluster}} run {{target}}, the licence is assigned, the cluster image is compliant, DRS and HA are back to normal, SSH is off on the hosts, and backups and monitoring work.',
  teardown: 'After a week or two of normal running, delete the vCenter snapshot, then the old powered-off appliance. Keep the file-based backup until your next one has been tested.',
  related: {
    tools: ['vmware-exit-calculator', 'vm-rightsizing-calculator'],
    walkthroughs: ['vm-live-migration', 'change-advisory-board'],
    articles: ['it-end-of-support-dates', 'vmware-exit-cost-comparison-hyper-v-proxmox'],
    cheatSheets: [],
    guides: ['vmware-to-proxmox-migration', 'hyper-v-first-vms'],
  },
  nextSteps: [
    { label: 'Compare the cost of leaving VMware', href: '/apps/vmware-exit-calculator' },
    { label: 'Migrate ESXi virtual machines to Proxmox VE', href: '/guides/vmware-to-proxmox-migration' },
  ],
  faqs: [
    { question: 'When does vSphere 8 support end?', answer: 'General support for vSphere 8.0 ends on 11 October 2027.' },
    { question: 'Can I upgrade vSphere 7 straight to 9.1?', answer: 'No. This route starts from vCenter and ESXi 8.0 Update 3, so upgrade to that first.' },
    { question: 'Do I upgrade vCenter or the hosts first?', answer: 'vCenter first, then the hosts. VCF Operations and the license server come before both, because 9.1 can’t be licensed without them.' },
    { question: 'Will my vSphere 8 licence keys work with vSphere 9?', answer: 'No. Version 9 uses licences managed in VCF Operations. A current subscription comes with a version 9 licence as well as keys for version 8.' },
    { question: 'Can I go back to vSphere 8 after the upgrade?', answer: 'vCenter can go back to the old appliance while every host is still on version 8. A single host may be able to return to its previous version from the boot loader. After you upgrade the vSAN format, there’s no way back.' },
  ],
  status: 'draft',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 22 Dec 2026 by build chat 2 (C2 proposal round 2) under the label-to-source check. Lock-out risk (vCenter is replaced, sign-in methods are removed, hosts are upgraded), so a draft for Chalks. Not run: no vSphere here. Targets 9.1, Broadcom’s current line, and follows its page for vSphere 8 estates without NSX or SDDC Manager. Broadcom’s 9.1 pages for the installer’s stage 1 and stage 2 couldn’t be read, so step 5 describes the screens and quotes no labels. The removed features, baseline conversion, host preparation and remediation pages are the 9.0 versions. KB 450972 and the CPU articles (318697, 428874) couldn’t be opened: the release rule comes from the vSphere Foundation 9.1 page instead, and step 1 names no processors. KB 320223 covers upgrades up to 8.x; 9.1 also leaves the old appliance powered off, and Broadcom’s prerequisites page asks for the snapshot. Please check on a real estate: the Shift+R way back from 9.1. KB 1033604 is general, says it depends on how the host was upgraded, and could only be read in search results. Ours, not Broadcom’s: the esxcli commands, the file-based backup as well as the snapshot, knowing which host runs vCenter and testing root on it, never running both appliances, going back only before any host moves, one host first with a pause, VMs that can’t move, the test vMotion, delaying the vSAN format and VM hardware version, reinstalling ESXi 8 as a fallback, and the clean-up times. Support end date from our IT Calendar.',
}
