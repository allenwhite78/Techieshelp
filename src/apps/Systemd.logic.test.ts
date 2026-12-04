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
