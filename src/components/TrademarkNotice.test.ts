import { describe, expect, it } from 'vitest'
import { noticeText } from './TrademarkNotice'

describe('trademark notice', () => {
  it('names each notation’s owner and says we are independent', () => {
    const t = noticeText(['archimate', 'c4', 'aws', 'azure']).join(' ')
    expect(t).toContain('ArchiMate® and TOGAF® are registered trademarks of The Open Group')
    expect(t).toContain('Simon Brown')
    expect(t).toContain('Amazon.com, Inc.')
    expect(t).toContain('Microsoft group of companies')
    expect(t).toContain('affiliated with, sponsored or endorsed by The Open Group, Amazon or Microsoft')
  })
  it('lists only what the page offers', () => {
    const t = noticeText(['c4']).join(' ')
    expect(t).not.toContain('The Open Group')
    expect(t).not.toContain('affiliated')
    expect(noticeText(['archimate', 'c4']).at(-1)).toContain('endorsed by The Open Group.')
  })
})
