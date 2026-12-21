import type { Scene } from '../types'

/**
 * Live migration on three platforms. VMware: Broadcom KB 321009 (vMotion stages: destination shell, memory copy, final
 * stun, switch over; Stun During Page Send) and vSphere 8 "Migration with vMotion" (host only needs shared storage;
 * host and datastore doesn't; on error the VM stays on the source). Hyper-V: Microsoft "Virtual Machine Live Migration
 * Overview" (setup, memory pages, modified pages, storage handle, online, network cleanup; shared nothing mirrors the
 * disk first; processors from the same manufacturer). Proxmox VE: qm(1) Migration (QEMU incoming process, dirty pages
 * resent, pause of well under a second; local disks can move; passed-through PCI or USB devices block it; CPUs from
 * the same vendor; secure SSH tunnel by default).
 */
export const vmLiveMigration: Scene = {
  slug: 'vm-live-migration',
  title: 'VM live migration: vMotion vs Hyper-V vs Proxmox',
  summary: 'How a running virtual machine moves to another host without stopping: copying memory while it changes, the brief final pause, storage and network handover, and how VMware vMotion, Hyper-V and Proxmox VE differ.',
  category: 'cloud-infrastructure',
  notation: 'network',
  canvas: { w: 1200, h: 580 },
  nodes: [
    { id: 'src', kind: 'net:server', label: 'Host A', sublabel: 'needs maintenance', x: 60, y: 210, w: 230, h: 110 },
    { id: 'dst', kind: 'net:server', label: 'Host B', sublabel: 'has spare capacity', x: 910, y: 210, w: 230, h: 110 },
    { id: 'storage', kind: 'net:database', label: 'Shared storage', sublabel: 'the VM’s disk', x: 480, y: 420, w: 240, h: 110 },
    { id: 'switch', kind: 'net:switch', label: 'Network switch', sublabel: 'learns MAC addresses', x: 480, y: 30, w: 240, h: 100 },
  ],
  edges: [
    { id: 'mig', from: 'src', to: 'dst', kind: 'net:link', fromSide: 'right', toSide: 'left', route: 'straight' },
    { id: 'src-disk', from: 'src', to: 'storage', kind: 'net:link', fromSide: 'bottom', toSide: 'left' },
    { id: 'dst-disk', from: 'dst', to: 'storage', kind: 'net:link', fromSide: 'bottom', toSide: 'right' },
    { id: 'src-net', from: 'switch', to: 'src', kind: 'net:link', fromSide: 'left', toSide: 'top' },
    { id: 'dst-net', from: 'switch', to: 'dst', kind: 'net:link', fromSide: 'right', toSide: 'top' },
  ],
  steps: [
    {
      id: 'running', title: 'A VM that can’t stop',
      caption: 'Host A needs a patch, but the VM on it is busy. Live migration moves the running VM to Host B while people keep using it. Its disk sits on storage both hosts can reach, so only memory and device state have to travel.',
      actions: [{ do: 'badge', target: 'src', text: 'VM running', tone: 'ok' }, { do: 'packet', edge: 'src-net', label: 'users' }, { do: 'packet', edge: 'src-disk', label: 'reads and writes', at: 500 }],
    },
    {
      id: 'prepare', title: 'Host B prepares an empty shell',
      caption: 'The platform checks that Host B can take the VM, then creates an empty copy there with memory set aside. Hyper-V calls it a skeleton VM, vMotion powers on a VM shell, and Proxmox starts a paused QEMU process waiting for data.',
      actions: [{ do: 'packet', edge: 'mig', label: 'VM configuration' }, { do: 'badge', target: 'dst', text: 'empty VM, waiting', tone: 'warn', at: 900 }],
    },
    {
      id: 'copy', title: 'Memory is copied while the VM runs',
      caption: 'Memory crosses the network page by page while the VM keeps working. Pages that change after they’re copied are marked and sent again, in shorter and shorter rounds. A very busy VM can change memory almost as fast as the network can copy it.',
      actions: [{ do: 'packet', edge: 'mig', label: 'all memory', count: 3 }, { do: 'packet', edge: 'mig', label: 'changed pages', colour: 'amber', count: 2, at: 1300 }],
    },
    {
      id: 'switchover', title: 'A pause too short to notice',
      caption: 'When little is left, the VM is paused, the last changed pages and processor state cross, and it resumes on Host B. The pause is normally well under a second, so connections survive.',
      actions: [{ do: 'badge', target: 'src', text: 'paused', tone: 'warn' }, { do: 'packet', edge: 'mig', label: 'last pages + CPU state', colour: 'violet', at: 400 }, { do: 'badge', target: 'dst', text: 'VM running', tone: 'ok', at: 1300 }],
    },
    {
      id: 'handover', title: 'Storage and network follow',
      caption: 'Host B takes control of the disk, and the switch is told that the VM’s MAC address is now on a different port. Its IP and MAC addresses don’t change, so users notice nothing. Host A frees the memory and is ready for its patch.',
      actions: [{ do: 'packet', edge: 'dst-disk', label: 'disk control', colour: 'lime' }, { do: 'packet', edge: 'dst-net', label: 'MAC is here now', reverse: true, at: 600 }, { do: 'badge', target: 'dst', text: 'users connected', tone: 'ok', at: 1400 }],
    },
    {
      id: 'no-shared', title: 'No shared storage? The disk moves too',
      caption: 'All three can manage without it. vMotion can change host and datastore together, Hyper-V calls it shared nothing, and Proxmox migrates local disks. The disk is copied first, so it takes longer and loads the network more.',
      actions: [{ do: 'dim', except: ['src', 'dst', 'mig'] }, { do: 'packet', edge: 'mig', label: 'disk first, then memory', colour: 'amber', count: 3 }],
    },
    {
      id: 'blockers', title: 'What stops a live migration',
      caption: 'Both hosts need processors from the same maker: Intel to AMD means shutting the VM down. Set a common CPU level across mixed generations. Hardware passed straight through to a VM, such as a PCI or USB device, also ties it to its host.',
      actions: [{ do: 'badge', target: 'src', text: 'Intel', tone: 'warn' }, { do: 'badge', target: 'dst', text: 'AMD', tone: 'fail', at: 400 }, { do: 'packet', edge: 'mig', label: 'blocked ✗', colour: 'rose', at: 800 }],
    },
    {
      id: 'practice', title: 'Give it its own network',
      caption: 'Use a fast, separate network for migration traffic: it carries the raw contents of memory. Proxmox encrypts it by default. And remember that live migration is for planned work: if a host has already failed, the VM restarts elsewhere instead.',
      actions: [{ do: 'packet', edge: 'mig', label: 'dedicated network', colour: 'lime', locked: true }, { do: 'badge', target: 'src', text: 'patched', tone: 'ok', at: 900 }],
    },
  ],
  related: { tools: ['vmware-exit-calculator'], walkthroughs: ['proxmox-ha-ceph-node-failure', 'vmware-to-proxmox', 'arp-mac-learning'] },
}
