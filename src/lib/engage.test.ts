import { describe, expect, it } from 'vitest'
import { cleanText, formatDownloads, isBot } from './engage'

describe('formatDownloads', () => {
  it('never shows zero', () => {
    expect(formatDownloads(0)).toBe('')
    expect(formatDownloads(null)).toBe('')
    expect(formatDownloads(-3)).toBe('')
  })
  it('counts from the first download', () => {
    expect(formatDownloads(1)).toBe('1 download')
    expect(formatDownloads(37)).toBe('37 downloads')
    expect(formatDownloads(1204)).toBe('1,204 downloads')
    expect(formatDownloads(9999)).toBe('9,999 downloads')
  })
  it('abbreviates from 10,000', () => {
    expect(formatDownloads(10000)).toBe('10k downloads')
    expect(formatDownloads(12_450)).toBe('12.4k downloads')
    expect(formatDownloads(123_999)).toBe('123.9k downloads')
  })
})

describe('isBot', () => {
  it('flags crawlers, previews and scripts', () => {
    for (const ua of [
      '',
      'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) SkypeUriPreview Preview/0.5',
      'facebookexternalhit/1.1',
      'curl/8.4.0',
      'python-requests/2.31',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/120.0 Safari/537.36',
    ])
      expect(isBot(ua), ua).toBe(true)
  })
  it('lets real browsers through', () => {
    expect(isBot('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36 Edg/131.0')).toBe(false)
    expect(isBot('Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1')).toBe(false)
  })
})

describe('cleanText', () => {
  it('strips HTML, control characters and caps length', () => {
    expect(cleanText('<b>Hi</b>\n\nthere')).toBe('Hi there')
    expect(cleanText('x'.repeat(600)).length).toBe(500)
  })
})
