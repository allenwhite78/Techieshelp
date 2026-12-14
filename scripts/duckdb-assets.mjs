// Copies the DuckDB WebAssembly engine into public/engines/duckdb/<version>/ so the site serves it from its own
// origin (premium studios handoff §3.1: never from a CDN). Run before `next build` and `next dev`.
// Only the "eh" build ships: every browser we support has WebAssembly exceptions.
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const pkgDir = 'node_modules/@duckdb/duckdb-wasm'
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
const pinned = /DUCKDB_VERSION = '([^']+)'/.exec(readFileSync('src/engines/sql/config.ts', 'utf8'))?.[1]
if (pinned !== version) { console.error(`DuckDB ${version} is installed but src/engines/sql/config.ts pins ${pinned}: update DUCKDB_VERSION.`); process.exit(1) }
const root = 'public/engines/duckdb'
const out = join(root, version)
const FILES = ['duckdb-eh.wasm', 'duckdb-browser-eh.worker.js']
if (FILES.every((f) => existsSync(join(out, f)))) process.exit(0)
if (existsSync(root)) for (const d of readdirSync(root)) if (d !== version) rmSync(join(root, d), { recursive: true, force: true })
mkdirSync(out, { recursive: true })
// Served uncompressed: the server compresses on the way out (Next.js strips a route's own Content-Encoding), and
// browsers cache the files for a year by version.
for (const f of FILES) copyFileSync(join(pkgDir, 'dist', f), join(out, f))
console.log(`DuckDB ${version} engine copied to ${out}`)
