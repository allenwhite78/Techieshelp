import { describe, expect, it } from 'vitest'
import { parse } from 'yaml'
import { DEFAULTS, VERSIONS, check, dependabot, generate, type Platform, type Stack } from './Cicd.logic'

describe('CI/CD pipeline generator', () => {
  it('every stack and platform produces valid YAML', () => {
    for (const platform of ['github', 'azure'] as Platform[])
      for (const stack of Object.keys(VERSIONS) as Stack[])
        for (const deploy of [true, false]) {
          const y = generate({ ...DEFAULTS, platform, stack, version: VERSIONS[stack] || '1', deploy })
          expect(() => parse(y), `${platform}/${stack}/${deploy}`).not.toThrow()
        }
  })
  it('GitHub Node workflow with caching, environments and least-privilege token', () => {
    const doc = parse(generate(DEFAULTS))
    expect(doc.permissions).toEqual({ contents: 'read' })
    expect(doc.jobs.build.steps[1]).toEqual({ uses: 'actions/setup-node@v4', with: { 'node-version': '22', cache: 'npm' } })
    expect(doc.jobs['deploy-production'].needs).toBe('deploy-staging')
    expect(doc.jobs['deploy-production'].environment).toBe('production')
  })
  it('Azure Pipelines uses stages and deployment jobs', () => {
    const doc = parse(generate({ ...DEFAULTS, platform: 'azure' }))
    expect(doc.stages.map((s: { stage: string }) => s.stage)).toEqual(['Build', 'Staging', 'Production'])
    expect(doc.pool.vmImage).toBe('ubuntu-latest')
  })
  it('validates and writes dependabot config', () => {
    expect(check({ ...DEFAULTS, branch: 'bad branch' })[0].field).toBe('branch')
    expect(check({ ...DEFAULTS, stack: 'docker', image: 'not an image' })[0].field).toBe('image')
    expect(parse(dependabot(DEFAULTS)).updates[1]['package-ecosystem']).toBe('npm')
  })
})
