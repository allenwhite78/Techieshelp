/** /etc/fstab lines and mount commands for local disks, NFS, SMB/CIFS and Azure Files. Pure functions. */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'
export const STANDARDS = ['fstab(5)']
export const SOURCES: Source[] = [
  { label: 'fstab(5)', url: 'https://man7.org/linux/man-pages/man5/fstab.5.html' },
  { label: 'nfs(5)', url: 'https://man7.org/linux/man-pages/man5/nfs.5.html' },
  { label: 'mount.cifs(8)', url: 'https://manpages.debian.org/stable/cifs-utils/mount.cifs.8.en.html' },
  { label: 'systemd.mount(5)', url: 'https://www.freedesktop.org/software/systemd/man/latest/systemd.mount.html' },
  { label: 'Mount SMB Azure file shares on Linux', url: 'https://learn.microsoft.com/en-us/azure/storage/files/storage-how-to-use-files-linux' },
]

export type Kind = 'local' | 'nfs' | 'cifs' | 'azurefiles'
export type Inputs = {
  kind: Kind
  fs: 'ext4' | 'xfs' | 'btrfs' | 'vfat' // local
  uuid: string // local
  server: string // nfs / cifs
  share: string // export path or share name
  account: string // azure storage account
  mountpoint: string
  readOnly: boolean
  nofail: boolean
  automount: boolean
  nfsVersion: '4.2' | '4.1' | '3'
  smbVersion: '3.1.1' | '3.0' | '2.1'
  uid: string
  gid: string
  credFile: string
  dump: boolean
  pass: 0 | 1 | 2
}

export const DEFAULTS: Inputs = {
  kind: 'cifs', fs: 'ext4', uuid: '', server: 'fileserver.contoso.local', share: 'Finance', account: 'contosofiles', mountpoint: '/mnt/finance',
  readOnly: false, nofail: true, automount: true, nfsVersion: '4.2', smbVersion: '3.1.1', uid: '1000', gid: '1000', credFile: '/etc/smbcredentials/finance.cred', dump: false, pass: 0,
}

export type Issue = { field: keyof Inputs; msg: string }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$|^[0-9A-F]{4}-[0-9A-F]{4}$/i
const HOST = /^[a-z0-9.-]+$/i

export function check(i: Inputs): Issue[] {
  const out: Issue[] = []
  if (!/^\/[\w./-]*$/.test(i.mountpoint) || i.mountpoint === '/') out.push({ field: 'mountpoint', msg: 'Use an absolute path without spaces, e.g. /mnt/data' })
  if (i.kind === 'local' && !UUID.test(i.uuid.trim())) out.push({ field: 'uuid', msg: 'Paste the UUID from blkid or lsblk -f (device names like /dev/sdb can change between boots)' })
  if ((i.kind === 'nfs' || i.kind === 'cifs') && !HOST.test(i.server.trim())) out.push({ field: 'server', msg: 'Enter the server name or IP address' })
  if (i.kind === 'nfs' && !/^\/[\w./-]*$/.test(i.share)) out.push({ field: 'share', msg: 'NFS exports are paths such as /exports/data' })
  if ((i.kind === 'cifs' || i.kind === 'azurefiles') && !/^[\w$.-]+(\/[\w$.-]+)*$/.test(i.share)) out.push({ field: 'share', msg: 'Enter the share name, e.g. Finance' })
  if (i.kind === 'azurefiles' && !/^[a-z0-9]{3,24}$/.test(i.account)) out.push({ field: 'account', msg: 'Storage account names are 3–24 lower-case letters and numbers' })
  if ((i.kind === 'cifs' || i.kind === 'azurefiles') && !/^\/[\w./-]+$/.test(i.credFile)) out.push({ field: 'credFile', msg: 'Use an absolute path, e.g. /etc/smbcredentials/share.cred' })
  if (i.uid && !/^\d+$|^[a-z_][\w-]*$/.test(i.uid)) out.push({ field: 'uid', msg: 'A user ID or name' })
  if (i.gid && !/^\d+$|^[a-z_][\w-]*$/.test(i.gid)) out.push({ field: 'gid', msg: 'A group ID or name' })
  return out
}

export function options(i: Inputs): string[] {
  const o: string[] = []
  const net = i.kind !== 'local'
  if (i.kind === 'local') o.push('defaults')
  if (i.readOnly) o.push('ro')
  if (i.kind === 'nfs') o.push(`vers=${i.nfsVersion}`, 'hard', 'timeo=600', 'retrans=2')
  if (i.kind === 'cifs' || i.kind === 'azurefiles') {
    o.push(`vers=${i.kind === 'azurefiles' ? '3.1.1' : i.smbVersion}`, `credentials=${i.credFile}`)
    if (i.uid) o.push(`uid=${i.uid}`)
    if (i.gid) o.push(`gid=${i.gid}`)
    o.push('file_mode=0660', 'dir_mode=0770', 'serverino')
    if (i.kind === 'azurefiles') o.push('mfsymlinks', 'actimeo=30', 'nosharesock')
  }
  if (net) o.push('_netdev')
  if (i.nofail) o.push('nofail')
  if (i.automount) o.push('x-systemd.automount', 'x-systemd.idle-timeout=600')
  if (net) o.push('x-systemd.mount-timeout=30')
  return o
}

export function source(i: Inputs): string {
  switch (i.kind) {
    case 'local': return `UUID=${i.uuid.trim()}`
    case 'nfs': return `${i.server.trim()}:${i.share}`
    case 'cifs': return `//${i.server.trim()}/${i.share}`
    case 'azurefiles': return `//${i.account}.file.core.windows.net/${i.share}`
  }
}

/** nfs(5): the nfs4 type in /etc/fstab is deprecated; vers= picks the version. */
export const fsType = (i: Inputs) => (i.kind === 'local' ? i.fs : i.kind === 'nfs' ? 'nfs' : 'cifs')

export function fstabLine(i: Inputs): string {
  const pass = i.kind === 'local' ? i.pass : 0
  return `${source(i)}  ${i.mountpoint}  ${fsType(i)}  ${options(i).join(',')}  ${i.dump ? 1 : 0}  ${pass}`
}

export function setup(i: Inputs): string {
  const out: string[] = []
  if (i.kind === 'nfs') out.push('sudo apt install nfs-common   # RHEL: sudo dnf install nfs-utils')
  if (i.kind === 'cifs' || i.kind === 'azurefiles') {
    out.push('sudo apt install cifs-utils   # RHEL: sudo dnf install cifs-utils')
    const dir = i.credFile.replace(/\/[^/]+$/, '')
    out.push(`sudo mkdir -p ${dir} && sudo chmod 700 ${dir}`)
    out.push(`sudo tee ${i.credFile} > /dev/null <<'EOF'`)
    if (i.kind === 'azurefiles') out.push(`username=${i.account}`, 'password=<storage account key>')
    else out.push('username=<user>', 'password=<password>', 'domain=CONTOSO')
    out.push('EOF', `sudo chmod 600 ${i.credFile}`)
  }
  if (i.kind === 'local') out.push('lsblk -f   # find the UUID and confirm the filesystem')
  out.push(`sudo mkdir -p ${i.mountpoint}`)
  out.push(`echo '${fstabLine(i)}' | sudo tee -a /etc/fstab`)
  out.push('sudo systemctl daemon-reload')
  out.push('sudo findmnt --verify   # checks /etc/fstab for mistakes before you reboot')
  out.push(i.automount ? `ls ${i.mountpoint}   # first access triggers the automount` : `sudo mount ${i.mountpoint}`)
  out.push(`findmnt ${i.mountpoint}`)
  return out.join('\n')
}

export function oneOff(i: Inputs): string {
  return `sudo mount -t ${fsType(i)} -o ${options(i).filter((o) => !o.startsWith('x-systemd') && o !== 'nofail' && o !== '_netdev' && o !== 'defaults').join(',') || 'defaults'} ${source(i)} ${i.mountpoint}`
}

export function explain(i: Inputs): string[] {
  const o = options(i)
  const out: string[] = []
  if (o.includes('nofail')) out.push('nofail: if the disk or share is missing, the server still boots instead of dropping to emergency mode.')
  if (o.includes('_netdev')) out.push('_netdev: waits for the network before mounting.')
  if (o.includes('x-systemd.automount')) out.push('x-systemd.automount: mounts on first access rather than at boot, and unmounts after 10 idle minutes.')
  if (i.kind === 'nfs') out.push('hard: retries forever if the server goes away, rather than returning errors that can corrupt files.')
  if (i.kind === 'cifs' || i.kind === 'azurefiles') out.push(`credentials=: keeps the password out of /etc/fstab, which every user can read. uid/gid set the owner of the files on Linux.`)
  if (i.kind === 'azurefiles') out.push('Azure Files needs outbound TCP 445; many ISPs block it, so mount from Azure or over VPN/ExpressRoute.')
  if (i.kind === 'local') out.push(`Pass ${i.pass}: ${i.pass === 0 ? 'no filesystem check at boot' : i.pass === 1 ? 'checked first (use only for /)' : 'checked after the root filesystem'}.`)
  return out
}
