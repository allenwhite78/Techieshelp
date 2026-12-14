import { stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { Readable } from 'node:stream'
import { join } from 'node:path'
import { DUCKDB_VERSION } from '@/engines/sql/config'

/**
 * Serves the DuckDB engine files (scripts/duckdb-assets.mjs) with the right type, streamed, cached for a year (the
 * path carries the version). Only the two known files, only the current version. The server compresses them on
 * the way out like any other response.
 */
const TYPES: Record<string, string> = { 'duckdb-eh.wasm': 'application/wasm', 'duckdb-browser-eh.worker.js': 'text/javascript; charset=utf-8' }

export async function GET(_req: Request, { params }: { params: Promise<{ version: string; file: string }> }) {
  const { version, file } = await params
  const type = TYPES[file]
  if (!type || version !== DUCKDB_VERSION) return new Response('Not found', { status: 404 })
  const path = join(process.cwd(), 'public/engines/duckdb', version, file)
  try {
    const { size } = await stat(path)
    return new Response(Readable.toWeb(createReadStream(path)) as ReadableStream, {
      headers: { 'Content-Type': type, 'Content-Length': String(size), 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Robots-Tag': 'noindex' },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
