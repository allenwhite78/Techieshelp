import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, checks, costText, jsonSchema, key, markdown, serviceNow } from './Catalogue.logic'

describe('service catalogue entry', () => {
  it('passes the sample', () => { expect(checks(SAMPLE)[0].level).toBe('ok') })
  it('formats cost and keys', () => {
    expect(costText(SAMPLE)).toBe('£950 one-off, charged to your cost centre')
    expect(costText(EMPTY)).toBe('No charge')
    expect(costText({ ...EMPTY, costOneOff: 10, costMonthly: 2.5 })).toBe('£10 one-off plus £2.5 a month')
    expect(key('Who is it for?')).toBe('who_is_it_for')
  })
  it('flags bad forms and approvals', () => {
    expect(checks(EMPTY)[0].level).toBe('info')
    const t = checks({ ...SAMPLE, name: 'Laptop provisioning', approvals: ['manager', 'budget', 'security'], fulfilDays: 2, owner: '',
      fields: [...SAMPLE.fields, { label: 'Your email address', type: 'text', required: true, options: '', help: '' }, { label: 'Size', type: 'select', required: true, options: 'Big', help: '' }, { label: 'Current password', type: 'text', required: false, options: '', help: '' }] }).map((a) => a.text).join('\n')
    expect(t).toMatch(/Start the name with what people want/)
    expect(t).toMatch(/3 approval steps/)
    expect(t).toMatch(/approvals typically take/)
    expect(t).toMatch(/Don’t ask for what you already know: “Your email address”/)
    expect(t).toMatch(/fewer than two options/)
    expect(t).toMatch(/passwords/)
    expect(t).toMatch(/No service owner/)
  })
  it('writes Markdown, JSON Schema and a ServiceNow variable list', () => {
    const m = markdown(SAMPLE)
    expect(m).toContain('# Request a new laptop')
    expect(m).toContain('5 working days after approval.')
    expect(m).toContain('Line manager, then Budget holder')
    expect(m).toContain('- Anything else we should know? (optional)')
    const j = JSON.parse(jsonSchema(SAMPLE))
    expect(j.required).toEqual(['who_is_it_for', 'reason', 'model', 'needed_by', 'cost_centre'])
    expect(j.properties.model.enum).toHaveLength(4)
    expect(j.properties.needed_by.format).toBe('date')
    const sn = serviceNow(SAMPLE)
    expect(sn).toContain('100 | who_is_it_for | Who is it for? | Reference (sys_user) | Yes')
    expect(sn).toContain('Approvals: Line manager → Budget holder')
  })
})
