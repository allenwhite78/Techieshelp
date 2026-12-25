'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { useLocalDraft } from './kit/local'
import { LAST_CHECKED, SOURCES, DEFAULTS, check, explain, fstabLine, oneOff, setup, type Inputs } from './Fstab.logic'

const TOOL = 'fstab-mount-builder'

export default function Fstab(_: ToolProps) {
  // Server and share names stay in this browser.
  const [i, setI, clear] = useLocalDraft<Inputs>('fstab', DEFAULTS)
  const set = (p: Partial<Inputs>) => setI((x) => ({ ...x, ...p }))
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.find((x) => x.field === f)?.msg ?? null
  const txt = (k: 'uuid' | 'server' | 'share' | 'account' | 'mountpoint' | 'uid' | 'gid' | 'credFile', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={i[k]} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} spellCheck={false} />}</Field>
  )
  const smb = i.kind === 'cifs' || i.kind === 'azurefiles'

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => setI(DEFAULTS)} onClear={() => { clear(); setI(DEFAULTS) }} />
      <div className="field"><span className="field-label">What are you mounting?</span>
        <Segmented label="Mount type" value={i.kind} onChange={(v) => set({ kind: v })} options={[{ value: 'local', label: 'Local disk' }, { value: 'nfs', label: 'NFS' }, { value: 'cifs', label: 'SMB / Windows share' }, { value: 'azurefiles', label: 'Azure Files' }]} />
      </div>
      <div className="tool-grid">
        {i.kind === 'local' && txt('uuid', 'Filesystem UUID', 'From lsblk -f or blkid')}
        {i.kind === 'local' && (
          <div className="field"><span className="field-label">Filesystem</span><Segmented label="Filesystem" value={i.fs} onChange={(v) => set({ fs: v })} options={[{ value: 'ext4', label: 'ext4' }, { value: 'xfs', label: 'XFS' }, { value: 'btrfs', label: 'Btrfs' }, { value: 'vfat', label: 'FAT/EFI' }]} /></div>
        )}
        {(i.kind === 'nfs' || i.kind === 'cifs') && txt('server', 'Server')}
        {i.kind === 'azurefiles' && txt('account', 'Storage account')}
        {i.kind !== 'local' && txt('share', i.kind === 'nfs' ? 'Export path' : 'Share name', i.kind === 'nfs' ? 'showmount -e server lists them' : undefined)}
        {txt('mountpoint', 'Mount point')}
        {i.kind === 'nfs' && <div className="field"><span className="field-label">NFS version</span><Segmented label="NFS version" value={i.nfsVersion} onChange={(v) => set({ nfsVersion: v })} options={[{ value: '4.2', label: '4.2' }, { value: '4.1', label: '4.1' }, { value: '3', label: '3' }]} /></div>}
        {i.kind === 'cifs' && <div className="field"><span className="field-label">SMB version</span><Segmented label="SMB version" value={i.smbVersion} onChange={(v) => set({ smbVersion: v })} options={[{ value: '3.1.1', label: '3.1.1' }, { value: '3.0', label: '3.0' }, { value: '2.1', label: '2.1 (old NAS)' }]} /></div>}
        {smb && txt('credFile', 'Credentials file', 'Root-only file holding the username and password')}
        {smb && txt('uid', 'Owner on Linux (uid)', 'User ID or name that will own the files')}
        {smb && txt('gid', 'Group on Linux (gid)')}
        {i.kind === 'local' && <div className="field"><span className="field-label">Check at boot (fsck pass)</span><Segmented label="fsck pass" value={String(i.pass)} onChange={(v) => set({ pass: Number(v) as 0 | 1 | 2 })} options={[{ value: '2', label: '2 (data disks)' }, { value: '1', label: '1 (root only)' }, { value: '0', label: '0 (never)' }]} /></div>}
      </div>
      <div className="field">
        <Check label="Don’t block boot if it’s missing (nofail)" checked={i.nofail} onChange={(v) => set({ nofail: v })} hint="Strongly recommended for anything that isn’t the root filesystem" />
        <Check label="Mount on first access (systemd automount)" checked={i.automount} onChange={(v) => set({ automount: v })} />
        <Check label="Read-only" checked={i.readOnly} onChange={(v) => set({ readOnly: v })} />
      </div>
      {issues.length === 0 && (
        <>
          <OutputBox tool={TOOL} label="/etc/fstab line" value={fstabLine(i)} minRows={1} wrap />
          <ul className="findings">{explain(i).map((x) => <li key={x}>{x}</li>)}</ul>
          <OutputBox tool={TOOL} label="Set it up and test" value={setup(i)} filename="mount-setup.sh" minRows={8} />
          <OutputBox tool={TOOL} label="Mount once without fstab" value={oneOff(i)} minRows={1} wrap />
        </>
      )}
      <p className="note">Always run <span className="mono">findmnt --verify</span> or <span className="mono">mount -a</span> before rebooting: a bad fstab line without nofail can stop a server booting. Kept in this browser only. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
