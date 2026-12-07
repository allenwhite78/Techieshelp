import { describe, expect, it } from 'vitest'
import { SAMPLE_CHUNKS, estimateSeconds, notesMessages, paragraphs, segments, short, stamp, stats, toMono, toSrt, toText, toVtt } from './SpeechToText.logic'

describe('local speech to text', () => {
  it('downmixes to mono', () => {
    const m = toMono([new Float32Array([1, 0, 0.5]), new Float32Array([0, 0, 0.5])])
    expect(Array.from(m)).toEqual([0.5, 0, 0.5])
  })

  it('cleans segments and fills the last end time', () => {
    const s = segments([...SAMPLE_CHUNKS, { timestamp: [38, 40], text: ' [BLANK_AUDIO]' }], 37.2)
    expect(s.length).toBe(8)
    expect(s[7]).toEqual({ start: 36.5, end: 38, text: 'Thank you.' })
    expect(segments(SAMPLE_CHUNKS, 37.2)[7].end).toBe(37.2)
    expect(paragraphs(s).length).toBe(2)
  })

  it('formats timestamps and subtitles', () => {
    expect(stamp(3723.456)).toBe('01:02:03,456')
    expect(stamp(1.5, '.')).toBe('00:00:01.500')
    expect(short(75)).toBe('1:15')
    expect(short(3725)).toBe('1:02:05')
    const s = segments(SAMPLE_CHUNKS, 37.2)
    const srt = toSrt(s)
    expect(srt.startsWith('1\n00:00:00,000 --> 00:00:04,200\nOkay')).toBe(true)
    expect(toVtt(s).startsWith('WEBVTT\n\n00:00:00.000 --> ')).toBe(true)
    expect(toText(s, true).split('\n\n')[1].startsWith('[0:18] Megan')).toBe(true)
  })

  it('counts words, estimates time and builds notes prompts', () => {
    const s = segments(SAMPLE_CHUNKS, 37.2)
    const st = stats(s, 37.2)
    expect(st.words).toBeGreaterThan(80)
    expect(st.wpm).toBeGreaterThan(100)
    expect(estimateSeconds(600, 'wasm', 'whisper-base')).toBe(600)
    expect(estimateSeconds(10, 'webgpu', 'whisper-tiny.en')).toBe(3)
    const msgs = notesMessages('a'.repeat(9000), 'actions')
    expect(msgs[1].content).toContain('Decisions and Actions')
    expect(msgs[1].content.length).toBeLessThan(8300)
  })
})
