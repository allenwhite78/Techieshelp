// Copies the DuckDB WebAssembly engine into public/engines/duckdb/<version>/, gzipped, so the site serves it from
// its own origin (premium studios handoff §3.1: never from a CDN). Run before `next build` and `next dev`.
// Only the "eh" build ships: every browser we support has WebAssembly exceptions.
import { createReadStream, createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { pipeline } from 'node:stream/promises'
import { createGzip, constants } from 'node:zlib'

const pkgDir = 'node_modules/@duckdb/duckdb-wasm'
const { version } = JSON.parse(readFileSync(join(pkgDir, 'package.json'), 'utf8'))
const pinned = /DUCKDB_VERSION = '([^']+)'/.exec(readFileSync('src/engines/sql/config.ts', 'utf8'))?.[1]
if (pinned !== version) { console.error(`DuckDB ${version} is installed but src/engines/sql/config.ts pins ${pinned}: update DUCKDB_VERSION.`); process.exit(1) }
const root = 'public/engines/duckdb'
const out = join(root, version)
const FILES = ['duckdb-eh.wasm', 'duckdb-browser-eh.worker.js']
if (FILES.every((f) => existsSync(join(out, `${f}.gz`)))) process.exit(0)
if (existsSync(root)) for (const d of readdirSync(root)) if (d !== version) rmSync(join(root, d), { recursive: true, force: true })
mkdirSync(out, { recursive: true })
for (const f of FILES) await pipeline(createReadStream(join(pkgDir, 'dist', f)), createGzip({ level: constants.Z_BEST_COMPRESSION }), createWriteStream(join(out, `${f}.gz`)))
console.log(`DuckDB ${version} engine copied to ${out}`)
