import { describe, expect, it } from 'vitest'
import { CHECKS, script, type CheckId, type Spec } from './IdleResources.logic'

const all: CheckId[] = ['disks', 'ips', 'stopped', 'snapshots', 'images', 'nics', 'groups', 'plans']
const spec = (p: Partial<Spec>): Spec => ({ cloud: 'azure', shell: 'bash', days: 90, allRegions: true, checks: all, ...p })

describe('Idle cloud resource finder', () => {
  it('only reads: no delete, remove or stop commands', () => {
    for (const cloud of ['azure', 'aws', 'gcp'] as const) for (const shell of ['bash', 'powershell'] as const) {
      const s = script(spec({ cloud, shell }))
      expect(s).not.toMatch(/\b(delete|remove-|stop-|deallocate|terminate-instances|release-address)\b/i)
      expect(s).toContain('Read-only')
    }
  })
  it('writes Azure CLI queries with escaped JMESPath literals', () => {
    const s = script(spec({}))
    expect(s).toContain(`[?diskState=='Unattached']`)
    expect(s).toContain('[?numberOfSites==\\`0\\`]')
    expect(s).toContain("[?timeCreated<'$CUTOFF']")
    expect(s).toContain('date -u -d "-90 days"')
  })
  it('only includes the chosen checks', () => {
    const s = script(spec({ checks: ['disks'] }))
    expect(s).toContain('Unattached')
    expect(s).not.toContain('snapshot')
    expect(s).not.toContain('CUTOFF')
    expect(script(spec({ cloud: 'gcp', checks: ['groups'] }))).not.toContain('resource group')
  })
  it('loops AWS regions or uses the default', () => {
    expect(script(spec({ cloud: 'aws' }))).toContain('aws ec2 describe-regions')
    expect(script(spec({ cloud: 'aws', allRegions: false }))).toContain('aws configure get region')
    const ps = script(spec({ cloud: 'aws', shell: 'powershell', days: 30 }))
    expect(ps).toContain('foreach ($r in (Get-EC2Region).RegionName) {')
    expect(ps).toContain('$cutoff = (Get-Date).AddDays(-30)')
    expect(ps.split('{').length).toBe(ps.split('}').length)
  })
  it('writes gcloud filters', () => {
    expect(script(spec({ cloud: 'gcp' }))).toContain('--filter="-users:*"')
    expect(script(spec({ cloud: 'gcp', shell: 'powershell' }))).toContain(`--filter="creationTimestamp<'$cutoff'"`)
    expect(CHECKS.gcp.map((c) => c.id)).not.toContain('groups')
  })
})
