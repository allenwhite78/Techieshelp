import { describe, expect, it } from 'vitest'
import { buildRobocopy, buildRsync, type RoboOpts, type RsyncOpts } from './CopyCommandBuilder.logic'

const robo: RoboOpts = { src: 'C:\\Data\\', dst: '\\\\nas01\\Backups\\Data', files: '*.*', mode: 'mirror', emptyDirs: true, restart: 'none', threads: 16, retries: 3, wait: 10, copyAll: false, dirTimestamps: true, excludeDirs: '$RECYCLE.BIN, System Volume Information', excludeFiles: '*.tmp', skipJunctions: true, skipOlder: false, fft: false, dryRun: true, log: 'C:\\Logs\\backup.log', appendLog: true, tee: true }

describe('robocopy', () => {
  const r = buildRobocopy(robo)
  it('builds the expected command', () => {
    expect(r.command).toBe('robocopy C:\\Data \\\\nas01\\Backups\\Data /MIR /COPY:DAT /DCOPY:DAT /MT:16 /R:3 /W:10 /XJ /XD $RECYCLE.BIN "System Volume Information" /XF *.tmp /LOG+:C:\\Logs\\backup.log /NP /TEE /L')
  })
  it('strips trailing backslashes so quotes are not escaped', () => {
    expect(buildRobocopy({ ...robo, src: 'C:\\My Data\\' }).command).toContain('"C:\\My Data" ')
    expect(buildRobocopy({ ...robo, src: 'D:\\' }).command).toContain('robocopy D:\\ ')
  })
  it('warns about destructive modes', () => {
    expect(r.warnings.join(' ')).toMatch(/\/MIR deletes/)
    expect(buildRobocopy({ ...robo, mode: 'move' }).warnings.join(' ')).toMatch(/MOVE deletes/)
  })
  it('caps threads at 128', () => expect(buildRobocopy({ ...robo, threads: 500 }).command).toContain('/MT:128'))
})

const rs: RsyncOpts = { src: '/var/www', dst: 'deploy@backup01:/srv/backups/www/', contents: true, archive: true, verbose: true, human: true, compress: true, progress: true, del: true, dryRun: true, checksum: false, perms: false, sshPort: 2222, sshKey: '', bwlimit: 0, excludes: '*.log, cache/', backupDir: '' }

describe('rsync', () => {
  it('builds the expected command', () => {
    expect(buildRsync(rs).command).toBe(`rsync -avhzPn --delete --exclude='*.log' --exclude=cache/ -e "ssh -p 2222" /var/www/ deploy@backup01:/srv/backups/www/`)
  })
  it('respects the trailing-slash choice', () => {
    expect(buildRsync({ ...rs, contents: false }).command).toContain(' /var/www deploy@')
  })
  it('quotes paths with spaces', () => {
    expect(buildRsync({ ...rs, src: '/data/My Files' }).command).toContain(`'/data/My Files/'`)
  })
})
