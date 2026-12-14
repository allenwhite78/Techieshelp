/**
 * One small interface over DuckDB for the studios, the same in the browser (a Web Worker) and in Node (tests).
 * Rows come back as plain objects: BIGINT becomes a number when it fits, and money should be selected as VARCHAR
 * (exact) or DOUBLE (charts) in the SQL itself, never left as an Arrow decimal.
 */

export type Row = Record<string, unknown>

export interface SqlEngine {
  /** Put a file the reader dropped in into the import folder; returns the path to use in SQL. */
  register(name: string, data: Uint8Array): Promise<string>
  /** Remove a registered file (its tables stay). */
  unregister(path: string): Promise<void>
  /** Run statements that return nothing. */
  exec(sql: string): Promise<void>
  /** Run a query and return plain rows. */
  query<T extends Row = Row>(sql: string): Promise<T[]>
  close(): Promise<void>
}

/** Arrow row → plain object. */
export function plainRow(r: { toJSON(): Row }): Row {
  const o = r.toJSON()
  for (const k of Object.keys(o)) {
    const v = o[k]
    if (typeof v === 'bigint') o[k] = v <= BigInt(Number.MAX_SAFE_INTEGER) && v >= BigInt(Number.MIN_SAFE_INTEGER) ? Number(v) : v.toString()
  }
  return o
}

/** A SQL string literal. */
export const lit = (s: string) => `'${s.replace(/'/g, "''")}'`
/** A SQL identifier. */
export const ident = (s: string) => `"${s.replace(/"/g, '""')}"`
