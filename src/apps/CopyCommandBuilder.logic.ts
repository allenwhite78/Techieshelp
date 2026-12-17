/** Robocopy & rsync Command Builder — pure logic. */

export type Flag = { flag: string; meaning: string }
export type Built = { command: string; flags: Flag[]; warnings: string[] }

// ───────── Robocopy ─────────
export type RoboOpts = {
  src: string
  dst: string
  files: string
  mode: 'copy' | 'mirror' | 'move' | 'top'
  emptyDirs: boolean
  restart: 'none' | 'Z' | 'B' | 'ZB'
  threads: number // 0 = single-threaded
  retries: number
  wait: number
  copyAll: boolean
  dirTimestamps: boolean
  excludeDirs: string
  excludeFiles: string
  skipJunctions: boolean
  skipOlder: boolean
  fft: boolean
  dryRun: boolean
  log: string
  appendLog: boolean
  tee: boolean
}

const winPath = (p: string) => {
  const t = p.trim().replace(/[\\/]+$/, (m) => (/^[A-Za-z]:[\\/]?$/.test(p.trim()) ? m : ''))
  return /\s/.test(t) || !t ? `"${t}"` : t
}
const splitList = (s: string) => s.split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)
const q = (s: string) => (/[\s"]/.test(s) ? `"${s.replace(/"/g, '')}"` : s)

export function buildRobocopy(o: RoboOpts): Built {
  const flags: Flag[] = []
  const warnings: string[] = []
  const add = (flag: string, meaning: string) => flags.push({ flag, meaning })

  if (o.mode === 'mirror') add('/MIR', 'Mirror: copy subfolders (including empty ones) AND delete files in the destination that no longer exist in the source')
  else if (o.mode === 'move') {
    add('/MOVE', 'Move files and folders: delete them from the source after copying')
    add(o.emptyDirs ? '/E' : '/S', o.emptyDirs ? 'Include subfolders, including empty ones' : 'Include subfolders, but skip empty ones')
  } else if (o.mode === 'copy') add(o.emptyDirs ? '/E' : '/S', o.emptyDirs ? 'Include subfolders, including empty ones' : 'Include subfolders, but skip empty ones')

  if (o.restart === 'Z') add('/Z', 'Restartable mode: resume large files after a network drop (slower on fast links)')
  if (o.restart === 'B') add('/B', 'Backup mode: use backup privileges to copy files you otherwise can’t read (run as administrator)')
  if (o.restart === 'ZB') add('/ZB', 'Restartable mode, falling back to backup mode if access is denied')
  if (o.copyAll) add('/COPYALL', 'Copy data, attributes, timestamps, NTFS permissions, owner and auditing info')
  else add('/COPY:DAT', 'Copy data, attributes and timestamps (the default), but not permissions')
  if (o.dirTimestamps) add('/DCOPY:DAT', 'Keep folder attributes and timestamps too')
  if (o.threads > 0) add(`/MT:${Math.min(128, Math.max(1, o.threads))}`, `Copy with ${Math.min(128, Math.max(1, o.threads))} threads at once (1–128); much faster for many small files`)
  add(`/R:${o.retries}`, `Retry a failed file ${o.retries} time${o.retries === 1 ? '' : 's'} (the default is 1,000,000)`)
  add(`/W:${o.wait}`, `Wait ${o.wait} seconds between retries (the default is 30)`)
  if (o.skipJunctions) add('/XJ', 'Skip junction points, which avoids endless loops through folders like “Application Data”')
  if (o.skipOlder) add('/XO', 'Skip files that are older than the copy already in the destination')
  if (o.fft) add('/FFT', 'Use FAT (2-second) timestamp precision, for NAS and Linux/Samba targets that would otherwise re-copy everything')
  const xd = splitList(o.excludeDirs)
  const xf = splitList(o.excludeFiles)
  if (xd.length) add(`/XD ${xd.map(q).join(' ')}`, 'Exclude these folders (names, wildcards or full paths)')
  if (xf.length) add(`/XF ${xf.map(q).join(' ')}`, 'Exclude these files (names or wildcards)')
  if (o.log.trim()) {
    add(`${o.appendLog ? '/LOG+' : '/LOG'}:${q(o.log.trim())}`, o.appendLog ? 'Append the output to this log file' : 'Write the output to this log file (overwriting it)')
    add('/NP', 'Don’t print per-file percentages, which bloat log files')
    if (o.tee) add('/TEE', 'Also show the output in the console while logging')
  }
  if (o.dryRun) add('/L', 'List only: show what would happen without copying, moving or deleting anything')

  if (o.mode === 'mirror') warnings.push('/MIR deletes anything in the destination that isn’t in the source. Run it with “Dry run” first, and double-check the destination path.')
  if (o.mode === 'move') warnings.push('/MOVE deletes files from the source once they’re copied.')
  if (o.restart === 'B' || o.restart === 'ZB') warnings.push('Backup mode only works from an elevated (Run as administrator) prompt.')
  if (o.threads > 0 && o.restart === 'Z') warnings.push('/Z with /MT can be slow on fast networks; consider dropping /Z unless the link is unreliable.')
  if (!o.src.trim() || !o.dst.trim()) warnings.push('Enter both a source and a destination folder.')
  if (o.src.trim() && o.src.trim().replace(/[\\/]+$/, '').toLowerCase() === o.dst.trim().replace(/[\\/]+$/, '').toLowerCase()) warnings.push('Source and destination are the same folder.')

  const files = o.files.trim() && o.files.trim() !== '*.*' ? ` ${splitList(o.files).map(q).join(' ')}` : ''
  const command = `robocopy ${winPath(o.src || 'C:\\Source')} ${winPath(o.dst || 'D:\\Destination')}${files} ${flags.map((f) => f.flag).join(' ')}`
  return { command, flags, warnings }
}

// ───────── rsync ─────────
export type RsyncOpts = {
  src: string
  dst: string
  contents: boolean // copy the CONTENTS of src (trailing slash)
  archive: boolean
  verbose: boolean
  human: boolean
  compress: boolean
  progress: boolean
  del: boolean
  dryRun: boolean
  checksum: boolean
  perms: boolean // -HAX
  sshPort: number
  sshKey: string
  bwlimit: number
  excludes: string
  backupDir: string
}

const shq = (s: string) => (/^[\w@%+=:,./~-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`)
const isRemote = (p: string) => /^[^/\s]+:/.test(p.trim()) && !/^[A-Za-z]:[\\/]/.test(p.trim())

export function buildRsync(o: RsyncOpts): Built {
  const flags: Flag[] = []
  const warnings: string[] = []
  let short = ''
  const shortFlag = (c: string, meaning: string) => { short += c; flags.push({ flag: `-${c}`, meaning }) }
  if (o.archive) shortFlag('a', 'Archive mode: recurse, and keep symlinks, permissions, timestamps, group, owner and devices (-rlptgoD)')
  if (o.verbose) shortFlag('v', 'Verbose: list each file as it’s transferred')
  if (o.human) shortFlag('h', 'Human-readable sizes (K, M, G)')
  if (o.compress) shortFlag('z', 'Compress data in transit (helps on slow links, wastes CPU on fast LANs)')
  if (o.progress) shortFlag('P', 'Keep partially transferred files and show progress (--partial --progress)')
  if (o.checksum) shortFlag('c', 'Compare files by checksum instead of size and time (slower, but catches silent changes)')
  if (o.perms) shortFlag('HAX', 'Also keep hard links, ACLs and extended attributes')
  if (o.dryRun) shortFlag('n', 'Dry run: show what would change without changing anything')
  const long: Flag[] = []
  if (o.del) long.push({ flag: '--delete', meaning: 'Delete files in the destination that no longer exist in the source (makes an exact mirror)' })
  if (o.backupDir.trim()) long.push({ flag: `--backup --backup-dir=${shq(o.backupDir.trim())}`, meaning: 'Move overwritten or deleted destination files into this folder instead of losing them' })
  if (o.bwlimit > 0) long.push({ flag: `--bwlimit=${o.bwlimit}`, meaning: `Limit bandwidth to about ${o.bwlimit} KB/s` })
  for (const ex of splitList(o.excludes)) long.push({ flag: `--exclude=${shq(ex)}`, meaning: `Skip anything matching ${ex}` })
  const remote = isRemote(o.src) || isRemote(o.dst)
  if (remote && (o.sshPort !== 22 || o.sshKey.trim())) {
    const e = `ssh${o.sshPort !== 22 ? ` -p ${o.sshPort}` : ''}${o.sshKey.trim() ? ` -i ${o.sshKey.trim()}` : ''}`
    long.push({ flag: `-e "${e}"`, meaning: `Connect over SSH${o.sshPort !== 22 ? ` on port ${o.sshPort}` : ''}${o.sshKey.trim() ? ' with this private key' : ''}` })
  }
  flags.push(...long)

  const src = (o.src.trim() || '/data/source').replace(/\/+$/, '') + (o.contents ? '/' : '')
  const dst = o.dst.trim() || '/backup/'
  if (o.del) warnings.push('--delete removes destination files that aren’t in the source. Run with “Dry run” first.')
  if (o.del && !o.contents) warnings.push('Without the trailing slash, rsync creates the source folder inside the destination. With --delete, check you’re mirroring the level you intend.')
  if (!o.src.trim() || !o.dst.trim()) warnings.push('Enter both a source and a destination.')
  if (remote && !/:/.test(o.dst) && !/:/.test(o.src)) warnings.push('Remote paths look like user@host:/path.')

  const command = `rsync ${short ? `-${short} ` : ''}${long.map((f) => f.flag).join(' ')}${long.length ? ' ' : ''}${shq(src)} ${shq(dst)}`.replace(/\s+/g, ' ').trim()
  return { command, flags, warnings }
}

/** The example the tool opens with (also the MCP tool's defaults). */
export const SAMPLE = {
  tool: 'robocopy',
  // robocopy
  rSrc: 'D:\\Shares\\Finance', rDst: '\\\\nas01\\Backups\\Finance', rFiles: '*.*', rMode: 'mirror', rEmpty: true, rRestart: 'none', rThreads: 16, rRetries: 3, rWait: 10,
  rCopyAll: true, rDirTs: true, rXd: '$RECYCLE.BIN, System Volume Information', rXf: '*.tmp, ~$*', rXj: true, rXo: false, rFft: false, rDry: true, rLog: 'C:\\Logs\\finance-backup.log', rAppend: true, rTee: true,
  // rsync
  sSrc: '/var/www', sDst: 'deploy@backup01:/srv/backups/www/', sContents: true, sArchive: true, sVerbose: true, sHuman: true, sCompress: true, sProgress: true,
  sDel: false, sDry: true, sChecksum: false, sPerms: false, sPort: 22, sKey: '', sBw: 0, sEx: '*.log, cache/', sBackup: '',
}
