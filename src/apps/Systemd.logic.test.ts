import { describe, expect, it } from 'vitest'
import { DEFAULTS, install, service, timer, unitName, validate } from './Systemd.logic'

describe('systemd unit generator', () => {
  it('builds a hardened long-running service', () => {
    const s = service({ ...DEFAULTS, hardening: 'strict', environment: 'A=1\nGREETING=hello world' })
    expect(s).toContain('After=network-online.target')
    expect(s).toContain('ExecStart=/opt/myapp/bin/myapp --port 8080')
    expect(s).toContain('Restart=on-failure\nRestartSec=5')
    expect(s).toContain('ProtectSystem=strict')
    expect(s).toContain('ReadWritePaths=/var/lib/myapp')
    expect(s).toContain('Environment="GREETING=hello world"')
    expect(s).toMatch(/\[Install\]\nWantedBy=multi-user.target/)
  })
  it('builds a oneshot service + timer pair', () => {
    const o = { ...DEFAULTS, timer: true, name: 'Nightly Backup' }
    const s = service(o)
    expect(s).toContain('Type=oneshot')
    expect(s).not.toContain('Restart=')
    expect(s).not.toContain('[Install]')
    const t = timer(o)
    expect(t).toContain('OnCalendar=*-*-* 02:30:00')
    expect(t).toContain('Persistent=true')
    expect(t).toContain('Unit=nightly-backup.service')
    expect(install(o)).toContain('systemctl enable --now nightly-backup.timer')
  })
  it('validates input', () => {
    expect(validate({ ...DEFAULTS, execStart: 'python app.py' }).execStart).toMatch(/absolute/)
    expect(validate({ ...DEFAULTS, environment: 'not valid' }).environment).toBeDefined()
    expect(validate(DEFAULTS)).toEqual({})
    expect(unitName('My App.service')).toBe('my-app')
  })
})

describe('checked against systemd 255', () => {
  it('quotes and escapes environment values so they arrive as typed', () => {
    const s = service({ ...DEFAULTS, environment: 'A=100%\nB="x y"\nC=it\'s\nD=a\\b' })
    expect(s).toContain('Environment=A=100%%\n')
    expect(s).toContain('Environment="B=x y"\n')
    expect(s).toContain('Environment="C=it\'s"\n')
    expect(s).toContain('Environment="D=a\\\\b"\n')
    expect(service({ ...DEFAULTS, name: 'app@', environment: 'I=%i' })).toContain('Environment=I=%i\n')
  })
  it('doesn’t hide a home directory the program uses', () => {
    expect(service({ ...DEFAULTS, workingDirectory: '/home/app' })).toContain('ProtectHome=read-only')
    expect(service(DEFAULTS)).toContain('ProtectHome=true')
  })
  it('refuses values systemd would ignore, and creates the writable folders first', () => {
    expect(validate({ ...DEFAULTS, hardening: 'strict', readWritePaths: 'data' }).readWritePaths).toBeTruthy()
    expect(validate({ ...DEFAULTS, environmentFile: 'etc/x' }).environmentFile).toBeTruthy()
    expect(validate({ ...DEFAULTS, timer: true, randomDelay: 'ten' }).randomDelay).toBeTruthy()
    expect(validate({ ...DEFAULTS, timer: true, randomDelay: '1h 30m' })).toEqual({})
    const t = install({ ...DEFAULTS, hardening: 'strict', timer: true })
    expect(t).toContain("sudo mkdir -p '/var/lib/myapp' && sudo chown myapp: '/var/lib/myapp'")
    expect(t.indexOf('systemd-analyze calendar')).toBeLessThan(t.indexOf('enable --now'))
  })
})
