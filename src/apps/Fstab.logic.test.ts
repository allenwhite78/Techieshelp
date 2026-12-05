import { describe, expect, it } from 'vitest'
import { DEFAULTS, check, fstabLine, oneOff, setup } from './Fstab.logic'

describe('fstab builder', () => {
  it('SMB share with credentials file and automount', () => {
    expect(fstabLine(DEFAULTS)).toBe('//fileserver.contoso.local/Finance  /mnt/finance  cifs  vers=3.1.1,credentials=/etc/smbcredentials/finance.cred,uid=1000,gid=1000,file_mode=0660,dir_mode=0770,serverino,_netdev,nofail,x-systemd.automount,x-systemd.idle-timeout=600,x-systemd.mount-timeout=30  0  0')
    expect(setup(DEFAULTS)).toContain('sudo chmod 600 /etc/smbcredentials/finance.cred')
    expect(oneOff(DEFAULTS)).not.toContain('x-systemd')
  })
  it('NFS v4.2 and v3', () => {
    const i = { ...DEFAULTS, kind: 'nfs' as const, server: 'nas01', share: '/exports/data', automount: false }
    expect(fstabLine(i)).toBe('nas01:/exports/data  /mnt/finance  nfs4  vers=4.2,hard,timeo=600,retrans=2,_netdev,nofail,x-systemd.mount-timeout=30  0  0')
    expect(fstabLine({ ...i, nfsVersion: '3' })).toContain('  nfs  vers=3')
  })
  it('local disk by UUID with fsck pass', () => {
    const i = { ...DEFAULTS, kind: 'local' as const, uuid: '3e6be9de-8139-11d1-9106-a43f08d823a6', fs: 'xfs' as const, automount: false, pass: 2 as const }
    expect(fstabLine(i)).toBe('UUID=3e6be9de-8139-11d1-9106-a43f08d823a6  /mnt/finance  xfs  defaults,nofail  0  2')
    expect(check({ ...i, uuid: '/dev/sdb1' })[0].field).toBe('uuid')
  })
  it('Azure Files', () => {
    const i = { ...DEFAULTS, kind: 'azurefiles' as const, share: 'finance' }
    expect(fstabLine(i)).toMatch(/^\/\/contosofiles\.file\.core\.windows\.net\/finance .* cifs  vers=3\.1\.1,.*mfsymlinks/)
    expect(check({ ...i, account: 'Bad_Name' })[0].field).toBe('account')
  })
  it('validates the mount point', () => {
    expect(check({ ...DEFAULTS, mountpoint: '/' })[0].field).toBe('mountpoint')
    expect(check({ ...DEFAULTS, mountpoint: 'mnt/x y' })[0].field).toBe('mountpoint')
    expect(check(DEFAULTS)).toEqual([])
  })
})
