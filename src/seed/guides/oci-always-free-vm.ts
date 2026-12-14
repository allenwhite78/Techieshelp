/**
 * G3 (OCI), guide 2: an Always Free Ampere A1 VM in the home region, SSH with your own key and locked to your IP,
 * patched, with a budget alert so anything that isn't free is noticed.
 * Written under the label-to-source check (npm run guides:labels).
 * Sources checked 14 Dec 2026:
 * - Always Free Resources: A1 first 1,500 OCPU hours and 9,000 GB hours a month (2 OCPUs and 12 GB), one
 *   instance or up to two of 1 OCPU; VM.Standard.E2.1.Micro up to two; Always Free compute must be in the home region;
 *   200 GB of Block Volume including boot volumes; idle reclamation (95th percentile CPU < 20%, network < 20%, memory
 *   < 20% for A1, over 7 days).
 * - FAQ: home region from the Profile menu > Tenancy.
 * - Managing Key Pairs: Ed25519 is supported for platform images; ssh-keygen (OpenBSD manual for -t, -f, -C).
 * - Creating an Instance: Compute > Instances > Create instance; Change image; Change shape > Virtual machine >
 *   Ampere > VM.Standard.A1.Flex (Always Free); Number of OCPUs; Amount of memory (GB); Create new virtual cloud
 *   network; Automatically assign public IPv4 address; Upload public key files (.pub); Create. A disabled shape isn't
 *   available in the current availability domain.
 * - Security Lists: default SSH rule on port 22; Oracle recommends allowing only authorised sources.
 * - Updating Rules in a Security List: VCN > Security Lists > Security rules > Edit. Rule fields (Source CIDR,
 *   Destination Port Range) from Configuring Security Rules to Use an LPG.
 * - Connecting to a Linux Instance: ssh -i <private_key_file> <username>@<public-ip-address>; opc for Oracle Linux,
 *   ubuntu for Ubuntu.
 * - Updating Software on Oracle Linux: sudo dnf upgrade.
 * - Creating a Budget: Billing & Cost Management > Budgets > Create Budget; Budget Scope; Target Compartment; Monthly;
 *   Budget Amount (minimum 1); Threshold Metric Actual Spend; Threshold Type Percentage of Budget; Email Recipients.
 * - Terminating an Instance: Permanently delete the attached boot volume (the Console keeps it by default);
 *   CLI --preserve-boot-volume defaults to false.
 * - Deleting a VCN: Actions > Delete > Search compartments... > Scan > Delete All.
 * - OCI CLI reference: compute instance list-vnics (--instance-id), compute instance terminate.
 * Not run here (no OCI tenancy, OCI CLI not installable here); the freshness job checks every oci command and flag.
 */
import type { GuideSeed } from '.'

const D = 'https://docs.oracle.com/en-us/iaas/Content'
const CLI = 'https://docs.oracle.com/en-us/iaas/tools/oci-cli/latest/oci_cli_docs/cmdref'
const S = {
  free: { title: 'Always Free Resources', url: `${D}/FreeTier/freetier_topic-Always_Free_Resources.htm` },
  faq: { title: 'Frequently Asked Questions (home region)', url: `${D}/GSG/Reference/faq.htm` },
  keys: { title: 'Managing Key Pairs on Linux Instances', url: `${D}/Compute/Tasks/managingkeypairs.htm` },
  keygen: { title: 'ssh-keygen manual (OpenBSD)', url: 'https://man.openbsd.org/ssh-keygen' },
  launch: { title: 'Creating an Instance', url: `${D}/Compute/Tasks/launchinginstance.htm` },
  seclists: { title: 'Security Lists', url: `${D}/Network/Concepts/securitylists.htm` },
  updateSl: { title: 'Updating Rules in a Security List', url: `${D}/Network/Concepts/update-securitylist.htm` },
  ruleFields: { title: 'Configuring Security Rules to Use an LPG (rule fields)', url: `${D}/Network/Tasks/give-lpg-sl.htm` },
  connect: { title: 'Connecting to a Linux Instance', url: `${D}/Compute/Tasks/connect-to-linux-instance.htm` },
  dnf: { title: 'Updating Software on Oracle Linux', url: 'https://docs.oracle.com/en/operating-systems/oracle-linux/software-management/sfw-mgmt-UpdateSoftwareonEnterpriseLinux.html' },
  budget: { title: 'Creating a Budget', url: `${D}/Billing/Tasks/create-budget.htm` },
  terminate: { title: 'Terminating an Instance', url: `${D}/Compute/Tasks/terminatinginstance.htm` },
  deleteVcn: { title: 'Deleting a VCN', url: `${D}/Network/Tasks/delete_vcn.htm` },
  vnics: { title: 'oci compute instance list-vnics (reference)', url: `${CLI}/compute/instance/list-vnics.html` },
  term: { title: 'oci compute instance terminate (reference)', url: `${CLI}/compute/instance/terminate.html` },
}

export const ociAlwaysFreeVm: GuideSeed = {
  slug: 'oci-always-free-vm',
  title: 'OCI Always Free VM: an Ampere A1 instance with SSH locked to your IP address',
  summary: 'Build an Always Free Arm virtual machine on Oracle Cloud Infrastructure: in your home region, within the free limits, with your own SSH key, SSH allowed only from your IP address, the operating system patched, and a budget alert so anything that isn’t free gets noticed.',
  outcome: 'By the end you have an Oracle Linux VM on the Always Free Ampere A1 shape that you can reach over SSH from your own address only, fully updated, with an email alert if the tenancy starts costing money.',
  inShort: 'Check your home region and the A1 limits (2 OCPUs and 12 GB in total). Make an Ed25519 key, then create an instance on VM.Standard.A1.Flex with a new VCN and public subnet, uploading your public key. Change the default security list’s SSH rule to your own IP, sign in as opc and run sudo dnf upgrade, and add a small monthly budget with an email alert.',
  keyPoints: [
    { point: 'Always Free compute instances must be created in the tenancy’s home region.' },
    { point: 'The A1 allowance is 1,500 OCPU hours and 9,000 GB hours a month: 2 OCPUs and 12 GB, as one instance or two of 1 OCPU.' },
    { point: 'Boot volumes count towards the 200 GB of free block storage.' },
    { point: 'Oracle may reclaim an Always Free instance that’s idle for 7 days (under 20% CPU at the 95th percentile, network and, on A1, memory).' },
    { point: 'Terminating in the Console keeps the boot volume unless you tick the box to delete it.' },
  ],
  guideType: 'deploy',
  category: 'oci',
  vendors: ['oracle'],
  product: 'OCI Compute',
  difficulty: 'beginner',
  timeMinutes: 40,
  costNote: 'Free within the Always Free limits; the budget alert catches anything outside them',
  freeToTry: true,
  worksWith: 'OCI Free Tier or paid tenancies, Oracle Linux platform images (December 2026)',
  licences: 'None beyond an OCI account.',
  roles: [{ role: 'A user who can manage instances and networks in the compartment, and budgets in the root compartment' }],
  prerequisites: [
    { item: 'An OCI account. A compartment for the VM ({{compartment}}), for example from the OCI compartments guide.' },
    { item: 'Your public IP address ({{myIp}}); search “what is my IP” from the network you’ll connect from.' },
    { item: 'An SSH client with ssh-keygen (OpenSSH).' },
  ],
  blastRadius: 'One VM and one VCN in one compartment, plus a budget. Nothing existing changes.',
  productionWarning: 'Always Free instances can be reclaimed if idle and capacity isn’t guaranteed. Don’t run anything you can’t rebuild.',
  sceneSlug: 'guide-oci-free-vm',
  variables: [
    { key: 'compartment', label: 'Compartment name', default: 'contoso-dev', pattern: '^[A-Za-z0-9._:-]{1,100}$' },
    { key: 'vmName', label: 'Instance name', default: 'contoso-a1-lab', pattern: '^[A-Za-z0-9._-]{1,60}$' },
    { key: 'myIp', label: 'Your public IP address', default: '203.0.113.10', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'publicIp', label: 'Instance public IP (after step 3)', default: '198.51.100.20', pattern: '^\\d{1,3}(\\.\\d{1,3}){3}$' },
    { key: 'email', label: 'Alert email', default: 'cloud-alerts@contoso.example', pattern: '^[^\\s@]+@[^\\s@]+$' },
  ],
  steps: [
    {
      key: 'limits',
      title: 'Check your home region and the free limits',
      diagramFocus: ['region'],
      why: 'Always Free compute only exists in your home region, which Oracle sets when the account is created and which can’t be changed. Knowing the limits up front stops a later surprise on the bill.',
      portal: {
        breadcrumb: [{ item: 'Profile menu' }, { item: 'Tenancy' }],
        settings: [
          { setting: 'Home region', value: 'Switch the Console to this region before you create anything' },
          { setting: 'VM.Standard.A1.Flex', value: 'Up to 2 OCPUs and 12 GB in total' },
          { setting: 'Block Volume', value: '200 GB in total, boot volumes included' },
        ],
      },
      watchOut: 'Oracle can reclaim Always Free instances that are idle over 7 days: under 20% CPU at the 95th percentile, under 20% network and, for A1, under 20% memory.',
      verify: { expected: 'You know your home region, and the Console is switched to it.' },
      rollback: 'Nothing to undo.',
      sources: [S.free, S.faq],
    },
    {
      key: 'key',
      title: 'Make an SSH key pair',
      diagramFocus: ['you'],
      why: 'Using your own key, with a passphrase, means the private key never leaves your machine. OCI supports Ed25519 keys on its platform images.',
      cli: { tool: 'other', code: 'ssh-keygen -t ed25519 -f ~/.ssh/oci_a1 -C "oci-a1"\n# enter a passphrase at the prompt; you upload ~/.ssh/oci_a1.pub in the next step' },
      watchOut: 'The Console can generate a key pair for you, but anyone who gets that private key can connect. If you use it, save it somewhere safe straight away.',
      verify: { shell: 'bash', code: 'ls -l ~/.ssh/oci_a1 ~/.ssh/oci_a1.pub', expected: 'Both files exist; only the .pub file is ever uploaded.' },
      rollback: 'Delete the two files.',
      sources: [S.keys, S.keygen, S.launch],
    },
    {
      key: 'create',
      title: 'Create the instance on the Always Free Ampere shape',
      diagramFocus: ['vcn', 'vm'],
      why: 'VM.Standard.A1.Flex is the Always Free Arm shape. Letting the wizard create a new VCN with a public subnet gives a working network in one go; the next step tightens it.',
      portal: {
        breadcrumb: [{ item: 'Compute' }, { item: 'Instances' }, { item: 'Create instance' }],
        settings: [
          { setting: 'Name', value: '{{vmName}}' },
          { setting: 'Create in compartment', value: '{{compartment}}' },
          { setting: 'Image', value: 'Oracle Linux (the default)' },
          { setting: 'Change shape', value: 'Virtual machine > Ampere > VM.Standard.A1.Flex' },
          { setting: 'Number of OCPUs / Amount of memory (GB)', value: '2 and 12 (or 1 and 6 to leave room for a second instance)' },
          { setting: 'Primary VNIC', value: 'Create new virtual cloud network, with a public subnet' },
          { setting: 'Automatically assign public IPv4 address', value: 'On' },
          { setting: 'Add SSH keys', value: 'Upload public key files (.pub): ~/.ssh/oci_a1.pub' },
        ],
      },
      cli: { tool: 'oci', code: '# the instance OCID is on its details page\noci compute instance list-vnics --instance-id ocid1.instance.oc1..PASTE_HERE \\\n  --query \'data[0]."public-ip"\'' },
      watchOut: 'If the A1 shape is greyed out, it isn’t available in that availability domain: pick another in Placement and try again. Leave the boot volume at its default size to stay inside 200 GB.',
      verify: { expected: 'The instance reaches Running, and its details page shows a public IP address. Note it as {{publicIp}}.' },
      rollback: 'Terminate the instance (see Tear down).',
      sources: [S.launch, S.free],
    },
    {
      key: 'ssh-rule',
      title: 'Allow SSH from your IP address only',
      diagramFocus: ['vcn'],
      why: 'The default security list allows SSH on port 22, and Oracle recommends allowing only the sources you trust. Narrowing it to your own address stops the internet-wide login attempts every public SSH port gets.',
      portal: {
        breadcrumb: [{ item: 'Virtual Cloud Networks' }, { item: 'your VCN' }, { item: 'Security Lists' }, { item: 'the VCN’s default security list' }],
        settings: [
          { setting: 'Security rules > Ingress Rules', value: 'Select the rule with Destination Port Range 22, then Edit' },
          { setting: 'Source CIDR', value: '{{myIp}}/32' },
        ],
      },
      watchOut: 'If your home or office IP address changes, SSH stops working. The Console still works: edit the rule again with the new address.',
      verify: { expected: 'The ingress rule for port 22 shows {{myIp}}/32 as its source.' },
      rollback: 'Edit the rule back to its previous Source CIDR (not recommended).',
      sources: [S.seclists, S.updateSl, S.ruleFields],
    },
    {
      key: 'connect',
      title: 'Connect and patch the server',
      diagramFocus: ['you', 'vm'],
      why: 'Platform images aren’t fully up to date on day one. Oracle recommends updating often for the latest security fixes. On Oracle Linux the user is opc; on Ubuntu it’s ubuntu.',
      cli: { tool: 'other', code: 'ssh -i ~/.ssh/oci_a1 opc@{{publicIp}}\n# on the instance:\nsudo dnf upgrade' },
      watchOut: 'If ssh hangs, check the security list rule from step 4 matches the address you’re connecting from.',
      verify: { shell: 'bash', code: 'ssh -i ~/.ssh/oci_a1 opc@{{publicIp}} uname -m', expected: 'aarch64 (the Arm shape). Run sudo dnf upgrade again until it has nothing to do.' },
      rollback: 'Nothing to undo; rebuild the instance if an update causes trouble.',
      sources: [S.connect, S.dnf],
    },
    {
      key: 'budget',
      title: 'Add a budget alert',
      diagramFocus: ['budget'],
      why: 'Always Free resources don’t cost anything, but a bigger shape, a second region or a larger disk would. A small budget on the whole tenancy emails you as soon as anything starts to cost money.',
      portal: {
        breadcrumb: [{ item: 'Budgets list page' }, { item: 'Create Budget' }],
        settings: [
          { setting: 'Budget Scope', value: 'Compartment' },
          { setting: 'Target Compartment', value: 'Your root compartment (the tenancy)' },
          { setting: 'Schedule', value: 'Monthly, Budget Amount 1' },
          { setting: 'Threshold Metric / Threshold Type', value: 'Actual Spend / Percentage of Budget' },
          { setting: 'Threshold %', value: '100' },
          { setting: 'Email Recipients', value: '{{email}}' },
        ],
      },
      watchOut: 'Creating a budget needs permission to manage budgets in the root compartment, and a compartment can only have one budget.',
      verify: { expected: 'The budget appears on the Budgets page with one alert rule.' },
      rollback: 'Delete the budget from the Budgets page.',
      sources: [S.budget],
    },
  ],
  finalChecks: 'The instance runs on VM.Standard.A1.Flex in the home region within 2 OCPUs and 12 GB, SSH works only from {{myIp}} with your key, sudo dnf upgrade has nothing left to do, and the budget alert is in place.',
  teardown: 'Compute > Instances > Actions menu > Terminate, tick Permanently delete the attached boot volume, then Terminate Instance (the Console keeps the boot volume by default; the CLI deletes it unless --preserve-boot-volume true). Then delete the VCN: Actions menu > Delete, Search compartments for resources associated with this VCN, Scan, Delete All. Delete the budget if you no longer need it. From the CLI: oci compute instance terminate --instance-id <instance OCID> --preserve-boot-volume false.',
  related: {
    tools: ['ssh-config-builder', 'budget-alert-generator'],
    walkthroughs: ['oci-vcn-packet-path', 'oci-tenancy-compartments'],
    articles: ['ssh-config-and-keys-guide', 'cloud-budgets-and-alerts'],
    cheatSheets: [],
    guides: ['oci-compartments-iam-policies', 'ubuntu-server-hardening', 'aws-ec2-session-manager'],
  },
  nextSteps: [
    { label: 'How a packet moves through an OCI VCN', href: '/walkthroughs/oci-vcn-packet-path' },
    { label: 'SSH config and key builder', href: '/apps/ssh-config-builder' },
  ],
  faqs: [
    { question: 'How much can I run for free on Ampere A1?', answer: 'Oracle gives every tenancy the first 1,500 OCPU hours and 9,000 GB hours a month on VM.Standard.A1.Flex, which works out at 2 OCPUs and 12 GB. You can use it as one instance or as two instances of 1 OCPU.' },
    { question: 'Can I create an Always Free VM in another region?', answer: 'No. Always Free compute instances must be in your tenancy’s home region, which you can see from the Profile menu > Tenancy.' },
    { question: 'Why might my free VM disappear?', answer: 'Oracle may reclaim Always Free instances that are idle for 7 days: CPU at the 95th percentile, network and (on A1) memory all under 20%.' },
    { question: 'Does terminating the VM delete its disk?', answer: 'In the Console the boot volume is kept unless you tick Permanently delete the attached boot volume. The CLI’s terminate command deletes it unless you pass --preserve-boot-volume true.' },
    { question: 'Which user do I sign in as?', answer: 'opc on Oracle Linux images and ubuntu on Ubuntu images.' },
  ],
  status: 'published',
  reviewIntervalDays: 90,
  reviewNotes: 'Written 14 Dec 2026 by build chat 2 (G3, OCI) under the label-to-source check. Not run (no OCI tenancy; OCI CLI not installable in C2’s workspace). Oracle’s Always Free page gives the default boot volume as both 47 GB and 50 GB, so the guide says “default size” rather than a number. The breadcrumb follows the Updating Rules page (Virtual Cloud Networks list page, Security Lists, Security rules); the rule field labels (Source CIDR, Destination Port Range) come from Oracle’s LPG security rule page.',
}
