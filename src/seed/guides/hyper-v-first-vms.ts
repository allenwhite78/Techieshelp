/**
 * VMware exit wave, guide V5 (content plan section 2): Hyper-V on Windows Server, first switch and first VMs.
 * Sources checked 12 Dec 2026 (Microsoft Learn):
 * - Install Hyper-V: Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart; check with Get-WindowsFeature Hyper-V.
 * - Create a virtual switch: external, internal or private; creating an external switch may disrupt network connectivity.
 * - New-VMSwitch reference: -NetAdapterName with -AllowManagementOS; -SwitchType Internal or Private.
 * - New-VM reference: -Name, -MemoryStartupBytes, -Generation 1|2, -NewVHDPath, -NewVHDSizeBytes, -Path, -SwitchName.
 * - Add-VMDvdDrive reference: -VMName -Path <iso>. Set-VMFirmware reference: -FirstBootDevice (a DVD drive object), -EnableSecureBoot.
 * - Generation 2 VM security features: Secure Boot on by default; templates Microsoft Windows / Microsoft UEFI Certificate
 *   Authority (Linux) / Open Source Shielded VM; a vTPM VM moved to another host needs its key protector updated.
 * - Set-VMKeyProtector (-NewLocalKeyProtector) and Enable-VMTPM references.
 * - Checkpoints: production checkpoints (VSS, or file system freeze on Linux) are the default; standard checkpoints aren't full backups.
 * Not run here: there's no Windows Server host in this environment. Cmdlet syntax copied from each cmdlet's Learn reference
 * (the PowerShell module's own help).
 */
import type { GuideSeed } from '.'

const LEARN = 'https://learn.microsoft.com/en-us'
const HV = `${LEARN}/windows-server/virtualization/hyper-v`
const PS = `${LEARN}/powershell/module/hyper-v`
const S = {
  install: { title: 'Install Hyper-V', url: `${HV}/get-started/install-hyper-v` },
  switch: { title: 'Create a virtual switch for Hyper-V virtual machines', url: `${HV}/get-started/create-a-virtual-switch-for-hyper-v-virtual-machines` },
  newSwitch: { title: 'New-VMSwitch', url: `${PS}/new-vmswitch` },
  createVm: { title: 'Create a virtual machine in Hyper-V', url: `${HV}/get-started/create-a-virtual-machine-in-hyper-v` },
  newVm: { title: 'New-VM', url: `${PS}/new-vm` },
  dvd: { title: 'Add-VMDvdDrive', url: `${PS}/add-vmdvddrive` },
  firmware: { title: 'Set-VMFirmware', url: `${PS}/set-vmfirmware` },
  security: { title: 'Generation 2 virtual machine security features', url: `${HV}/generation-2-virtual-machine-security-features` },
  keyProtector: { title: 'Set-VMKeyProtector', url: `${PS}/set-vmkeyprotector` },
  tpm: { title: 'Enable-VMTPM', url: `${PS}/enable-vmtpm` },
  checkpoints: { title: 'Hyper-V checkpoints', url: `${HV}/checkpoints` },
}

const CREATE = `New-VM -Name '{{vmName}}' -Generation 2 -MemoryStartupBytes 4GB \`
  -NewVHDPath '{{vmPath}}\\{{vmName}}\\{{vmName}}.vhdx' -NewVHDSizeBytes 80GB \`
  -Path '{{vmPath}}' -SwitchName 'External'
Add-VMDvdDrive -VMName '{{vmName}}' -Path '{{isoPath}}'
Set-VMFirmware -VMName '{{vmName}}' -FirstBootDevice (Get-VMDvdDrive -VMName '{{vmName}}')`

const TPM = `Set-VMKeyProtector -VMName '{{vmName}}' -NewLocalKeyProtector
Enable-VMTPM -VMName '{{vmName}}'`

export const hyperVFirstVms: GuideSeed = {
  slug: 'hyper-v-first-vms',
  title: 'Hyper-V on Windows Server: first virtual switch and VMs',
  summary: 'Turn a Windows Server into a Hyper-V host and run your first virtual machines: install the role, create an external virtual switch without cutting yourself off, build a Generation 2 VM from an ISO with PowerShell, set Secure Boot and a virtual TPM correctly for Windows and Linux, and use production checkpoints sensibly.',
  outcome: 'By the end the server runs Hyper-V with an external virtual switch, and a Generation 2 VM boots from its installer ISO with Secure Boot (and a virtual TPM where it needs one).',
  inShort: 'Install Hyper-V with Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart. Create an external switch with New-VMSwitch on a spare NIC, or with -AllowManagementOS $true on the management NIC from the console, because the connection drops briefly. Create a Generation 2 VM with New-VM, attach the ISO with Add-VMDvdDrive and boot from it. Windows VMs use the Microsoft Windows Secure Boot template; Linux needs Microsoft UEFI Certificate Authority.',
  keyPoints: [
    { point: 'Creating an external switch on the management NIC briefly drops its connection: do it from the console.' },
    { point: 'Use Generation 2 VMs: UEFI, Secure Boot on by default and virtual TPM support.' },
    { point: 'Linux VMs need the Microsoft UEFI Certificate Authority Secure Boot template.' },
    { point: 'A VM with a virtual TPM needs its key protector updated before it starts on another host.' },
    { point: 'Production checkpoints are the default; they’re for quick rollback, not a replacement for backups.' },
  ],
  guideType: 'deploy',
  category: 'virtualisation',
  vendors: ['microsoft'],
  product: 'Hyper-V',
  difficulty: 'beginner',
  timeMinutes: 45,
  costNote: 'The Hyper-V role is included with Windows Server; guest operating systems need their own licences',
  costGbp: null,
  freeToTry: true,
  worksWith: 'Windows Server 2019, 2022 and 2025 with the Hyper-V role (December 2026)',
  licences: 'Windows Server for the host. Guest operating systems need their own licences: check how many Windows Server VMs your host edition’s licence covers in Microsoft’s licensing terms.',
  roles: [{ role: 'Local administrator on the Windows Server host' }],
  prerequisites: [
    { item: 'A 64-bit server with hardware virtualisation and SLAT turned on in the firmware.' },
    { item: 'Console or out-of-band access (iDRAC, iLO or similar) in case the network drops while you create the switch.' },
    { item: 'An installer ISO for the guest operating system, copied to the host.' },
  ],
  blastRadius: 'This one host. Creating an external switch on the management NIC briefly interrupts the host’s own network connection.',
  productionWarning: 'Install the role and create switches in a maintenance window: the role install restarts the server.',
  sceneSlug: 'guide-hyper-v-first-vms',
  variables: [
    { key: 'nicName', label: 'Physical NIC for the external switch', default: 'Ethernet 2', pattern: '^[A-Za-z0-9 ()_.-]{1,64}$' },
    { key: 'vmName', label: 'First VM name', default: 'APP01', pattern: '^[A-Za-z0-9_-]{1,40}$' },
    { key: 'vmPath', label: 'VM storage folder', default: 'D:\\Hyper-V', pattern: '^[A-Za-z]:\\\\[^"\']{0,200}$' },
    { key: 'isoPath', label: 'Installer ISO path', default: 'D:\\ISO\\WindowsServer2025.iso', pattern: '^[A-Za-z]:\\\\[^"\']{1,240}\\.iso$' },
  ],
  steps: [
    {
      key: 'install',
      title: 'Install the Hyper-V role',
      diagramFocus: ['host'],
      why: 'The role adds the hypervisor, the Hyper-V Manager console and the Hyper-V PowerShell module.',
      powershell: 'Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart',
      watchOut: 'The server restarts at the end. If it doesn’t install, check virtualisation and SLAT are turned on in the firmware.',
      verify: { shell: 'powershell', code: 'Get-WindowsFeature Hyper-V', expected: 'Install State shows Installed.' },
      rollback: 'Uninstall-WindowsFeature -Name Hyper-V -Restart (remove any VMs first).',
      sources: [S.install],
    },
    {
      key: 'switch',
      title: 'Create an external virtual switch',
      diagramFocus: ['switch', 'lan'],
      why: 'An external switch connects VMs to your physical network. Sharing it with the host (AllowManagementOS) keeps the host reachable through the same NIC.',
      powershell: `Get-NetAdapter
New-VMSwitch -Name 'External' -NetAdapterName '{{nicName}}' -AllowManagementOS $true`,
      portal: {
        breadcrumb: [{ item: 'Hyper-V Manager' }, { item: 'Virtual Switch Manager' }, { item: 'External' }, { item: 'Create Virtual Switch' }],
        settings: [
          { setting: 'External network', value: '{{nicName}}' },
          { setting: 'Allow management operating system to share this network adapter', value: 'On, if this is the host’s only NIC' },
        ],
      },
      watchOut: 'Microsoft warns that creating an external switch can disrupt network connectivity. On the management NIC, run this from the console or out-of-band access, not a remote session; better still, use a separate NIC for VM traffic.',
      verify: { shell: 'powershell', code: 'Get-VMSwitch', expected: 'External shows SwitchType External, and the host still has network access.' },
      rollback: "Remove-VMSwitch -Name 'External'",
      sources: [S.switch, S.newSwitch],
    },
    {
      key: 'private',
      title: 'Optional: an isolated switch for test VMs',
      diagramFocus: ['lab'],
      why: 'A private switch lets VMs talk only to each other; an internal one adds the host. Handy for labs that mustn’t touch the real network.',
      powershell: "New-VMSwitch -Name 'Lab' -SwitchType Private",
      verify: { shell: 'powershell', code: "Get-VMSwitch -Name 'Lab'", expected: 'SwitchType Private.' },
      rollback: "Remove-VMSwitch -Name 'Lab'",
      sources: [S.newSwitch],
    },
    {
      key: 'create',
      title: 'Create a Generation 2 VM from an ISO',
      diagramFocus: ['vm', 'host'],
      why: 'Generation 2 VMs use UEFI, boot faster and support Secure Boot and a virtual TPM.',
      powershell: CREATE,
      watchOut: 'NewVHDSizeBytes creates a dynamically expanding disk: watch free space on {{vmPath}} as VMs grow.',
      verify: { shell: 'powershell', code: "Get-VM -Name '{{vmName}}' | Select-Object Name, Generation, State", expected: '{{vmName}}, Generation 2, Off.' },
      rollback: "Remove-VM -Name '{{vmName}}' -Force, then delete its folder under {{vmPath}}.",
      sources: [S.newVm, S.dvd, S.firmware, S.createVm],
    },
    {
      key: 'security',
      title: 'Set Secure Boot and a virtual TPM',
      diagramFocus: ['vm'],
      why: 'Secure Boot is on by default for Generation 2 VMs, but the default template only trusts Windows. Windows 11 also needs a TPM.',
      powershell: TPM,
      portal: {
        breadcrumb: [{ item: '{{vmName}}' }, { item: 'Settings' }, { item: 'Security' }],
        settings: [
          { setting: 'Windows guests', value: 'Secure Boot on, template Microsoft Windows (the default)' },
          { setting: 'Linux guests', value: 'Secure Boot on, template Microsoft UEFI Certificate Authority' },
          { setting: 'Virtual TPM', value: 'For Windows 11 and BitLocker: add a key protector, then enable the TPM (commands above)' },
        ],
      },
      watchOut: 'If you move a VM with a virtual TPM to another host, update its key protector for that host or it may not start.',
      verify: { shell: 'powershell', code: "Get-VMFirmware -VMName '{{vmName}}'; Get-VMSecurity -VMName '{{vmName}}'", expected: 'SecureBoot On with the right template, and TpmEnabled True where you enabled it.' },
      rollback: "Disable-VMTPM -VMName '{{vmName}}', or change the template back in Settings > Security.",
      sources: [S.security, S.keyProtector, S.tpm, S.firmware],
    },
    {
      key: 'start',
      title: 'Start the VM and install the operating system',
      diagramFocus: ['vm', 'lan'],
      why: 'The VM boots from the ISO; the console connection shows the installer.',
      powershell: `Start-VM -Name '{{vmName}}'
vmconnect.exe localhost '{{vmName}}'`,
      watchOut: 'Generation 2 VMs boot from the DVD only if you press a key at the “Press any key to boot from CD or DVD” prompt. Connect quickly, or restart the VM.',
      verify: { expected: 'The installer runs, and after installation the VM gets an address on your network through the External switch.' },
      rollback: "Stop-VM -Name '{{vmName}}' -TurnOff",
      sources: [S.createVm],
    },
    {
      key: 'checkpoints',
      title: 'Use production checkpoints for quick rollbacks',
      diagramFocus: ['vm'],
      why: 'A checkpoint before a risky change gives you a quick way back. Production checkpoints use VSS (or a file system freeze on Linux), so the data is consistent.',
      powershell: "Checkpoint-VM -Name '{{vmName}}' -SnapshotName 'Before updates'",
      watchOut: 'Production checkpoints are the default; don’t switch to standard checkpoints for VMs that replicate data, such as domain controllers. Delete checkpoints once the change is proven: they grow, and they aren’t a substitute for backups held elsewhere.',
      verify: { shell: 'powershell', code: "Get-VMSnapshot -VMName '{{vmName}}'", expected: 'Shows the Before updates checkpoint.' },
      rollback: "Restore-VMSnapshot -VMName '{{vmName}}' -Name 'Before updates' -Confirm:$false",
      sources: [S.checkpoints],
    },
  ],
  finalChecks: 'Restart the host and check the VM comes back (set its Automatic Start Action if it should), and that nothing else on the network lost connectivity when the switch was created.',
  teardown: "Remove-VM -Name '{{vmName}}' -Force, delete its folder, then Remove-VMSwitch for any lab switches.",
  related: {
    tools: ['vm-rightsizing-calculator', 'vmware-exit-calculator'],
    walkthroughs: ['vms-containers-serverless'],
    articles: ['vmware-exit-cost-comparison-hyper-v-proxmox'],
    guides: ['hyper-v-failover-cluster'],
  },
  nextSteps: [
    { label: 'Build a Hyper-V failover cluster', href: '/guides/hyper-v-failover-cluster' },
    { label: 'Size your VMs', href: '/apps/vm-rightsizing-calculator' },
  ],
  faqs: [
    { question: 'How do I install Hyper-V on Windows Server?', answer: 'Run Install-WindowsFeature -Name Hyper-V -IncludeManagementTools -Restart in an elevated PowerShell window, then check with Get-WindowsFeature Hyper-V after the restart.' },
    { question: 'Why did my server lose network when I created a virtual switch?', answer: 'Creating an external switch rebinds the physical NIC to the switch, which briefly interrupts the host’s connection on that NIC. Do it from the console, or use a separate NIC for VM traffic.' },
    { question: 'Should I use Generation 1 or Generation 2?', answer: 'Generation 2 for any modern Windows or Linux guest: it uses UEFI and supports Secure Boot and a virtual TPM. Use Generation 1 only for operating systems that can’t boot under UEFI.' },
    { question: 'Why won’t my Linux VM boot with Secure Boot?', answer: 'The default Secure Boot template trusts only Windows. Change it to Microsoft UEFI Certificate Authority in the VM’s Security settings.' },
    { question: 'Are Hyper-V checkpoints backups?', answer: 'No. Production checkpoints are consistent, but they live with the VM on the same storage. Delete them once a change is proven, and keep proper backups elsewhere.' },
  ],
  status: 'published',
  reviewIntervalDays: 60,
  reviewNotes: 'Written 12 Dec 2026 by build chat 2 (content plan section 2, VMware exit wave). Role install, switch types and warning, Secure Boot templates, vTPM key protector and checkpoint behaviour from Microsoft Learn; cmdlet syntax from each cmdlet’s Learn reference (New-VMSwitch, New-VM, Add-VMDvdDrive, Set-VMFirmware, Set-VMKeyProtector, Enable-VMTPM). Get-VMDvdDrive, Get-VMSecurity, Disable-VMTPM, Remove-VMSwitch, Get-VMSnapshot, Restore-VMSnapshot, Checkpoint-VM, vmconnect and Uninstall-WindowsFeature are standard Hyper-V module and Windows commands not separately fetched; recheck their reference pages at the 60-day review. The “press any key” watch-out is general knowledge, not from the fetched pages. Not run here: no Windows Server host in this environment.',
}
