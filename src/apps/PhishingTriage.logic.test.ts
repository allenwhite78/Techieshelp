import { describe, expect, it } from 'vitest'
import { SIGNALS, nextSteps, ticketNote, verdict, type Answer } from './PhishingTriage.logic'

const none = { clicked: false, entered: false, opened: false, replied: false, paid: false, many: false }
const ans = (yes: string[], no: string[] = []) => Object.fromEntries([...yes.map((k) => [k, 'yes']), ...no.map((k) => [k, 'no'])]) as Record<string, Answer>

describe('Phishing triage', () => {
  it('needs a few answers before a verdict', () => {
    expect(verdict(ans(['lookalike'])).label).toBe('Not enough information')
  })
  it('spots credential phishing', () => {
    const v = verdict(ans(['lookalike', 'credentials', 'loginpage', 'urgent'], ['verified']))
    expect(v.label).toBe('Phishing')
    expect(v.type).toBe('Credential phishing')
  })
  it('spots business email compromise', () => {
    expect(verdict(ans(['replyto', 'payment', 'urgent'], ['riskyfile', 'qr', 'verified'])).label).toBe('Business email compromise')
  })
  it('treats confirmed senders and plain marketing as low risk', () => {
    expect(verdict(ans(['firsttime', 'verified'], ['lookalike', 'credentials', 'payment'])).label).toBe('Likely safe')
    expect(verdict(ans(['marketing'], ['lookalike', 'credentials', 'payment', 'riskyfile'])).label).toBe('Spam')
  })
  it('puts urgent containment first when credentials were entered', () => {
    const v = verdict(ans(['lookalike', 'credentials', 'loginpage'], ['verified']))
    expect(nextSteps(v, { ...none, entered: true })[0]).toMatch(/^URGENT: reset/)
    const note = ticketNote(v, ans(['lookalike', 'credentials', 'loginpage']), { ...none, entered: true }, { subject: 'Invoice', sender: 'bad@evil.com', reporter: 'Jane', received: '' })
    expect(note).toContain('Sender:    bad[@]evil[.]com')
    expect(note).toContain('User actions: entered credentials')
  })
  it('has unique keys', () => {
    expect(new Set(SIGNALS.map((s) => s.key)).size).toBe(SIGNALS.length)
  })
})
