/**
 * Data retention planner. A catalogue of common UK record types with statutory
 * minimums or common practice, turned into a retention schedule, deletion and
 * anonymisation SQL, and S3 / Azure Blob lifecycle rules.
 * Periods last checked December 2026. Not legal advice.
 */
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'December 2026'

/** Where the statutory periods come from (checked December 2026). */
export const SOURCES: Source[] = [
  { label: 'PAYE records: Income Tax (PAYE) Regulations 2003, reg 97 (3 years after the tax year)', url: 'https://www.legislation.gov.uk/uksi/2003/2682/regulation/97' },
  { label: 'National Minimum Wage records: 6 years (HMRC NMWM12040)', url: 'https://www.gov.uk/hmrc-internal-manuals/national-minimum-wage-manual/nmwm12040' },
  { label: 'Annual leave and holiday pay records: 6 years from 6 April 2026 (Acas)', url: 'https://www.acas.org.uk/checking-holiday-entitlement/keeping-records' },
  { label: 'Working time records: Working Time Regulations 1998, reg 9 (2 years)', url: 'https://www.legislation.gov.uk/uksi/1998/1833/regulation/9' },
  { label: 'Employment tribunal time limits: 6 months from 1 October 2026 (Acas)', url: 'https://www.acas.org.uk/employment-rights-act-2025' },
  { label: 'Company accounting records: 6 years for HMRC (GOV.UK)', url: 'https://www.gov.uk/running-a-limited-company/company-and-accounting-records' },
  { label: 'Companies Act 2006, s.388 (3 years private, 6 years public)', url: 'https://www.legislation.gov.uk/ukpga/2006/46/section/388' },
  { label: 'Customer due diligence: Money Laundering Regulations 2017, reg 40 (5 years)', url: 'https://www.legislation.gov.uk/uksi/2017/692/regulation/40' },
  { label: 'RIDDOR records: RIDDOR 2013, reg 12 (3 years)', url: 'https://www.legislation.gov.uk/uksi/2013/1471/regulation/12' },
  { label: 'COSHH health records: 40 years (HSE)', url: 'https://www.hse.gov.uk/health-surveillance/record-keeping.htm' },
]

export type Basis = 'statutory' | 'practice' | 'guidance'
export type Trigger = 'created' | 'event' | 'taxyear'
export type Action = 'delete' | 'anonymise' | 'archive' | 'review'

export type Category = {
  id: string; area: string; label: string; months: number; trigger: Trigger; triggerText: string
  basis: Basis; source: string; note?: string; personal: boolean; action: Action
}

export const CATEGORIES: Category[] = [
  // HR
  { id: 'payroll', area: 'HR and payroll', label: 'PAYE and payroll records', months: 36, trigger: 'taxyear', triggerText: 'from the end of the tax year', basis: 'statutory', source: 'Income Tax (PAYE) Regulations 2003, reg 97', note: 'Many organisations keep 6 years to match the limitation period and other tax records.', personal: true, action: 'delete' },
  { id: 'nmw', area: 'HR and payroll', label: 'National Minimum Wage records', months: 72, trigger: 'created', triggerText: 'after the pay reference period', basis: 'statutory', source: 'National Minimum Wage Regulations 2015, reg 59 (6 years since April 2021)', personal: true, action: 'delete' },
  { id: 'holiday', area: 'HR and payroll', label: 'Annual leave and holiday pay records', months: 72, trigger: 'created', triggerText: 'from the date made', basis: 'statutory', source: 'Working Time Regulations 1998, reg 16B, added by the Employment Rights Act 2025, s.35 (from 6 April 2026)', note: 'New duty: records must show leave was offered, taken and paid correctly.', personal: true, action: 'delete' },
  { id: 'working-time', area: 'HR and payroll', label: 'Working time records (hours, opt-outs)', months: 24, trigger: 'created', triggerText: 'from the date made', basis: 'statutory', source: 'Working Time Regulations 1998, reg 9', note: 'Many keep 6 years after employment ends because of claims.', personal: true, action: 'delete' },
  { id: 'pension', area: 'HR and payroll', label: 'Auto-enrolment pension records', months: 72, trigger: 'created', triggerText: 'from the date made (opt-out notices 4 years)', basis: 'statutory', source: 'Employers’ Duties (Registration and Compliance) Regulations 2010', personal: true, action: 'delete' },
  { id: 'right-to-work', area: 'HR and payroll', label: 'Right to work check copies', months: 24, trigger: 'event', triggerText: 'after employment ends', basis: 'guidance', source: 'Home Office employer’s guide to right to work checks', personal: true, action: 'delete' },
  { id: 'personnel', area: 'HR and payroll', label: 'Personnel files, contracts and training', months: 72, trigger: 'event', triggerText: 'after employment ends', basis: 'practice', source: 'Limitation Act 1980 (6 years for contract claims; 5 in Scotland)', personal: true, action: 'delete' },
  { id: 'candidates', area: 'HR and payroll', label: 'Unsuccessful job applicants', months: 12, trigger: 'event', triggerText: 'after the hiring decision', basis: 'practice', source: 'Equality Act 2010 claim time limits; ICO employment practices guidance', note: 'The tribunal time limit rose from 3 to 6 months on 1 October 2026 (Employment Rights Act 2025), so 6 months is no longer enough margin.', personal: true, action: 'delete' },
  { id: 'dbs', area: 'HR and payroll', label: 'DBS certificate information', months: 6, trigger: 'event', triggerText: 'after the recruitment decision', basis: 'guidance', source: 'DBS code of practice', note: 'Keep the outcome and reference number, not the certificate.', personal: true, action: 'delete' },
  { id: 'references', area: 'HR and payroll', label: 'References given', months: 12, trigger: 'created', triggerText: 'after the reference is given', basis: 'practice', source: 'Defamation claim time limit (1 year)', personal: true, action: 'delete' },
  // Finance
  { id: 'accounts-private', area: 'Finance', label: 'Accounting records (private company)', months: 72, trigger: 'event', triggerText: 'from the end of the accounting period', basis: 'statutory', source: 'Companies Act 2006, s.388 (3 years) and HMRC corporation tax (6 years)', note: 'Companies Act says 3 years for a private company, but HMRC needs 6, so 6 is the working minimum.', personal: false, action: 'archive' },
  { id: 'vat', area: 'Finance', label: 'VAT records and invoices', months: 72, trigger: 'created', triggerText: 'from the date of the record', basis: 'statutory', source: 'VAT Act 1994, Sch 11 para 6; VAT Notice 700/21', personal: false, action: 'archive' },
  { id: 'aml', area: 'Finance', label: 'Customer due diligence (anti-money laundering)', months: 60, trigger: 'event', triggerText: 'after the business relationship ends', basis: 'statutory', source: 'Money Laundering Regulations 2017, reg 40', note: 'Delete after 5 years unless another law requires longer or the person consents.', personal: true, action: 'delete' },
  { id: 'contracts', area: 'Finance', label: 'Customer and supplier contracts', months: 72, trigger: 'event', triggerText: 'after the contract ends', basis: 'practice', source: 'Limitation Act 1980 (6 years; 12 for deeds)', personal: false, action: 'archive' },
  // Customers and marketing
  { id: 'customer-account', area: 'Customers', label: 'Customer accounts and order history', months: 72, trigger: 'event', triggerText: 'after the last order or account closure', basis: 'practice', source: 'Limitation Act 1980; UK GDPR storage limitation', note: 'Keep the financial record, anonymise the person once you no longer need to contact them.', personal: true, action: 'anonymise' },
  { id: 'marketing', area: 'Customers', label: 'Marketing contacts and consent records', months: 24, trigger: 'event', triggerText: 'after last engagement', basis: 'practice', source: 'UK GDPR storage limitation; PECR', note: 'Keep proof of consent while you rely on it. Keep a suppression list of people who opted out indefinitely, with only what you need to suppress them.', personal: true, action: 'delete' },
  { id: 'complaints', area: 'Customers', label: 'Complaints and support tickets', months: 36, trigger: 'event', triggerText: 'after the case is closed', basis: 'practice', source: 'Common practice; FCA-regulated firms keep complaint records 3 years (DISP 1.9)', personal: true, action: 'anonymise' },
  { id: 'calls', area: 'Customers', label: 'Call recordings (non-regulated)', months: 6, trigger: 'created', triggerText: 'from the call', basis: 'practice', source: 'UK GDPR storage limitation', note: 'FCA-regulated investment calls must be kept 5 years (SYSC 10A).', personal: true, action: 'delete' },
  // Security and IT
  { id: 'cctv', area: 'Security and IT', label: 'CCTV footage', months: 1, trigger: 'created', triggerText: 'from recording', basis: 'guidance', source: 'ICO video surveillance guidance (keep only as long as needed; 30 days is typical)', personal: true, action: 'delete' },
  { id: 'access-logs', area: 'Security and IT', label: 'Security and access logs', months: 12, trigger: 'created', triggerText: 'from the event', basis: 'practice', source: 'NCSC logging guidance suggests 6 to 12 months or more for investigations', personal: true, action: 'delete' },
  { id: 'web-analytics', area: 'Security and IT', label: 'Website analytics (identifiable)', months: 14, trigger: 'created', triggerText: 'from collection', basis: 'practice', source: 'UK GDPR storage limitation; GA4 allows 2 or 14 months', personal: true, action: 'delete' },
  { id: 'backups', area: 'Security and IT', label: 'Backups', months: 3, trigger: 'created', triggerText: 'from the backup', basis: 'practice', source: 'UK GDPR storage limitation; ICO guidance on erasure and backups', note: 'Deleted records live on in backups until they expire; say so in your privacy notice.', personal: true, action: 'delete' },
  { id: 'app-logs', area: 'Security and IT', label: 'Application logs with personal data', months: 3, trigger: 'created', triggerText: 'from the event', basis: 'practice', source: 'UK GDPR data minimisation', personal: true, action: 'delete' },
  // Health and safety
  { id: 'accidents', area: 'Health and safety', label: 'Accident book and RIDDOR reports', months: 36, trigger: 'created', triggerText: 'from the date of the entry', basis: 'statutory', source: 'RIDDOR 2013, reg 12; Social Security (Claims and Payments) Regulations 1979', note: 'Accidents involving children: keep until they turn 21.', personal: true, action: 'delete' },
  { id: 'coshh', area: 'Health and safety', label: 'COSHH exposure monitoring and health surveillance', months: 480, trigger: 'created', triggerText: 'from the date of the last entry', basis: 'statutory', source: 'COSHH Regulations 2002, regs 10 and 11 (40 years)', personal: true, action: 'archive' },
  // Custom
  { id: 'custom', area: 'Other', label: 'Other (set your own period)', months: 24, trigger: 'created', triggerText: 'from creation', basis: 'practice', source: 'Your own justification', personal: true, action: 'delete' },
]
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<string, Category>

export type Dataset = {
  name: string; category: string; location: string; dateColumn: string
  months: number // 0 = use the category default
  action: Action; personalColumns: string; reason: string
}
export type Dialect = 'postgres' | 'snowflake' | 'sqlserver' | 'bigquery'
export const DIALECTS: Record<Dialect, string> = { postgres: 'PostgreSQL', snowflake: 'Snowflake', sqlserver: 'SQL Server', bigquery: 'BigQuery' }
export type Plan = { org: string; owner: string; dialect: Dialect; graceDays: number; scotland: boolean; datasets: Dataset[] }

export const EMPTY: Plan = { org: '', owner: '', dialect: 'postgres', graceDays: 30, scotland: false, datasets: [] }

export const SAMPLE: Plan = {
  org: 'Contoso Ltd', owner: 'Data Protection Lead', dialect: 'postgres', graceDays: 30, scotland: false,
  datasets: [
    { name: 'Payroll history', category: 'payroll', location: 'hr.payroll_runs', dateColumn: 'pay_date', months: 72, action: 'delete', personalColumns: '', reason: 'Kept 6 years to match tax records' },
    { name: 'Leavers’ HR files', category: 'personnel', location: 'hr.employees', dateColumn: 'left_on', months: 0, action: 'delete', personalColumns: '', reason: '' },
    { name: 'Holiday bookings', category: 'holiday', location: 'hr.leave_requests', dateColumn: 'created_at', months: 36, action: 'delete', personalColumns: '', reason: '' },
    { name: 'Applicants', category: 'candidates', location: 'recruit.applications', dateColumn: 'decision_at', months: 0, action: 'delete', personalColumns: '', reason: '' },
    { name: 'Customers', category: 'customer-account', location: 'sales.customers', dateColumn: 'last_order_at', months: 0, action: 'anonymise', personalColumns: 'first_name, last_name, email, phone, address_line1, postcode', reason: '' },
    { name: 'Web events', category: 'web-analytics', location: 's3://contoso-datalake/raw/web-events/', dateColumn: '', months: 0, action: 'delete', personalColumns: '', reason: '' },
    { name: 'CCTV exports', category: 'cctv', location: 'https://contosocctv.blob.core.windows.net/exports/', dateColumn: '', months: 0, action: 'delete', personalColumns: '', reason: '' },
    { name: 'Support tickets', category: 'complaints', location: 'support.tickets', dateColumn: 'closed_at', months: 0, action: 'anonymise', personalColumns: 'requester_name, requester_email, body', reason: '' },
  ],
}

export const blankDataset = (): Dataset => ({ name: 'New dataset', category: 'custom', location: '', dateColumn: 'created_at', months: 0, action: 'delete', personalColumns: '', reason: '' })

export function periodOf(d: Dataset): number { return d.months > 0 ? d.months : CAT[d.category]?.months ?? 24 }
export function human(months: number): string {
  if (months % 12 === 0) { const y = months / 12; return `${y} year${y === 1 ? '' : 's'}` }
  return `${months} month${months === 1 ? '' : 's'}`
}

export type Where = 'table' | 's3' | 'azure' | 'other'
export function where(loc: string): Where {
  const l = loc.trim()
  if (/^s3a?:\/\//i.test(l)) return 's3'
  if (/^https:\/\/[a-z0-9]+\.blob\.core\.windows\.net\//i.test(l) || /^abfss?:\/\//i.test(l) || /^az:\/\//i.test(l)) return 'azure'
  if (/^[\w$]+(\.[\w$]+){0,2}$/.test(l)) return 'table'
  return 'other'
}

// ---------- Schedule ----------

export type Row = { dataset: Dataset; cat: Category; months: number; where: Where; trigger: string; action: Action; basis: Basis; source: string; minMonths: number | null }

export function schedule(p: Plan): Row[] {
  return p.datasets.map((d) => {
    const cat = CAT[d.category] ?? CAT.custom
    return { dataset: d, cat, months: periodOf(d), where: where(d.location), trigger: cat.triggerText, action: d.action, basis: cat.basis, source: cat.source, minMonths: cat.basis === 'statutory' ? cat.months : null }
  })
}

const csvq = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)
export function csv(p: Plan): string {
  const head = ['Dataset', 'Record type', 'Location', 'Keep for', 'Starting', 'Then', 'Basis', 'Source', 'Reason for a different period']
  return [head, ...schedule(p).map((r) => [r.dataset.name, r.cat.label, r.dataset.location, human(r.months), r.trigger, r.action, r.basis, r.source, r.dataset.reason])].map((x) => x.map(csvq).join(',')).join('\n') + '\n'
}

export function markdown(p: Plan): string {
  const rows = schedule(p)
  const L = [`# Data retention schedule${p.org ? `: ${p.org}` : ''}`, '', `Owner: ${p.owner || 'not set'} · Periods checked ${LAST_CHECKED} · Review yearly`, '',
    '| Dataset | Record type | Keep for | Starting | Then | Basis |', '|---|---|---|---|---|---|',
    ...rows.map((r) => `| ${r.dataset.name} | ${r.cat.label} | ${human(r.months)} | ${r.trigger} | ${r.action} | ${r.basis} |`), '', '## Sources and notes', '']
  for (const r of rows) L.push(`- **${r.dataset.name}**: ${r.source}.${r.cat.note ? ` ${r.cat.note}` : ''}${r.dataset.reason ? ` Reason for this period: ${r.dataset.reason}.` : ''}`)
  L.push('', '## How deletion happens', '', `- Database tables: a scheduled job runs the deletion and anonymisation SQL monthly, after a ${p.graceDays}-day grace period.`, '- Object storage: lifecycle rules expire files automatically.', '- Backups expire on their own cycle; restored data is re-purged before use.', '- Legal holds pause deletion for the records concerned until the hold is lifted.', '')
  return L.join('\n')
}

// ---------- SQL ----------

function cutoff(d: Dialect, months: number, grace: number): string {
  switch (d) {
    case 'postgres': return `CURRENT_DATE - INTERVAL '${months} months${grace ? ` ${grace} days` : ''}'`
    case 'snowflake': return grace ? `DATEADD(day, -${grace}, DATEADD(month, -${months}, CURRENT_DATE()))` : `DATEADD(month, -${months}, CURRENT_DATE())`
    case 'sqlserver': return grace ? `DATEADD(day, -${grace}, DATEADD(month, -${months}, CAST(GETDATE() AS date)))` : `DATEADD(month, -${months}, CAST(GETDATE() AS date))`
    case 'bigquery': return grace ? `DATE_SUB(DATE_SUB(CURRENT_DATE(), INTERVAL ${months} MONTH), INTERVAL ${grace} DAY)` : `DATE_SUB(CURRENT_DATE(), INTERVAL ${months} MONTH)`
  }
}

export const cols = (s: string) => s.split(/[,\s]+/).map((x) => x.trim()).filter((x) => /^[A-Za-z_][\w]*$/.test(x))

export function sql(p: Plan): string {
  const L: string[] = [`-- Retention jobs (${DIALECTS[p.dialect]}). Generated ${LAST_CHECKED}; review before running.`, '-- Run a SELECT COUNT(*) with the same WHERE first, and check legal holds.', '']
  const grace = Math.max(0, Math.round(p.graceDays))
  for (const r of schedule(p)) {
    if (r.where !== 'table') continue
    const d = r.dataset
    const col = d.dateColumn.trim() || 'created_at'
    const extra = r.cat.trigger === 'taxyear' ? 12 : 0
    // BigQuery won't compare a TIMESTAMP column with a DATE, so the column is cast there.
    const where = `${p.dialect === 'bigquery' ? `CAST(${col} AS DATE)` : col} < ${cutoff(p.dialect, r.months + extra, grace)}`
    L.push(`-- ${d.name}: ${r.cat.label}, ${human(r.months)} ${r.trigger}${extra ? ' (plus up to a year to reach the end of the tax year)' : ''}${grace ? `, plus ${p.graceDays} days’ grace` : ''}`)
    // SQL Server stores true and false as a bit: 1 or 0.
    const hold = p.dialect === 'sqlserver' ? ' AND COALESCE(legal_hold, 0) = 0' : ' AND COALESCE(legal_hold, FALSE) = FALSE'
    const holdNote = '-- Assumes a legal_hold true/false column; remove that condition if you track holds elsewhere.'
    if (d.action === 'anonymise') {
      const pc = cols(d.personalColumns)
      if (!pc.length) { L.push('-- No personal columns listed, so nothing to anonymise. List them in the dataset.', ''); continue }
      const sets = pc.map((c) => `${c} = NULL`).join(', ')
      L.push(holdNote, `UPDATE ${d.location} SET ${sets}${p.dialect === 'bigquery' ? '' : ', anonymised_at = CURRENT_TIMESTAMP'} WHERE ${where}${p.dialect === 'bigquery' ? '' : ' AND anonymised_at IS NULL'}${hold};`, '')
    } else if (d.action === 'archive') {
      L.push(`-- Archive: copy to cold storage, then delete from the live table.`, holdNote, `INSERT INTO ${d.location}_archive SELECT * FROM ${d.location} WHERE ${where}${hold};`, `DELETE FROM ${d.location} WHERE ${where}${hold};`, '')
    } else if (d.action === 'review') {
      L.push(`SELECT * FROM ${d.location} WHERE ${where}; -- for manual review`, '')
    } else {
      L.push(holdNote, `DELETE FROM ${d.location} WHERE ${where}${hold};`, '')
    }
  }
  if (L.length === 3) L.push('-- No database tables in the plan. Locations like schema.table get SQL here.')
  return L.join('\n')
}

// ---------- Object storage lifecycle ----------

const days = (months: number) => Math.ceil((months * 365.25) / 12)

function s3Parts(loc: string) { const m = loc.match(/^s3a?:\/\/([^/]+)\/?(.*)$/i); return m ? { bucket: m[1], prefix: m[2] } : null }
function azParts(loc: string) {
  const h = loc.match(/^https:\/\/([a-z0-9]+)\.blob\.core\.windows\.net\/([^/]+)\/?(.*)$/i)
  if (h) return { account: h[1], container: h[2], prefix: h[3] }
  const a = loc.match(/^abfss?:\/\/([^@]+)@([a-z0-9]+)\.dfs\.core\.windows\.net\/?(.*)$/i)
  if (a) return { account: a[2], container: a[1], prefix: a[3] }
  return null
}
const ruleId = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'retention'

export function s3Lifecycle(p: Plan): { bucket: string; json: string }[] {
  const byBucket = new Map<string, object[]>()
  for (const r of schedule(p)) {
    if (r.where !== 's3' || r.action === 'review') continue // someone decides, so no rule
    const s = s3Parts(r.dataset.location)
    if (!s) continue
    const exp = days(r.months) + p.graceDays
    const rule: Record<string, unknown> = { ID: ruleId(`${r.dataset.name}-retention`), Status: 'Enabled', Filter: { Prefix: s.prefix } }
    // S3 refuses a rule that archives and deletes on the same day.
    if (r.action === 'archive' && exp > 90) rule.Transitions = [{ Days: 90, StorageClass: 'GLACIER' }]
    rule.Expiration = { Days: exp }
    rule.NoncurrentVersionExpiration = { NoncurrentDays: 30 }
    rule.AbortIncompleteMultipartUpload = { DaysAfterInitiation: 7 }
    byBucket.set(s.bucket, [...(byBucket.get(s.bucket) ?? []), rule])
  }
  return [...byBucket].map(([bucket, Rules]) => ({ bucket, json: JSON.stringify({ Rules }, null, 2) }))
}

export function azureLifecycle(p: Plan): { account: string; json: string }[] {
  const byAcc = new Map<string, object[]>()
  for (const r of schedule(p)) {
    if (r.where !== 'azure' || r.action === 'review') continue
    const a = azParts(r.dataset.location)
    if (!a) continue
    const exp = days(r.months) + p.graceDays
    const baseBlob: Record<string, unknown> = {}
    if (r.action === 'archive' && exp > 90) baseBlob.tierToArchive = { daysAfterModificationGreaterThan: 90 }
    baseBlob.delete = { daysAfterModificationGreaterThan: exp }
    byAcc.set(a.account, [...(byAcc.get(a.account) ?? []), {
      enabled: true, name: ruleId(`${r.dataset.name}-retention`), type: 'Lifecycle',
      definition: { actions: { baseBlob, snapshot: { delete: { daysAfterCreationGreaterThan: 30 } }, version: { delete: { daysAfterCreationGreaterThan: 30 } } }, filters: { blobTypes: ['blockBlob'], prefixMatch: [`${a.container}/${a.prefix}`.replace(/\/$/, '/')] } },
    }])
  }
  return [...byAcc].map(([account, rules]) => ({ account, json: JSON.stringify({ rules }, null, 2) }))
}

// ---------- Checks ----------

export type Advice = { level: 'ok' | 'warn' | 'info'; text: string }

export function checks(p: Plan): Advice[] {
  const out: Advice[] = []
  if (!p.datasets.length) return [{ level: 'info', text: 'Add the datasets you hold, or load the sample.' }]
  for (const r of schedule(p)) {
    const d = r.dataset
    if (r.minMonths !== null && r.months < r.minMonths) out.push({ level: 'warn', text: `${d.name}: ${human(r.months)} is shorter than the legal minimum of ${human(r.minMonths)} for ${r.cat.label.toLowerCase()} (${r.source}).` })
    if (r.basis !== 'statutory' && d.months > 0 && d.months > r.cat.months * 1.5 && !d.reason.trim()) out.push({ level: 'warn', text: `${d.name}: ${human(r.months)} is well beyond the usual ${human(r.cat.months)}. Under UK GDPR you need a reason to keep personal data that long; record it.` })
    if (r.basis === 'statutory' && d.months > 0 && d.months > r.cat.months && !d.reason.trim() && r.cat.personal) out.push({ level: 'info', text: `${d.name}: kept ${human(r.months)} against a legal minimum of ${human(r.cat.months)}. Fine if justified; note why.` })
    if (r.where === 'table' && !d.dateColumn.trim()) out.push({ level: 'warn', text: `${d.name}: no date column, so the SQL can’t tell what’s old. Name the column holding “${r.trigger}”.` })
    if ((r.where === 's3' || r.where === 'azure') && r.cat.trigger === 'event') out.push({ level: 'warn', text: `${d.name}: lifecycle rules count from when a file was written, not ${r.trigger}. Write files per event (for example one folder per leaver) or delete them with a job instead.` })
    if ((r.where === 's3' || r.where === 'azure') && d.action === 'archive' && days(r.months) + p.graceDays <= 90) out.push({ level: 'info', text: `${d.name}: kept too briefly to be worth archiving, so the rule only deletes it.` })
    if (d.action === 'anonymise' && !cols(d.personalColumns).length) out.push({ level: 'warn', text: `${d.name}: set to anonymise but no personal columns are listed.` })
    if (d.action === 'anonymise' && /(body|notes?|comments?|description|message|free_?text)/i.test(d.personalColumns)) out.push({ level: 'info', text: `${d.name}: free-text columns often hold names and contact details. Clearing them is right; also check attachments and related tables.` })
    if (d.action === 'anonymise' && cols(d.personalColumns).length && cols(d.personalColumns).length < 3) out.push({ level: 'info', text: `${d.name}: removing only ${cols(d.personalColumns).join(' and ')} may leave people identifiable from what’s left (postcode, date of birth, rare combinations). That’s pseudonymised, not anonymous.` })
    if (r.where === 'other' && d.location.trim()) out.push({ level: 'info', text: `${d.name}: “${d.location}” isn’t a table, s3:// path or Azure blob URL, so no automation is generated. Add it to a manual deletion checklist.` })
    if (!d.location.trim()) out.push({ level: 'info', text: `${d.name}: no location. Say where it lives so someone can delete it.` })
    if (d.category === 'custom' && !d.reason.trim()) out.push({ level: 'warn', text: `${d.name}: custom period with no reason. Write down why you need it for that long.` })
    if (p.scotland && /Limitation Act/.test(r.source)) out.push({ level: 'info', text: `${d.name}: in Scotland the prescriptive period for most contract claims is 5 years, so 6 years is cautious but defensible.` })
  }
  const hasPersonal = p.datasets.some((d) => (CAT[d.category] ?? CAT.custom).personal)
  if (hasPersonal && !p.datasets.some((d) => d.category === 'backups')) out.push({ level: 'info', text: 'No backup entry. Deleted personal data survives in backups until they expire; add a row for your backup retention and say it in your privacy notice.' })
  if (!p.owner.trim()) out.push({ level: 'warn', text: 'No owner. Someone needs to review the schedule yearly and sign off deletions.' })
  if (p.graceDays > 90) out.push({ level: 'info', text: `${p.graceDays} days’ grace is long. A month is usually enough to catch late corrections.` })
  if (!out.some((a) => a.level === 'warn')) out.unshift({ level: 'ok', text: `${p.datasets.length} datasets with periods at or above the legal minimums and a way to delete each one.` })
  return out
}
