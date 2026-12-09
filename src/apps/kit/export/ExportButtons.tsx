'use client'
import { useState } from 'react'
import { track } from '@/lib/track'
import { downloadBlob } from '../download'
import { hasTable, type Tone } from './image'
import { stem } from './md'

export type ExportSpec = {
  /** Word button: on by default for Markdown output. */
  word?: boolean
  /** PowerPoint button: one slide per section. Opt-in for tools whose output suits slides. */
  slides?: boolean
  /** PNG and SVG buttons drawing the tables. `markdown` overrides the box's value (e.g. when it shows CSV). */
  image?: { markdown?: string; tone?: Tone } | boolean
}

const SOURCE = 'Techies Help · techieshelp.com'

/**
 * Word, PowerPoint and image downloads for a tool's Markdown. The libraries load on first click, so
 * pages pay nothing for buttons nobody presses. Everything is built in the browser.
 */
export default function ExportButtons({ tool, markdown, filename, spec }: { tool: string; markdown: string; filename: string; spec: ExportSpec }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState('')
  const base = stem(filename)
  const imageMd = typeof spec.image === 'object' && spec.image.markdown !== undefined ? spec.image.markdown : markdown
  const showImage = Boolean(spec.image) && (!imageMd || hasTable(imageMd))

  const run = (kind: string, fn: () => Promise<void>) => async () => {
    setBusy(kind)
    setError('')
    try {
      await fn()
      track('app_use', { app: tool, action: `export_${kind}` })
    } catch {
      setError(`Couldn't build the ${kind.toUpperCase()} file. Try Download instead.`)
    } finally {
      setBusy(null)
    }
  }
  const save = async (name: string, blob: Blob) => downloadBlob(name, blob)
  const disabled = !markdown || busy !== null
  const imgDisabled = !imageMd || busy !== null

  return (
    <>
      {spec.word !== false && (
        <button type="button" className="copy-btn" disabled={disabled} title="Download as a Word document"
          onClick={run('docx', async () => save(`${base}.docx`, await (await import('./docx')).docxBlob(markdown, { source: SOURCE })))}>
          {busy === 'docx' ? 'Building…' : 'Word'}
        </button>
      )}
      {spec.slides && (
        <button type="button" className="copy-btn" disabled={disabled} title="Download as a PowerPoint deck"
          onClick={run('pptx', async () => save(`${base}.pptx`, await (await import('./pptx')).pptxBlob(markdown, { source: SOURCE })))}>
          {busy === 'pptx' ? 'Building…' : 'PowerPoint'}
        </button>
      )}
      {showImage && (
        <>
          <button type="button" className="copy-btn" disabled={imgDisabled} title="Download the table as a PNG image"
            onClick={run('png', async () => {
              const m = await import('./image')
              const { svg, width, height } = m.tablesToSvg(imageMd, { source: SOURCE, tone: typeof spec.image === 'object' ? spec.image.tone : undefined })
              await save(`${base}.png`, await m.svgToPng(svg, width, height))
            })}>
            {busy === 'png' ? 'Building…' : 'PNG'}
          </button>
          <button type="button" className="copy-btn" disabled={imgDisabled} title="Download the table as an SVG image"
            onClick={run('svg', async () => {
              const m = await import('./image')
              const { svg } = m.tablesToSvg(imageMd, { source: SOURCE, tone: typeof spec.image === 'object' ? spec.image.tone : undefined })
              await save(`${base}.svg`, new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }))
            })}>
            SVG
          </button>
        </>
      )}
      {error && <span className="output-error" role="alert">{error}</span>}
    </>
  )
}
