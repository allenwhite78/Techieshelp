import { describe, expect, it } from 'vitest'

describe('redact_text', async () => {
  const { redactText } = await import('./text')
  it('redacts with consistent placeholders and checks the result', () => {
    const r = redactText('Jo Bloggs (jo.bloggs@contoso.com, 07700 900123) emailed jo.bloggs@contoso.com about NI AB 12 34 56 C.', { always: ['Jo Bloggs'] })
    expect(r.output).toBe('[PERSON-1] ([EMAIL-1], [PHONE-1]) emailed [EMAIL-1] about NI [NI-1].')
    expect(r.verified).toBe(true)
    expect(r.counts).toEqual(expect.arrayContaining(['Email addresses: 2', 'Always redact list: 1']))
  })
  it('keeps never-redact values, and ignores unknown rules', () => {
    const r = redactText('Call helpdesk@contoso.com or jo@contoso.com', { never: ['helpdesk@contoso.com'], rules: ['email', 'nope'], style: 'tag', label: 's.40' })
    expect(r.output).toBe('Call helpdesk@contoso.com or [s.40]')
  })
})
