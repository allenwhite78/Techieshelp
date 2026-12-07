'use client'
import { track } from '@/lib/track'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { buildRobocopy, buildRsync, type RoboOpts, type RsyncOpts } from './CopyCommandBuilder.logic'

const TOOL = 'copy-command-builder'

const SAMPLE = {
  tool: 'robocopy',
  // robocopy
  rSrc: 'D:\\Shares\\Finance', rDst: '\\\\nas01\\Backups\\Finance', rFiles: '*.*', rMode: 'mirror', rEmpty: true, rRestart: 'none', rThreads: 16, rRetries: 3, rWait: 10,
  rCopyAll: true, rDirTs: true, rXd: '$RECYCLE.BIN, System Volume Information', rXf: '*.tmp, ~$*', rXj: true, rXo: false, rFft: false, rDry: true, rLog: 'C:\\Logs\\finance-backup.log', rAppend: true, rTee: true,
  // rsync
  sSrc: '/var/www', sDst: 'deploy@backup01:/srv/backups/www/', sContents: true, sArchive: true, sVerbose: true, sHuman: true, sCompress: true, sProgress: true,
  sDel: false, sDry: true, sChecksum: false, sPerms: false, sPort: 22, sKey: '', sBw: 0, sEx: '*.log, cache/', sBackup: '',
}
const CLEAR = { ...SAMPLE, rSrc: '', rDst: '', rXd: '', rXf: '', rLog: '', sSrc: '', sDst: '', sEx: '', rMode: 'copy', rDry: false, sDry: false }

export default function CopyCommandBuilder({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query, '1', 'hash')
  const isRobo = s.tool !== 'rsync'

  const robo: RoboOpts = {
    src: s.rSrc, dst: s.rDst, files: s.rFiles, mode: s.rMode as RoboOpts['mode'], emptyDirs: s.rEmpty, restart: s.rRestart as RoboOpts['restart'],
    threads: s.rThreads, retries: s.rRetries, wait: s.rWait, copyAll: s.rCopyAll, dirTimestamps: s.rDirTs, excludeDirs: s.rXd, excludeFiles: s.rXf,
    skipJunctions: s.rXj, skipOlder: s.rXo, fft: s.rFft, dryRun: s.rDry, log: s.rLog, appendLog: s.rAppend, tee: s.rTee,
  }
  const rsync: RsyncOpts = {
    src: s.sSrc, dst: s.sDst, contents: s.sContents, archive: s.sArchive, verbose: s.sVerbose, human: s.sHuman, compress: s.sCompress, progress: s.sProgress,
    del: s.sDel, dryRun: s.sDry, checksum: s.sChecksum, perms: s.sPerms, sshPort: s.sPort, sshKey: s.sKey, bwlimit: s.sBw, excludes: s.sEx, backupDir: s.sBackup,
  }
  const built = isRobo ? buildRobocopy(robo) : buildRsync(rsync)
  const num = (v: string, min: number, max: number) => Math.min(max, Math.max(min, Number(v) || 0))

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset({ ...SAMPLE, tool: s.tool })} onClear={() => reset({ ...CLEAR, tool: s.tool })} share>
        <Segmented label="Tool" value={isRobo ? 'robocopy' : 'rsync'} options={[{ value: 'robocopy', label: 'Robocopy (Windows)' }, { value: 'rsync', label: 'rsync (Linux / macOS)' }]} onChange={(tool) => { set({ tool }); track('app_use', { app: TOOL, action: `tool_${tool}` }) }} />
      </ToolBar>

      {isRobo ? (
        <>
          <div className="tool-grid">
            <Field label="Source folder" hint="Local path or \\server\share">{(id) => <input id={id} className="mono" value={s.rSrc} onChange={(e) => set({ rSrc: e.target.value })} placeholder="D:\Shares\Finance" />}</Field>
            <Field label="Destination folder">{(id) => <input id={id} className="mono" value={s.rDst} onChange={(e) => set({ rDst: e.target.value })} placeholder="\\nas01\Backups\Finance" />}</Field>
          </div>
          <div className="field">
            <span className="field-label">What to do</span>
            <Segmented label="Copy mode" value={s.rMode as RoboOpts['mode']} onChange={(rMode) => set({ rMode })} options={[{ value: 'copy', label: 'Copy (keep extras)' }, { value: 'mirror', label: 'Mirror (/MIR)' }, { value: 'move', label: 'Move' }, { value: 'top', label: 'Top folder only' }]} />
          </div>
          <div className="check-grid">
            {s.rMode !== 'mirror' && s.rMode !== 'top' && <Check label="Include empty folders" checked={s.rEmpty} onChange={(rEmpty) => set({ rEmpty })} hint="/E rather than /S" />}
            <Check label="Copy NTFS permissions & owner" checked={s.rCopyAll} onChange={(rCopyAll) => set({ rCopyAll })} hint="/COPYALL (needs admin)" />
            <Check label="Keep folder timestamps" checked={s.rDirTs} onChange={(rDirTs) => set({ rDirTs })} hint="/DCOPY:DAT" />
            <Check label="Skip junction points" checked={s.rXj} onChange={(rXj) => set({ rXj })} hint="/XJ: avoids infinite loops" />
            <Check label="Skip older files" checked={s.rXo} onChange={(rXo) => set({ rXo })} hint="/XO: don’t overwrite newer copies" />
            <Check label="NAS / Linux target" checked={s.rFft} onChange={(rFft) => set({ rFft })} hint="/FFT: 2-second timestamps" />
            <Check label="Dry run (list only)" checked={s.rDry} onChange={(rDry) => set({ rDry })} hint="/L: changes nothing" warn={!s.rDry && s.rMode === 'mirror'} />
          </div>
          <div className="tool-grid">
            <Field label="Threads (0 = off)" hint="/MT: 8–32 suits most copies">{(id) => <input id={id} type="number" min={0} max={128} value={s.rThreads} onChange={(e) => set({ rThreads: num(e.target.value, 0, 128) })} />}</Field>
            <div className="tool-grid" style={{ gap: 12 }}>
              <Field label="Retries" hint="/R">{(id) => <input id={id} type="number" min={0} max={1000} value={s.rRetries} onChange={(e) => set({ rRetries: num(e.target.value, 0, 1000) })} />}</Field>
              <Field label="Wait (s)" hint="/W">{(id) => <input id={id} type="number" min={0} max={600} value={s.rWait} onChange={(e) => set({ rWait: num(e.target.value, 0, 600) })} />}</Field>
            </div>
            <div className="field">
              <span className="field-label">Resilience</span>
              <Segmented label="Restart mode" value={s.rRestart as RoboOpts['restart']} onChange={(rRestart) => set({ rRestart })} options={[{ value: 'none', label: 'Normal' }, { value: 'Z', label: '/Z' }, { value: 'B', label: '/B' }, { value: 'ZB', label: '/ZB' }]} />
              <small>/Z resumes after drops · /B uses backup rights</small>
            </div>
            <Field label="Files to copy" hint="Default *.* (everything)">{(id) => <input id={id} className="mono" value={s.rFiles} onChange={(e) => set({ rFiles: e.target.value })} />}</Field>
            <Field label="Exclude folders" hint="Comma-separated: /XD">{(id) => <input id={id} className="mono" value={s.rXd} onChange={(e) => set({ rXd: e.target.value })} placeholder="$RECYCLE.BIN, node_modules" />}</Field>
            <Field label="Exclude files" hint="Comma-separated: /XF">{(id) => <input id={id} className="mono" value={s.rXf} onChange={(e) => set({ rXf: e.target.value })} placeholder="*.tmp, thumbs.db" />}</Field>
            <Field label="Log file (optional)" hint="/LOG: adds /NP to keep logs clean">{(id) => <input id={id} className="mono" value={s.rLog} onChange={(e) => set({ rLog: e.target.value })} placeholder="C:\Logs\copy.log" />}</Field>
            {s.rLog && (
              <div className="check-grid">
                <Check label="Append to log" checked={s.rAppend} onChange={(rAppend) => set({ rAppend })} hint="/LOG+ instead of overwrite" />
                <Check label="Also show in console" checked={s.rTee} onChange={(rTee) => set({ rTee })} hint="/TEE" />
              </div>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="tool-grid">
            <Field label="Source" hint="Local path or user@host:/path">{(id) => <input id={id} className="mono" value={s.sSrc} onChange={(e) => set({ sSrc: e.target.value })} placeholder="/var/www" />}</Field>
            <Field label="Destination">{(id) => <input id={id} className="mono" value={s.sDst} onChange={(e) => set({ sDst: e.target.value })} placeholder="user@backup01:/srv/backups/" />}</Field>
          </div>
          <div className="field">
            <span className="field-label">The trailing slash</span>
            <Segmented label="Trailing slash" value={s.sContents ? 'contents' : 'folder'} onChange={(v) => set({ sContents: v === 'contents' })} options={[{ value: 'contents', label: 'Copy the folder’s contents (src/)' }, { value: 'folder', label: 'Copy the folder itself (src)' }]} />
            <small>{s.sContents ? `Files inside ${s.sSrc || 'the source'} land directly in the destination.` : `Creates ${(s.sSrc || '/source').replace(/\/+$/, '').split('/').pop()}/ inside the destination.`}</small>
          </div>
          <div className="check-grid">
            <Check label="Archive mode" checked={s.sArchive} onChange={(sArchive) => set({ sArchive })} hint="-a: recursive, keeps perms & times" />
            <Check label="Verbose" checked={s.sVerbose} onChange={(sVerbose) => set({ sVerbose })} hint="-v" />
            <Check label="Human-readable sizes" checked={s.sHuman} onChange={(sHuman) => set({ sHuman })} hint="-h" />
            <Check label="Compress in transit" checked={s.sCompress} onChange={(sCompress) => set({ sCompress })} hint="-z: for slow links" />
            <Check label="Progress + resume" checked={s.sProgress} onChange={(sProgress) => set({ sProgress })} hint="-P" />
            <Check label="Checksum compare" checked={s.sChecksum} onChange={(sChecksum) => set({ sChecksum })} hint="-c: slower, thorough" />
            <Check label="Hard links, ACLs, xattrs" checked={s.sPerms} onChange={(sPerms) => set({ sPerms })} hint="-HAX" />
            <Check label="Delete extras (mirror)" checked={s.sDel} onChange={(sDel) => set({ sDel })} hint="--delete" warn />
            <Check label="Dry run" checked={s.sDry} onChange={(sDry) => set({ sDry })} hint="-n: changes nothing" warn={!s.sDry && s.sDel} />
          </div>
          <div className="tool-grid">
            <Field label="Exclude" hint="Comma-separated patterns">{(id) => <input id={id} className="mono" value={s.sEx} onChange={(e) => set({ sEx: e.target.value })} placeholder="*.log, cache/, .git/" />}</Field>
            <Field label="Keep replaced files in" hint="--backup-dir (optional)">{(id) => <input id={id} className="mono" value={s.sBackup} onChange={(e) => set({ sBackup: e.target.value })} placeholder="/srv/backups/old" />}</Field>
            <Field label="SSH port" hint="For user@host paths">{(id) => <input id={id} type="number" min={1} max={65535} value={s.sPort} onChange={(e) => set({ sPort: num(e.target.value, 1, 65535) })} />}</Field>
            <Field label="SSH key (optional)" hint="Path to a private key">{(id) => <input id={id} className="mono" value={s.sKey} onChange={(e) => set({ sKey: e.target.value })} placeholder="~/.ssh/backup_ed25519" />}</Field>
            <Field label="Bandwidth limit (KB/s, 0 = none)">{(id) => <input id={id} type="number" min={0} value={s.sBw} onChange={(e) => set({ sBw: num(e.target.value, 0, 10_000_000) })} />}</Field>
          </div>
        </>
      )}

      {built.warnings.map((w) => <div key={w} className={`alert ${/delete|deletes/.test(w) ? 'danger' : ''}`}>{w}</div>)}
      <OutputBox tool={TOOL} label={isRobo ? 'Command (cmd or PowerShell)' : 'Command (bash)'} value={built.command} filename={isRobo ? 'robocopy.cmd' : 'rsync.sh'} minRows={2} wrap />
      <div>
        <div className="tool-section-title" style={{ marginBottom: 10 }}>What each option does</div>
        <ul className="flag-list">{built.flags.map((f) => <li key={f.flag}><code>{f.flag}</code>{f.meaning}</li>)}</ul>
      </div>
      {isRobo && <p className="note">Robocopy exit codes 0–7 mean success (1 = files copied, 2 = extra files found, 3 = both). 8 or above means some files failed. Check this in scripts instead of treating any non-zero code as an error.</p>}
    </div>
  )
}
