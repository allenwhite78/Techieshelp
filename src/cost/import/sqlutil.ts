/** SQL fragments shared by the format mappings. Inputs are always VARCHAR (files are read with all_varchar). */
import { ident } from '../../engines/sql/engine'

/** A header-aware column picker: the first of the candidate columns present in the file, else NULL. */
export function picker(headers: string[]) {
  const byLower = new Map(headers.map((h) => [h.toLowerCase(), h]))
  const has = (c: string) => byLower.has(c.toLowerCase())
  const col = (...cands: string[]) => {
    const found = cands.map((c) => byLower.get(c.toLowerCase())).filter((x): x is string => !!x)
    if (!found.length) return 'NULL::VARCHAR'
    const parts = found.map((f) => `NULLIF(TRIM(${ident(f)}), '')`)
    return parts.length === 1 ? parts[0]! : `COALESCE(${parts.join(', ')})`
  }
  return { has, col }
}

/** Exact money: '1.5E-5', '-0', '' → DECIMAL(38,10) or NULL. */
export const money = (x: string) => `TRY_CAST(${x} AS DECIMAL(38,10))`

/** Every timestamp format the supported exports use, as UTC without a zone. */
export const ts = (x: string) =>
  `COALESCE(TRY_STRPTIME(${x}, '%Y-%m-%dT%H:%M:%SZ'), TRY_STRPTIME(${x}, '%Y-%m-%dT%H:%M:%S.%fZ'), TRY_STRPTIME(${x}, '%Y-%m-%dT%H:%MZ'), TRY_STRPTIME(${x}, '%Y-%m-%dT%H:%M:%S'), TRY_STRPTIME(${x}, '%Y-%m-%d %H:%M:%S'), TRY_STRPTIME(${x}, '%Y-%m-%d'), TRY_STRPTIME(${x}, '%m/%d/%Y'))`

/** Case-insensitive equality on a VARCHAR expression. */
export const is = (x: string, ...vals: string[]) => `LOWER(COALESCE(${x}, '')) IN (${vals.map((v) => `'${v.toLowerCase()}'`).join(', ')})`
