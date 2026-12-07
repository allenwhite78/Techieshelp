/** What Whisper returns from Transformers.js with return_timestamps: true. */
export type AsrChunk = { timestamp: [number, number | null]; text: string }
export type Segment = { start: number; end: number; text: string }

/** Average the channels into one: Whisper wants 16 kHz mono. */
export function toMono(channels: Float32Array[]): Float32Array {
  if (channels.length === 1) return channels[0]
  const n = channels[0].length
  const out = new Float32Array(n)
  for (const ch of channels) for (let i = 0; i < n; i++) out[i] += ch[i] / channels.length
  return out
}

/** Clean Whisper's chunks: fill a missing end time, trim text and drop empty or hallucinated filler. */
export function segments(chunks: AsrChunk[], duration: number): Segment[] {
  const filler = /^\s*(?:\[?(?:BLANK_AUDIO|Music|MUSIC|Silence|inaudible)\]?|\(\s*(?:music|silence|inaudible)\s*\)|Thanks for watching!?)\s*$/i
  return chunks
    .map((c, i) => ({ start: c.timestamp[0] ?? 0, end: c.timestamp[1] ?? chunks[i + 1]?.timestamp[0] ?? duration, text: c.text.trim() }))
    .filter((s) => s.text && !filler.test(s.text))
    .map((s) => ({ ...s, end: Math.max(s.end, s.start) }))
}

/** Join segments into paragraphs, breaking at pauses longer than `gap` seconds. */
export function paragraphs(segs: Segment[], gap = 2): Segment[] {
  const out: Segment[] = []
  for (const s of segs) {
    const last = out[out.length - 1]
    if (last && s.start - last.end < gap && last.text.length < 600) { last.text = `${last.text} ${s.text}`; last.end = s.end }
    else out.push({ ...s })
  }
  return out
}

const pad = (n: number, w = 2) => String(Math.floor(n)).padStart(w, '0')
export function stamp(sec: number, sep: ',' | '.' = ',') {
  const ms = Math.round(sec * 1000)
  const h = Math.floor(ms / 3600000), m = Math.floor((ms % 3600000) / 60000), s = Math.floor((ms % 60000) / 1000)
  return `${pad(h)}:${pad(m)}:${pad(s)}${sep}${pad(ms % 1000, 3)}`
}
export const short = (sec: number) => { const s = Math.floor(sec); return s >= 3600 ? `${Math.floor(s / 3600)}:${pad((s % 3600) / 60)}:${pad(s % 60)}` : `${Math.floor(s / 60)}:${pad(s % 60)}` }

export const toSrt = (segs: Segment[]) => segs.map((s, i) => `${i + 1}\n${stamp(s.start)} --> ${stamp(s.end)}\n${s.text}\n`).join('\n')
export const toVtt = (segs: Segment[]) => `WEBVTT\n\n${segs.map((s) => `${stamp(s.start, '.')} --> ${stamp(s.end, '.')}\n${s.text}\n`).join('\n')}`
export const toText = (segs: Segment[], times: boolean) => paragraphs(segs).map((p) => (times ? `[${short(p.start)}] ${p.text}` : p.text)).join('\n\n')

export function stats(segs: Segment[], duration: number) {
  const words = segs.reduce((a, s) => a + s.text.split(/\s+/).filter(Boolean).length, 0)
  return { words, duration, wpm: duration > 0 ? Math.round(words / (duration / 60)) : 0 }
}

/** Very rough processing time so people know what to expect before a long file. */
export function estimateSeconds(duration: number, device: 'webgpu' | 'wasm', model: string) {
  const big = model === 'whisper-base' ? 2 : 1
  const rate = device === 'webgpu' ? 0.08 : 0.5 // seconds of work per second of audio
  return Math.max(3, Math.round(duration * rate * big))
}

export const LANGUAGES: { code: string; label: string }[] = [
  { code: '', label: 'Detect automatically' }, { code: 'english', label: 'English' }, { code: 'welsh', label: 'Welsh' }, { code: 'french', label: 'French' },
  { code: 'german', label: 'German' }, { code: 'spanish', label: 'Spanish' }, { code: 'italian', label: 'Italian' }, { code: 'portuguese', label: 'Portuguese' },
  { code: 'dutch', label: 'Dutch' }, { code: 'polish', label: 'Polish' }, { code: 'romanian', label: 'Romanian' }, { code: 'hindi', label: 'Hindi' },
  { code: 'urdu', label: 'Urdu' }, { code: 'arabic', label: 'Arabic' }, { code: 'chinese', label: 'Chinese' }, { code: 'japanese', label: 'Japanese' },
]

export type NotesKind = 'summary' | 'actions' | 'incident'
export const NOTES: Record<NotesKind, { label: string; ask: string }> = {
  summary: { label: 'Summary', ask: 'Summarise this transcript in five bullet points or fewer.' },
  actions: { label: 'Action list', ask: 'List the decisions made and the action items, with an owner if one was named. Use two headings: Decisions and Actions. If there are none, say so.' },
  incident: { label: 'Incident notes', ask: 'Turn this into incident notes with the headings: What happened, Impact, Actions taken, Next steps. Only use facts from the transcript.' },
}

export function notesMessages(transcript: string, kind: NotesKind, budget = 8000) {
  const t = transcript.length > budget ? `${transcript.slice(0, budget)}\n…` : transcript
  return [
    { role: 'system', content: 'You turn meeting and call transcripts into short, accurate notes. Only use what is in the transcript. Speech recognition makes mistakes, so ignore obvious mis-hearings rather than repeating them.' },
    { role: 'user', content: `Transcript:\n"""\n${t}\n"""\n\n${NOTES[kind].ask}` },
  ]
}

/** A ready-made Whisper result so the page can be explored before downloading a model. */
export const SAMPLE_CHUNKS: AsrChunk[] = [
  { timestamp: [0, 4.2], text: ' Okay, thanks for joining. This is the bridge call for the Leeds file server outage.' },
  { timestamp: [4.2, 9.8], text: ' Users on the second floor lost access to the finance share at about quarter past nine.' },
  { timestamp: [9.8, 15.1], text: ' Tomasz has confirmed the server is up, but the certificate on the load balancer expired overnight.' },
  { timestamp: [18.0, 23.4], text: ' Megan, can you renew the certificate and push it to both load balancers by eleven?' },
  { timestamp: [23.4, 26.0], text: ' Yes, I can do that.' },
  { timestamp: [26.0, 31.7], text: ' Great. Owen will update the service desk and send a note to the finance team.' },
  { timestamp: [31.7, 36.5], text: ' We will add certificate expiry to the monitoring dashboard so this does not happen again.' },
  { timestamp: [36.5, null], text: ' Thank you.' },
]
