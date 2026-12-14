import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { DUCKDB_VERSION } from '@/engines/sql/config'

/**
 * Serves the pre-gzipped DuckDB engine files (scripts/duckdb-assets.mjs) with the right type and encoding, cached
 * for a year (the path carries the version). Only the two known files, only the current version.
 */
const TYPES: Record<string, string> = { 'duckdb-eh.wasm': 'application/wasm', 'duckdb-browser-eh.worker.js': 'text/javascript; charset=utf-8' }

export async function GET(_req: Request, { params }: { params: Promise<{ version: string; file: string }> }) {
  const { version, file } = await params
  const type = TYPES[file]
  if (!type || version !== DUCKDB_VERSION) return new Response('Not found', { status: 404 })
  try {
    const body = await readFile(join(process.cwd(), 'public/engines/duckdb', version, `${file}.gz`))
    return new Response(new Uint8Array(body), {
      headers: { 'Content-Type': type, 'Content-Encoding': 'gzip', 'Cache-Control': 'public, max-age=31536000, immutable', 'X-Robots-Tag': 'noindex' },
    })
  } catch {
    return new Response('Not found', { status: 404 })
  }
}
