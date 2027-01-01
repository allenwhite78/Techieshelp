import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { PRESETS, SAMPLE, check, emptyService, envVars, generate, parsePort } from './DockerCompose.logic'

describe('Docker Compose builder', () => {
  it('generates a valid file with health-gated dependencies and named volumes', () => {
    const y = parse(generate(SAMPLE, 'shop'))
    expect(y.version).toBeUndefined()
    expect(y.name).toBe('shop')
    expect(y.services.web.build).toBe('.')
    expect(y.services.web.depends_on).toEqual({ db: { condition: 'service_healthy' }, redis: { condition: 'service_healthy' } })
    expect(y.services.db.healthcheck.test).toEqual(['CMD-SHELL', 'pg_isready -h 127.0.0.1 -U app -d app'])
    expect(Object.keys(y.volumes)).toEqual(['pgdata', 'redisdata'])
    expect(y.services.web.deploy.resources.limits.memory).toBe('512M')
    expect(check(SAMPLE).filter((i) => i.level === 'error')).toEqual([])
  })
  it('treats paths as bind mounts, not named volumes', () => {
    const y = parse(generate([{ ...emptyService('nginx'), ...PRESETS.nginx.service }], ''))
    expect(y.volumes).toBeUndefined()
    expect(y.services.nginx.volumes).toEqual(['./nginx.conf:/etc/nginx/conf.d/default.conf:ro'])
  })
  it('finds port clashes, bad dependencies, cycles and plain-text secrets', () => {
    const a = { ...emptyService('a'), image: 'x:1', ports: '80:80', dependsOn: 'b' }
    const b = { ...emptyService('b'), image: 'y:1', ports: '80:8080', dependsOn: 'a', env: 'DB_PASSWORD=hunter2' }
    const msgs = check([a, b, { ...emptyService('c'), image: 'z', dependsOn: 'nope' }]).map((i) => i.msg).join('\n')
    expect(msgs).toMatch(/Host port 80 is already used by a/)
    expect(msgs).toMatch(/go round in a circle/)
    expect(msgs).toMatch(/“nope”/)
    expect(msgs).toMatch(/plain text/)
    expect(msgs).toMatch(/Pin an image version/)
  })
  it('parses ports and lists .env variables', () => {
    expect(parsePort('127.0.0.1:5432:5432')).toEqual({ ip: '127.0.0.1', host: '5432', container: '5432' })
    expect(parsePort('3000')).toEqual({ ip: undefined, host: undefined, container: '3000' })
    expect(parsePort('abc')).toBeNull()
    expect(envVars(SAMPLE)).toEqual(['POSTGRES_PASSWORD'])
  })

  it('warns about a lone $, keeps Windows paths whole and quotes yes', () => {
    const s = { ...emptyService('a'), image: 'x:1', env: 'A=yes\nP=pa$word', volumes: 'C:\\data:/data' }
    expect(check([s]).some((w) => w.msg.includes('$$'))).toBe(true)
    expect(check([{ ...s, env: 'P=pa$$word\nQ=${Q}' }]).some((w) => w.msg.includes('$$'))).toBe(false)
    const out = generate([s], 'demo')
    expect(out).toContain('"yes"')
    expect(out).not.toMatch(/^volumes:/m)
  })
})
