/**
 * The engine in Node, for tests and scripts only (never bundled into the site): the same WebAssembly build and
 * the same lockdown as the browser.
 */
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { LOCKDOWN_SQL, importPath } from './config'
import { plainRow, type SqlEngine } from './engine'

const require = createRequire(import.meta.url)

export async function nodeEngine(): Promise<SqlEngine> {
  const duckdb = require('@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs')
  const dist = dirname(require.resolve('@duckdb/duckdb-wasm/dist/duckdb-node-blocking.cjs'))
  const db = await duckdb.createDuckDB(
    { eh: { mainModule: join(dist, 'duckdb-eh.wasm'), mainWorker: join(dist, 'duckdb-node-eh.worker.cjs') }, mvp: { mainModule: join(dist, 'duckdb-mvp.wasm'), mainWorker: join(dist, 'duckdb-node-mvp.worker.cjs') } },
    new duckdb.VoidLogger(),
    duckdb.NODE_RUNTIME,
  )
  await db.instantiate()
  const c = db.connect()
  for (const s of LOCKDOWN_SQL) c.query(s)
  return {
    async register(name, data) {
      const p = importPath(name)
      db.registerFileBuffer(p, data)
      return p
    },
    async unregister(p) { db.dropFile(p) },
    async exec(sql) { c.query(sql) },
    async query(sql) { return c.query(sql).toArray().map(plainRow) as never },
    async close() { c.close() },
  }
}
