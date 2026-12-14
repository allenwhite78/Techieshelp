'use client'
/**
 * The engine in the browser: loaded on demand (a dynamic import), the WebAssembly and worker from our own origin,
 * locked down before first use. One engine per page; call loadEngine() again and you get the same one.
 */
import { ENGINE_BASE, LOCKDOWN_SQL, importPath } from './config'
import { plainRow, type SqlEngine } from './engine'

export type LoadProgress = { loaded: number; total: number }
let pending: Promise<SqlEngine> | null = null

export function loadEngine(onProgress?: (p: LoadProgress) => void): Promise<SqlEngine> {
  pending ??= start(onProgress).catch((e) => { pending = null; throw e })
  return pending
}

async function start(onProgress?: (p: LoadProgress) => void): Promise<SqlEngine> {
  const duckdb = await import('@duckdb/duckdb-wasm')
  const worker = new Worker(`${ENGINE_BASE}/duckdb-browser-eh.worker.js`)
  const db = new duckdb.AsyncDuckDB(new duckdb.VoidLogger(), worker)
  await db.instantiate(`${ENGINE_BASE}/duckdb-eh.wasm`, null, (p) => onProgress?.({ loaded: p.bytesLoaded, total: p.bytesTotal }))
  const c = await db.connect()
  for (const s of LOCKDOWN_SQL) await c.query(s)
  return {
    async register(name, data) {
      const p = importPath(name)
      // A copy: the worker takes ownership of the buffer it's given, which would empty the caller's.
      await db.registerFileBuffer(p, data.slice())
      return p
    },
    async unregister(p) { await db.dropFile(p) },
    async exec(sql) { await c.query(sql) },
    async query(sql) { return (await c.query(sql)).toArray().map(plainRow) as never },
    async close() { await c.close(); await db.terminate(); worker.terminate(); pending = null },
  }
}
