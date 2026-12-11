'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import Link from '../components/Link'
import { Check, Field, OutputBox, Segmented, ToolBar, downloadText, type ToolProps } from './kit'
import { ModelPanel } from './ai/ModelPanel'
import { useLocalModel } from './ai/useLocalModel'
import { LANGUAGES, NOTES, SAMPLE_CHUNKS, estimateSeconds, notesMessages, segments, short, stats, toMono, toSrt, toText, toVtt, type AsrChunk, type NotesKind, type Segment } from './SpeechToText.logic'

const TOOL = 'local-speech-to-text'
const ASR = ['whisper-tiny.en', 'whisper-base']
const LLM = ['qwen2.5-0.5b', 'smollm2-360m']
const MAX_SECONDS = 60 * 60

/** Decode any audio or video file the browser can play, then resample to 16 kHz mono. */
async function decode16k(data: ArrayBuffer): Promise<{ audio: Float32Array; duration: number }> {
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  const ctx = new AC()
  try {
    const buf = await ctx.decodeAudioData(data)
    const off = new OfflineAudioContext(1, Math.ceil(buf.duration * 16000), 16000)
    const src = off.createBufferSource()
    src.buffer = buf
    src.connect(off.destination)
    src.start()
    const out = await off.startRendering()
    return { audio: toMono([out.getChannelData(0)]), duration: buf.duration }
  } finally { void ctx.close() }
}

export default function SpeechToText(_: ToolProps) {
  const [asrId, setAsrId] = useState('whisper-tiny.en')
  const asr = useLocalModel(asrId)
  const [llmId, setLlmId] = useState('qwen2.5-0.5b')
  const llm = useLocalModel(llmId)
  // Audio and transcripts can be confidential: page state only, never saved.
  const [clip, setClip] = useState<{ name: string; url: string; audio: Float32Array; duration: number } | null>(null)
  const [segs, setSegs] = useState<Segment[] | null>(null)
  const [isSample, setIsSample] = useState(false)
  const [lang, setLang] = useState('')
  const [times, setTimes] = useState(true)
  const [find, setFind] = useState('')
  const [busy, setBusy] = useState('')
  const [err, setErr] = useState('')
  const [rec, setRec] = useState<{ started: number; secs: number } | null>(null)
  const recorder = useRef<MediaRecorder | null>(null)
  const player = useRef<HTMLAudioElement | null>(null)
  const [kind, setKind] = useState<NotesKind>('actions')
  const [notes, setNotes] = useState('')
  const liveNotes = useRef('')
  const [elapsed, setElapsed] = useState<number | null>(null)

  useEffect(() => () => { if (clip) URL.revokeObjectURL(clip.url) }, [clip])
  useEffect(() => {
    if (!rec) return
    const t = setInterval(() => setRec((r) => (r ? { ...r, secs: (Date.now() - r.started) / 1000 } : r)), 250)
    return () => clearInterval(t)
  }, [rec?.started]) // eslint-disable-line react-hooks/exhaustive-deps

  const takeBlob = async (blob: Blob, name: string) => {
    setErr(''); setSegs(null); setNotes(''); setIsSample(false); setBusy('Decoding audio…')
    try {
      const { audio, duration } = await decode16k(await blob.arrayBuffer())
      if (duration > MAX_SECONDS) throw new Error('That’s over an hour. Split it into shorter files: long audio is slow in a browser and can run out of memory.')
      setClip({ name, url: URL.createObjectURL(blob), audio, duration })
    } catch (e) {
      setErr((e as Error).name === 'EncodingError' ? 'This browser can’t decode that file. Try MP3, WAV, M4A, OGG or WebM.' : (e as Error).message)
    }
    setBusy('')
  }

  const startRec = async () => {
    setErr('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true } })
      const r = new MediaRecorder(stream)
      const parts: Blob[] = []
      r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data) }
      r.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setRec(null); void takeBlob(new Blob(parts, { type: r.mimeType }), `Recording ${new Date().toLocaleTimeString()}`) }
      r.start(1000)
      recorder.current = r
      setRec({ started: Date.now(), secs: 0 })
    } catch (e) {
      const n = (e as Error).name
      setErr(n === 'NotAllowedError' ? 'Microphone access was blocked. Allow it in the address bar, or upload a file instead.' : n === 'NotFoundError' ? 'No microphone was found.' : (e as Error).message)
    }
  }
  const stopRec = () => recorder.current?.state === 'recording' && recorder.current.stop()

  const transcribe = async () => {
    if (!clip) return
    setErr(''); setNotes(''); setBusy('Transcribing…')
    const t0 = performance.now()
    try {
      const copy = clip.audio.slice()
      const out = await asr.call<{ text: string; chunks?: AsrChunk[] }>({ type: 'asr', audio: copy, timestamps: true, language: asrId === 'whisper-base' && lang ? lang : undefined }, undefined, [copy.buffer])
      setSegs(segments(out.chunks ?? [{ timestamp: [0, clip.duration], text: out.text }], clip.duration))
      setElapsed(performance.now() - t0)
    } catch (e) { setErr((e as Error).message) }
    setBusy('')
  }

  const writeNotes = async () => {
    if (!segs) return
    setNotes(''); liveNotes.current = ''
    try {
      const r = await llm.call<{ text: string }>({ type: 'generate', messages: notesMessages(toText(segs, false), kind), max_new_tokens: 500, temperature: 0, repetition_penalty: 1.1 }, (t) => { liveNotes.current += t; setNotes(liveNotes.current) })
      setNotes(r.text.trim() || liveNotes.current)
    } catch (e) { setErr((e as Error).message) }
  }

  const duration = clip?.duration ?? (segs ? segs[segs.length - 1]?.end ?? 0 : 0)
  const st = segs ? stats(segs, duration) : null
  const plain = useMemo(() => (segs ? toText(segs, times) : ''), [segs, times])
  const q = find.trim().toLowerCase()
  const seek = (t: number) => { if (player.current) { player.current.currentTime = t; void player.current.play() } }
  const dev = asr.device ?? (asr.gpu ? 'webgpu' : 'wasm')

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setSegs(segments(SAMPLE_CHUNKS, 37.2)); setIsSample(true); setClip(null); setNotes(''); setErr('') }} onClear={() => { setSegs(null); setClip(null); setNotes(''); setErr(''); setFind('') }} />
      <ModelPanel m={asr} choices={ASR} onChoose={setAsrId} />

      <div className="stt-input">
        <label className="stt-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void takeBlob(f, f.name) }}>
          <input type="file" accept="audio/*,video/*" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) void takeBlob(f, f.name); e.target.value = '' }} />
          <strong>Choose or drop an audio or video file</strong>
          <span className="muted">MP3, WAV, M4A, OGG, WebM or MP4. Up to an hour. It stays on this page.</span>
        </label>
        <div className="stt-rec">
          {rec
            ? <button type="button" className="btn stt-recording" onClick={stopRec}>■ Stop recording ({short(rec.secs)})</button>
            : <button type="button" className="btn ghost" onClick={() => void startRec()} disabled={!!busy}>● Record from microphone</button>}
          <span className="muted">Your browser asks first. Recording stays on this device.</span>
        </div>
      </div>
      {busy && <p className="note" role="status">{busy}</p>}
      {err && <p className="st-error" role="alert">{err}</p>}

      {clip && (
        <>
          <div className="stat-row">
            <div className="stat"><span className="stat-label">Audio</span><span className="stat-value stt-name">{clip.name}</span></div>
            <div className="stat"><span className="stat-label">Length</span><span className="stat-value mono">{short(clip.duration)}</span></div>
            <div className="stat"><span className="stat-label">Expect about</span><span className="stat-value mono">{short(estimateSeconds(clip.duration, dev, asrId))}</span></div>
          </div>
          <audio ref={player} src={clip.url} controls className="stt-player" />
          <div className="tool-grid">
            {asrId === 'whisper-base' && <Field label="Language">{(id) => <select id={id} value={lang} onChange={(e) => setLang(e.target.value)}>{LANGUAGES.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>}</Field>}
          </div>
          <div className="btn-row">
            {busy === 'Transcribing…'
              ? <button type="button" className="btn ghost" onClick={asr.cancel}>Cancel (unloads the model)</button>
              : <button type="button" className="btn" disabled={asr.status !== 'ready' || !!busy} onClick={() => void transcribe()}>{segs ? 'Transcribe again' : 'Transcribe'}</button>}
            {asr.status !== 'ready' && <span className="note">Load a Whisper model above first.</span>}
            {elapsed !== null && segs && !isSample && <span className="note">Transcribed in {(elapsed / 1000).toFixed(1)} s.</span>}
          </div>
        </>
      )}

      {segs && st && (
        <>
          {isSample && <p className="note">This is an example transcript, so you can try the exports and notes. Add your own audio to transcribe it.</p>}
          <div className="stat-row">
            <div className="stat"><span className="stat-label">Words</span><span className="stat-value mono">{st.words}</span></div>
            <div className="stat"><span className="stat-label">Segments</span><span className="stat-value mono">{segs.length}</span></div>
            <div className="stat"><span className="stat-label">Speaking rate</span><span className="stat-value mono">{st.wpm} wpm</span></div>
          </div>
          <div className="ss-query"><input aria-label="Find in transcript" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find in transcript…" /></div>
          <ol className="stt-segs">
            {segs.map((s, i) => {
              const hit = q && s.text.toLowerCase().includes(q)
              if (q && !hit) return null
              return (
                <li key={i}>
                  <button type="button" className="linkish mono" onClick={() => seek(s.start)} disabled={!clip} title={clip ? 'Play from here' : undefined}>{short(s.start)}</button>
                  <span>{hit ? s.text.split(new RegExp(`(${find.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i')).map((p, j) => (j % 2 ? <mark key={j}>{p}</mark> : p)) : s.text}</span>
                </li>
              )
            })}
          </ol>
          <Check label="Timestamps in the text version" checked={times} onChange={setTimes} />
          <OutputBox tool={TOOL} label="Transcript" value={plain} filename="transcript.txt" minRows={8} wrap />
          <div className="btn-row">
            <button type="button" className="btn ghost sm" onClick={() => downloadText('transcript.srt', toSrt(segs), 'application/x-subrip')}>Download SRT subtitles</button>
            <button type="button" className="btn ghost sm" onClick={() => downloadText('transcript.vtt', toVtt(segs), 'text/vtt')}>Download WebVTT</button>
          </div>

          <h3>Turn it into notes (optional)</h3>
          <p className="note">A second, small language model writes notes from the transcript, also on your device. It’s a separate download.</p>
          <ModelPanel m={llm} choices={LLM} onChoose={setLlmId} />
          <div className="field"><Segmented label="Notes" value={kind} onChange={setKind} options={(Object.keys(NOTES) as NotesKind[]).map((k) => ({ value: k, label: NOTES[k].label }))} /></div>
          <div className="btn-row">
            {llm.status === 'running'
              ? <button type="button" className="btn ghost" onClick={llm.interrupt}>Stop</button>
              : <button type="button" className="btn" disabled={llm.status !== 'ready'} onClick={() => void writeNotes()}>Write {NOTES[kind].label.toLowerCase()}</button>}
          </div>
          {(notes || llm.status === 'running') && (
            <>
              <div className="le-answer" aria-live="polite">{notes || '…'}{llm.status === 'running' && <span className="le-caret">▍</span>}</div>
              {llm.status !== 'running' && <OutputBox tool={TOOL} label="Notes" value={notes} filename="notes.md" minRows={6} wrap />}
              <p className="note">Check notes against the transcript: small models can miss or invent details.</p>
            </>
          )}
        </>
      )}
      <p className="note">Whisper runs in your browser, so recordings and transcripts never leave this device. Speech recognition gets names, acronyms and accents wrong sometimes; read the transcript before you share it. If it holds personal data, the <Link href="/apps/local-pii-detector">local PII detector</Link> can find and redact names.</p>
    </div>
  )
}
