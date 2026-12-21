import type { Scene } from '../types'

/**
 * VMware ESXi to Proxmox VE with the import wizard (Proxmox VE wiki: Migrate to Proxmox VE): Proxmox VE 8 or later;
 * tested from ESXi 6.5 to 8.0; connect to the ESXi host, since importing through vCenter is much slower; power the
 * source VM off; vSAN disks and disks encrypted by a storage policy can't be imported; snapshots slow it down; vTPM
 * state can't be migrated; remove guest tools first; note the network settings; VirtIO drivers and a boot disk switch
 * for Windows; live import loses new writes if it fails; never run the VM in both places.
 */
export const vmwareToProxmox: Scene = {
  slug: 'vmware-to-proxmox',
  title: 'VMware to Proxmox: how a VM moves across',
  summary: 'One virtual machine’s journey from VMware ESXi to Proxmox VE with the built-in import wizard: checking for blockers, preparing the guest, copying the disk, switching to VirtIO, fixing the network, and keeping a way back.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'vcenter', kind: 'net:server', label: 'vCenter', sublabel: 'manages the hosts', x: 60, y: 30, w: 230, h: 100 },
    { id: 'esxi', kind: 'net:server', label: 'ESXi host', sublabel: 'the VM starts out here', x: 60, y: 230, w: 230, h: 110 },
    { id: 'ds', kind: 'net:database', label: 'VMware datastore', sublabel: 'the VM’s disk (VMDK)', x: 60, y: 430, w: 230, h: 110 },
    { id: 'pve', kind: 'net:server', label: 'Proxmox VE', sublabel: 'import wizard', x: 610, y: 230, w: 230, h: 110 },
    { id: 'store', kind: 'net:database', label: 'Proxmox storage', sublabel: 'the new disk', x: 610, y: 430, w: 230, h: 110 },
    { id: 'pbs', kind: 'net:server', label: 'Backup server', sublabel: 'first backup', x: 950, y: 230, w: 210, h: 110 },
  ],
  edges: [
    { id: 'manage', from: 'vcenter', to: 'esxi', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'disk', from: 'esxi', to: 'ds', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'import', from: 'esxi', to: 'pve', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'write', from: 'pve', to: 'store', kind: 'net:link', fromSide: 'bottom', toSide: 'top', route: 'straight' },
    { id: 'backup', from: 'pve', to: 'pbs', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
  ],
  steps: [
    {
      id: 'check', title: 'Look for blockers first',
      caption: 'Disks on vSAN, or encrypted by a storage policy, can’t be imported directly: move them to an ordinary datastore first. A virtual TPM’s contents don’t transfer, so have the disk’s recovery key ready. Remove old snapshots, which slow the copy.',
      actions: [{ do: 'badge', target: 'ds', text: 'vSAN? encrypted? snapshots?', tone: 'warn' }, { do: 'highlight', target: ['esxi', 'ds'], colour: 'amber' }],
    },
    {
      id: 'prepare', title: 'Prepare the guest while it still runs',
      caption: 'Inside the VM, write down its network settings, install the VirtIO drivers on Windows, and remove VMware Tools, which is harder to do afterwards. Take a backup you have tested.',
      actions: [{ do: 'badge', target: 'esxi', text: 'drivers in, tools out', tone: 'ok' }, { do: 'packet', edge: 'disk', label: 'VirtIO drivers', colour: 'violet' }],
    },
    {
      id: 'connect', title: 'Connect Proxmox to the ESXi host',
      caption: 'In Proxmox VE 8 or later, add the ESXi host as an import source. Its VMs then appear in a list. Connect to the host itself: going through vCenter works, but it’s dramatically slower.',
      actions: [{ do: 'packet', edge: 'import', label: 'list VMs', reverse: true }, { do: 'packet', edge: 'import', label: 'VM settings', colour: 'violet', at: 800 }, { do: 'badge', target: 'vcenter', text: 'skip this', tone: 'warn', at: 800 }],
    },
    {
      id: 'import', title: 'Power off, then import',
      caption: 'Shut the VM down and start the import. The wizard maps its processors, memory, disks and network cards, and copies the disk. Never run the VM in both places at once. For many VMs, import about four disks at a time.',
      actions: [{ do: 'badge', target: 'esxi', text: 'VM off', tone: 'warn', sticky: true }, { do: 'packet', edge: 'import', label: 'disk data', count: 3, at: 400 }, { do: 'packet', edge: 'write', label: 'new disk', colour: 'lime', count: 2, at: 1100 }],
    },
    {
      id: 'live', title: 'Live import: less waiting, more risk',
      caption: 'Live import starts the VM on Proxmox straight away and fetches the rest of the disk in the background. The old VM still has to be off. If the copy fails partway, everything written since the start is lost, so keep it for less critical VMs.',
      actions: [{ do: 'badge', target: 'pve', text: 'VM running already', tone: 'warn' }, { do: 'packet', edge: 'import', label: 'blocks on demand', colour: 'amber', count: 3, at: 400 }],
    },
    {
      id: 'drivers', title: 'First boot: disk and drivers',
      caption: 'Linux usually starts on VirtIO at once. For Windows, boot from a SATA or IDE disk first, let it load the VirtIO storage driver, then switch the boot disk to VirtIO SCSI. Keep the same firmware type: BIOS stays BIOS, UEFI stays UEFI.',
      actions: [{ do: 'packet', edge: 'write', label: 'SATA → VirtIO SCSI', colour: 'violet' }, { do: 'badge', target: 'pve', text: 'boots', tone: 'ok', at: 900 }],
    },
    {
      id: 'network', title: 'Fix the network, add the agent',
      caption: 'The new network card usually has a different name, and perhaps a new MAC address, so static settings and DHCP reservations need updating. Install the QEMU guest agent, so Proxmox can shut the VM down cleanly and see its addresses.',
      actions: [{ do: 'badge', target: 'pve', text: 'IP restored · agent on', tone: 'ok' }, { do: 'highlight', target: 'pve', colour: 'lime' }],
    },
    {
      id: 'back', title: 'Back it up, and keep the way back',
      caption: 'Test the application, then take a first backup on the new platform. Leave the original VM powered off on ESXi until you’re sure. Going back is simple: shut down the new one and start the old one, though anything written since the move stays behind.',
      actions: [{ do: 'packet', edge: 'backup', label: 'first backup', colour: 'lime' }, { do: 'badge', target: 'esxi', text: 'kept, powered off', tone: 'ok', at: 700, sticky: true }],
    },
  ],
  related: { tools: ['vmware-exit-calculator'], walkthroughs: ['vm-live-migration', 'proxmox-ha-ceph-node-failure', 'cloud-migration-7rs'] },
}
