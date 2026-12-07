import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, checks, csv, importMatrix, markdown, personRows, skillRows, training } from './Skills.logic'

describe('skills matrix', () => {
  it('works out coverage and single points of failure', () => {
    const r = skillRows(SAMPLE)
    expect(r[0]).toMatchObject({ capable: 1, spof: 'Asha' })
    expect(r[1]).toMatchObject({ capable: 2, spof: null })
    expect(r.find((x) => x.skill.name.startsWith('Firewall'))!.spof).toBe('Chloe')
    const p = personRows(SAMPLE)
    expect(p.find((x) => x.name === 'Asha')!.soleCover).toEqual(['Azure networking', 'Linux'])
  })
  it('suggests who to train', () => {
    const t = training(SAMPLE)
    expect(t[0].critical).toBe(true)
    const fw = t.find((x) => x.skill.startsWith('Firewall'))!
    expect(fw.who[0].name).toBe('Ben')
    expect(fw.mentor).toBe('Chloe')
  })
  it('flags risks', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    const t = checks(SAMPLE).map((a) => a.text).join('\n')
    expect(t).toMatch(/Single points of failure: Azure networking \(Asha\)/)
    expect(t).toMatch(/Asha is the only cover for 2 skills/)
  })
  it('imports a pasted matrix', () => {
    const { m, errors } = importMatrix('Skill,Area,Ann,Bo\nDNS *,Network,4,expert\nSQL,Data,learning,9')
    expect(m!.people).toEqual(['Ann', 'Bo'])
    expect(m!.skills[0]).toEqual({ name: 'DNS', area: 'Network', critical: true })
    expect(m!.grid).toEqual([[4, 4], [2, 0]])
    expect(errors).toHaveLength(1)
  })
  it('round-trips through CSV and writes Markdown', () => {
    const back = importMatrix(csv(SAMPLE))
    expect(csv(SAMPLE).split('\n')[0]).toBe('Skill,Area,Critical,Asha,Ben,Chloe,Dev,Erin')
    expect(back.m!.skills).toEqual(SAMPLE.skills)
    expect(back.m!.grid).toEqual(SAMPLE.grid)
    expect(markdown(SAMPLE)).toContain('## Training priorities')
  })
})
