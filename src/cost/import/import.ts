/**
 * Import one dropped-in file into the project's `costs` table and reconcile it (premium studios handoff
 * amendment C): the studio's total for the file must equal the file's own total to the penny, and anything we
 * couldn't place on the timeline is counted and shown, never dropped silently.
 */
import { ident, lit, type SqlEngine } from '../../engines/sql/engine'
import { COSTS_TABLE, COST_COLUMNS, type CostFormat } from '../model'
import { detectFormat } from './detect'
import { mapping } from './mappings'
import { isParquet, parquetObjects, parquetToCsv } from './parquet'
import { googleJsonToCsv, googleRowsToCsv, looksLikeGoogle, looksLikeJson } from './google'

export type Reconciliation = {
  /** The file's own total of the column the provider invoices on (amortized total for Azure's amortized file). */
  fileTotal: string
  /** The same total from the studio's table. Equal to fileTotal, or the import is refused. */
  importedTotal: string
  currency: string | null
  rows: number
  /** Rows whose cost couldn't be read as a number (their value is unknown). */
  unreadableCostRows: number
  /** Rows with a cost but no date we could read: kept, counted in totals, but missing from charts by day. */
  undatedRows: number
  undatedValue: string
  /** Notes the reader should see, e.g. an Azure file whose other dataset is missing. */
  notes: string[]
}

export type ImportResult =
  | { ok: true; format: CostFormat; version?: string; reconciliation: Reconciliation; periods: string[] }
  | { ok: false; error: string }

export async function ensureCostsTable(e: SqlEngine) {
  await e.exec(`CREATE TABLE IF NOT EXISTS ${COSTS_TABLE} (${COST_COLUMNS.map(([c, t]) => `${ident(c)} ${t}`).join(', ')})`)
}

/** Read the column names, as the file has them. */
async function headersOf(e: SqlEngine, source: string): Promise<string[]> {
  const rows = await e.query<{ column_name: string }>(`DESCRIBE SELECT * FROM ${source}`)
  return rows.map((r) => r.column_name)
}

const csvSource = (path: string) => `read_csv(${lit(path)}, all_varchar = true, header = true, sample_size = -1, ignore_errors = false)`

/**
 * Import a file. `fileId` must be unique in the project (it tags every row). `azureDataset` overrides the guess of
 * actual vs amortized when the reader has said which it is.
 */
export async function importFile(e: SqlEngine, fileId: string, bytes: Uint8Array, opts: { azureDataset?: 'actual' | 'amortized' } = {}): Promise<ImportResult> {
  let data = bytes
  if (isParquet(bytes)) {
    try {
      const rows = await parquetObjects(bytes)
      data = rows.length && looksLikeGoogle(rows[0]) ? googleRowsToCsv(rows) : await parquetToCsv(bytes, rows)
    } catch { return { ok: false, error: 'This Parquet file couldn’t be read. Check it opens in another tool, or export CSV instead.' } }
  } else {
    // Newline-delimited JSON (gzipped or not): Google Cloud's billing export from BigQuery.
    const plain = isGzip(bytes) ? await gunzip(bytes).catch(() => null) : bytes
    if (plain && looksLikeJson(plain)) {
      const csv = googleJsonToCsv(new TextDecoder().decode(plain))
      if (!csv) return { ok: false, error: 'This JSON file isn’t a Google Cloud billing export. Supported JSON is BigQuery’s newline-delimited export of the billing export table.' }
      data = csv
    }
  }
  const path = await e.register(`${fileId}.csv${isGzip(data) ? '.gz' : ''}`, data)
  try {
    const source = csvSource(path)
    let headers: string[]
    try { headers = await headersOf(e, source) } catch { return { ok: false, error: 'This file couldn’t be read as CSV. Supported files are CSV, CSV.gz and Parquet.' } }
    const d = detectFormat(headers)
    if ('unsupported' in d) return { ok: false, error: d.unsupported }
    let format: CostFormat
    if (d.format === 'azure') format = opts.azureDataset ? (`azure-${opts.azureDataset}` as CostFormat) : await guessAzureDataset(e, source, headers)
    else format = d.format
    await ensureCostsTable(e)
    const m = mapping({ headers, source, sourceName: fileId, format })
    await e.exec(`INSERT INTO ${COSTS_TABLE} ${m.select}`)
    const [raw] = await e.query<{ total: string | null; rows: number; unreadable: number }>(
      `SELECT SUM(c)::VARCHAR AS total, COUNT(*)::INTEGER AS rows, COUNT(*) FILTER (WHERE c IS NULL AND v IS NOT NULL)::INTEGER AS unreadable
       FROM (SELECT ${m.rawCost} AS c, ${rawText(m.rawCost)} AS v FROM ${source})`,
    )
    const [mine] = await e.query<{ total: string | null; undated: number; undatedValue: string | null; currency: string | null; currencies: number }>(
      `SELECT SUM(${m.reconcileWith})::VARCHAR AS total, COUNT(*) FILTER (WHERE ChargePeriodStart IS NULL)::INTEGER AS undated,
         COALESCE(SUM(${m.reconcileWith}) FILTER (WHERE ChargePeriodStart IS NULL), 0)::VARCHAR AS undatedValue,
         MIN(BillingCurrency) AS currency, COUNT(DISTINCT BillingCurrency)::INTEGER AS currencies
       FROM ${COSTS_TABLE} WHERE x_SourceFile = ${lit(fileId)}`,
    )
    const fileTotal = raw?.total ?? '0'
    const importedTotal = mine?.total ?? '0'
    if (fileTotal !== importedTotal) {
      await removeFile(e, fileId)
      return { ok: false, error: `The total didn’t reconcile (file ${fileTotal}, imported ${importedTotal}), so nothing was imported. Please report this file’s format to us; no data is sent anywhere.` }
    }
    const notes: string[] = []
    if ((mine?.currencies ?? 0) > 1) notes.push('This file has more than one billing currency. Totals are shown per currency.')
    if (format === 'azure-actual') notes.push('Azure actual cost: reservation and savings plan purchases aren’t spread over their term. Add the amortized cost file for the same month to see amortized cost.')
    if (format === 'azure-amortized') notes.push('Azure amortized cost: the invoiced (billed) total needs the actual cost file for the same month, which adds reservation and savings plan purchases.')
    if (format.startsWith('azure')) await combineAzure(e)
    const periods = (await e.query<{ p: string }>(`SELECT DISTINCT strftime(COALESCE(BillingPeriodStart, ChargePeriodStart), '%Y-%m') AS p FROM ${COSTS_TABLE} WHERE x_SourceFile = ${lit(fileId)} AND p IS NOT NULL ORDER BY p`)).map((r) => r.p)
    return {
      ok: true, format, version: d.version, periods,
      reconciliation: { fileTotal, importedTotal, currency: mine?.currency ?? null, rows: raw?.rows ?? 0, unreadableCostRows: raw?.unreadable ?? 0, undatedRows: mine?.undated ?? 0, undatedValue: mine?.undatedValue ?? '0', notes },
    }
  } finally {
    await e.unregister(path)
  }
}

/** The raw text behind a money expression (TRY_CAST(x AS ...)) to tell blanks from unreadable values. */
const rawText = (moneyExpr: string) => moneyExpr.replace(/^TRY_CAST\((.*) AS DECIMAL\(38,10\)\)$/s, '$1')

const isGzip = (b: Uint8Array) => b.length > 2 && b[0] === 0x1f && b[1] === 0x8b

/** Gzip with the browser's (and Node's) own DecompressionStream. */
async function gunzip(b: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([b as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

export async function removeFile(e: SqlEngine, fileId: string) {
  await ensureCostsTable(e)
  await e.exec(`DELETE FROM ${COSTS_TABLE} WHERE x_SourceFile = ${lit(fileId)}`)
}

/**
 * Actual or amortized? Only the amortized dataset has unused reservation or savings plan rows and costs on
 * reservation-covered usage; only the actual dataset has reservation and savings plan purchases. With no
 * reservations or savings plans the two are identical, so "actual" is right either way.
 */
async function guessAzureDataset(e: SqlEngine, source: string, headers: string[]): Promise<CostFormat> {
  const lower = new Set(headers.map((h) => h.toLowerCase()))
  if (!lower.has('pricingmodel')) return 'azure-actual'
  const costCol = ['CostInBillingCurrency', 'Cost', 'PreTaxCost'].find((c) => lower.has(c.toLowerCase()))!
  const real = headers.find((h) => h.toLowerCase() === costCol.toLowerCase())!
  const ct = headers.find((h) => h.toLowerCase() === 'chargetype')!
  const pm = headers.find((h) => h.toLowerCase() === 'pricingmodel')!
  const [r] = await e.query<{ unused: number; coveredCost: number; purchases: number }>(
    `SELECT COUNT(*) FILTER (WHERE LOWER(${ident(ct)}) IN ('unusedreservation', 'unusedsavingsplan'))::INTEGER AS unused,
       COUNT(*) FILTER (WHERE LOWER(${ident(ct)}) = 'usage' AND LOWER(${ident(pm)}) IN ('reservation', 'savingsplan') AND TRY_CAST(${ident(real)} AS DECIMAL(38,10)) <> 0)::INTEGER AS coveredCost,
       COUNT(*) FILTER (WHERE LOWER(${ident(ct)}) IN ('purchase', 'refund') AND LOWER(${ident(pm)}) IN ('reservation', 'savingsplan'))::INTEGER AS purchases
     FROM ${source}`,
  )
  if ((r?.unused ?? 0) > 0 || (r?.coveredCost ?? 0) > 0) return 'azure-amortized'
  return 'azure-actual'
}

/**
 * Microsoft's rule for combining the two Azure datasets: keep all amortized rows; from the actual rows keep only
 * reservation and savings plan purchases and refunds. Applied per billing account and billing period, only where
 * both datasets are present. Rows set aside are kept in `costs_set_aside` so a removed file can bring them back.
 */
export async function combineAzure(e: SqlEngine) {
  await e.exec(`CREATE TABLE IF NOT EXISTS costs_set_aside AS SELECT * FROM ${COSTS_TABLE} WHERE false`)
  // Bring back everything set aside, then set aside again: the outcome depends only on the files present.
  await e.exec(`INSERT INTO ${COSTS_TABLE} SELECT * FROM costs_set_aside`)
  await e.exec('DELETE FROM costs_set_aside')
  const where = `x_SourceFormat = 'azure-actual'
    AND EXISTS (SELECT 1 FROM ${COSTS_TABLE} a WHERE a.x_SourceFormat = 'azure-amortized' AND a.BillingAccountId IS NOT DISTINCT FROM ${COSTS_TABLE}.BillingAccountId AND a.BillingPeriodStart IS NOT DISTINCT FROM ${COSTS_TABLE}.BillingPeriodStart)
    AND NOT (x_ChargeKind IN ('purchase', 'refund') AND CommitmentDiscountType IS NOT NULL)`
  await e.exec(`INSERT INTO costs_set_aside SELECT * FROM ${COSTS_TABLE} WHERE ${where}`)
  await e.exec(`DELETE FROM ${COSTS_TABLE} WHERE ${where}`)
}
