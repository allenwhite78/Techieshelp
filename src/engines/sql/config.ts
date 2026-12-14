/**
 * The shared SQL engine (premium studios handoff §3.1): DuckDB compiled to WebAssembly, run in a Web Worker,
 * served from our own origin and loaded only inside the studios that need it. Reused later by the Data Workbench.
 *
 * Privacy, enforced by the engine itself and locked so no query can undo it:
 * - extensions are never downloaded (no autoinstall or autoload; Parquet is read in JavaScript instead);
 * - it can read only files the reader dropped in, registered under IMPORT_DIR; any other path or URL is refused;
 * - the configuration is locked after start-up.
 */
/** Must match the installed @duckdb/duckdb-wasm (scripts/duckdb-assets.mjs refuses to build otherwise). */
export const DUCKDB_VERSION = '1.33.1-dev57.0'
export const IMPORT_DIR = 'import/'
/** Where the site serves the engine (src/app/engines/duckdb/[version]/[file]/route.ts). */
export const ENGINE_BASE = `/engines/duckdb/${DUCKDB_VERSION}`

export const LOCKDOWN_SQL = [
  'SET autoinstall_known_extensions = false',
  'SET autoload_known_extensions = false',
  `SET allowed_directories = ['${IMPORT_DIR}']`,
  'SET enable_external_access = false',
  'SET lock_configuration = true',
]

/** A file name inside the import folder: letters, digits, dot, dash and underscore only. */
export function importPath(name: string): string {
  const safe = name.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '').slice(0, 120) || 'file'
  return `${IMPORT_DIR}${safe}`
}
