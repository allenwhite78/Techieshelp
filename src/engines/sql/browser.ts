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
    async query(sql) {
      const t = await c.query(sql)
      // DECIMAL columns (ROUND(SUM(x), 2), typed-in literals) arrive as Arrow big numbers without their scale; turn
      // them into ordinary numbers so callers, the SQL console and CSV exports see 1107.13, not "110713".
      const dec = t.schema.fields.filter((f) => f.typeId === 7).map((f) => [f.name, (f.type as { scale: number }).scale] as const)
      return t.toArray().map((r) => {
        const o = plainRow(r)
        for (const [n, scale] of dec) if (o[n] !== null && o[n] !== undefined) o[n] = decimalNumber(String(o[n]), scale)
        return o
      }) as never
    },
    async close() { await c.close(); await db.terminate(); worker.terminate(); pending = null },
  }
}

/** An Arrow decimal's unscaled digits ("-110713") and its scale (2) → -1107.13. */
export function decimalNumber(digits: string, scale: number): number {
  if (!scale) return Number(digits)
  const neg = digits.startsWith('-')
  const d = (neg ? digits.slice(1) : digits).padStart(scale + 1, '0')
  return Number(`${neg ? '-' : ''}${d.slice(0, -scale)}.${d.slice(-scale)}`)
}
