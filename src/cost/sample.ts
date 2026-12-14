/**
 * The fictional sample bill (Contoso, AWS and Azure, six months, GBP) for "Try it with sample data", generated in
 * the browser as a FOCUS 1.2-style CSV so it goes through exactly the same import and reconciliation as a real bill.
 * Deterministic: the same anchor month always gives the same file.
 *
 * Its story, so every view has something to show (quality bar §4): a new data pipeline in month 5 (EC2 in
 * eu-west-2), a Compute Savings Plan from month 6 that lowers the bill against list price, a CloudFront spike on one day of the
 * last month, tag variants (Env / env / environment; prod / Production / production) and some untagged spend, a credit, tax and a refund, and an Azure VM
 * reservation (monthly payments) that ends about six weeks after the last month, so the commitments view has one
 * ending soon. End dates go in our own FOCUS custom column `x_CommitmentEndDate`.
 */

type Res = { provider: 'AWS' | 'Microsoft'; account: string; accountName: string; service: string; region: string; id: string; daily: number; tags: string; unit: string }

const AWS_BA = '111111111111'
const AZ_BA = 'contoso-mca-profile'
const SP_NAME = 'Compute Savings Plan, 1 year'
const RI_NAME = 'ERP VM reservation'

const RESOURCES: Res[] = [
  { provider: 'AWS', account: '222222222222', accountName: 'contoso-web', service: 'Amazon EC2', region: 'eu-west-2', id: 'i-web-01', daily: 18.4, tags: '{"Env":"prod","team":"web"}', unit: 'Hours' },
  { provider: 'AWS', account: '222222222222', accountName: 'contoso-web', service: 'Amazon EC2', region: 'eu-west-2', id: 'i-web-02', daily: 18.4, tags: '{"env":"Production","team":"web"}', unit: 'Hours' },
  { provider: 'AWS', account: '222222222222', accountName: 'contoso-web', service: 'Amazon CloudFront', region: 'global', id: 'E2CONTOSO', daily: 6.2, tags: '{"environment":"production","team":"web"}', unit: 'GB' },
  { provider: 'AWS', account: '222222222222', accountName: 'contoso-web', service: 'Amazon S3', region: 'eu-west-2', id: 'contoso-assets', daily: 3.1, tags: '{"Env":"prod","team":"web"}', unit: 'GB-Mo' },
  { provider: 'AWS', account: '222222222222', accountName: 'contoso-web', service: 'Amazon RDS', region: 'eu-west-2', id: 'db-orders', daily: 24.0, tags: '{"Env":"prod","team":"orders"}', unit: 'Hours' },
  { provider: 'AWS', account: '333333333333', accountName: 'contoso-data', service: 'AWS Lambda', region: 'eu-west-2', id: 'fn-ingest', daily: 4.7, tags: '{"Env":"prod","team":"data"}', unit: 'GB-Seconds' },
  { provider: 'AWS', account: '333333333333', accountName: 'contoso-data', service: 'Amazon S3', region: 'eu-west-2', id: 'contoso-lake', daily: 9.8, tags: '{"team":"data"}', unit: 'GB-Mo' },
  { provider: 'AWS', account: '444444444444', accountName: 'contoso-sandbox', service: 'Amazon EC2', region: 'us-east-1', id: 'i-sandbox-01', daily: 7.5, tags: '', unit: 'Hours' },
  { provider: 'Microsoft', account: 'sub-prod', accountName: 'Contoso Prod', service: 'Virtual Machines', region: 'uksouth', id: 'vm-erp-01', daily: 31.0, tags: '{"Env":"prod","team":"erp"}', unit: 'Hours' },
  { provider: 'Microsoft', account: 'sub-prod', accountName: 'Contoso Prod', service: 'SQL Database', region: 'uksouth', id: 'sql-erp', daily: 22.5, tags: '{"env":"prod","team":"erp"}', unit: 'Hours' },
  { provider: 'Microsoft', account: 'sub-prod', accountName: 'Contoso Prod', service: 'Storage', region: 'uksouth', id: 'stcontosoerp', daily: 2.9, tags: '{"Env":"prod","team":"erp"}', unit: 'GB/Month' },
  { provider: 'Microsoft', account: 'sub-prod', accountName: 'Contoso Prod', service: 'App Service', region: 'ukwest', id: 'app-portal', daily: 5.6, tags: '{"Env":"prod","team":"web"}', unit: 'Hours' },
  { provider: 'Microsoft', account: 'sub-dev', accountName: 'Contoso Dev', service: 'Virtual Machines', region: 'uksouth', id: 'vm-dev-01', daily: 6.8, tags: '{"Env":"dev"}', unit: 'Hours' },
  { provider: 'Microsoft', account: 'sub-dev', accountName: 'Contoso Dev', service: 'Storage', region: 'uksouth', id: 'stcontosodev', daily: 0.9, tags: '', unit: 'GB/Month' },
]

/** A small deterministic generator (mulberry32). */
function rng(seed: number) {
  let a = seed >>> 0
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

const pence = (x: number) => (Math.round(x * 100) / 100).toFixed(2)
const iso = (d: Date) => d.toISOString().slice(0, 16) + ':00Z'
const q = (s: string) => (/[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s)

const HEADER = ['BillingAccountId', 'BillingAccountName', 'SubAccountId', 'SubAccountName', 'BillingCurrency', 'BillingPeriodStart', 'BillingPeriodEnd', 'ChargePeriodStart', 'ChargePeriodEnd', 'ChargeCategory', 'ChargeClass', 'ChargeDescription', 'ServiceName', 'RegionId', 'ResourceId', 'ResourceName', 'Tags', 'CommitmentDiscountId', 'CommitmentDiscountName', 'CommitmentDiscountType', 'CommitmentDiscountStatus', 'ConsumedQuantity', 'ConsumedUnit', 'BilledCost', 'EffectiveCost', 'ListCost', 'ProviderName', 'InvoiceIssuerName', 'x_CommitmentEndDate']

/** Months (YYYY-MM) the sample covers: the six complete months before `anchor`. */
export function sampleMonths(anchor: Date): string[] {
  const out: string[] = []
  for (let i = 6; i >= 1; i--) out.push(new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() - i, 1)).toISOString().slice(0, 7))
  return out
}

export function sampleCsv(anchor = new Date()): string {
  const months = sampleMonths(anchor)
  const r = rng(20261214)
  const lines = [HEADER.join(',')]
  const row = (v: Record<string, string>) => lines.push(HEADER.map((h) => q(v[h] ?? '')).join(','))
  const [ly, lm] = months[5]!.split('-').map(Number) as [number, number]
  // The plan was bought at the start of the last month for a year; the reservation ends at the end of the month after the anchor.
  const SP_ENDS = iso(new Date(Date.UTC(ly + 1, lm - 1, 1) - 60_000))
  const RI_ENDS = iso(new Date(Date.UTC(ly, lm + 1, 1) - 60_000))
  months.forEach((m, mi) => {
    const [y, mo] = m.split('-').map(Number) as [number, number]
    const start = new Date(Date.UTC(y, mo - 1, 1))
    const end = new Date(Date.UTC(y, mo, 1))
    const days = Math.round((+end - +start) / 86_400_000)
    const growth = 1 + mi * 0.015
    const sp = mi >= 5
    let coveredEffective = 0
    let riEffective = 0
    for (const res of RESOURCES) {
      const ba = res.provider === 'AWS' ? AWS_BA : AZ_BA
      for (let d = 0; d < days; d++) {
        const day = new Date(+start + d * 86_400_000)
        let cost = res.daily * growth * (0.92 + r() * 0.16)
        const weekend = day.getUTCDay() === 0 || day.getUTCDay() === 6
        if (weekend && res.service !== 'Amazon S3' && res.service !== 'Storage') cost *= 0.85
        // Month 5 on: the new data pipeline on EC2 in eu-west-2.
        if (mi >= 4 && res.id === 'i-web-02') cost += 96 * (0.95 + r() * 0.1)
        // Last month, the 18th: a CloudFront traffic spike.
        if (mi === 5 && d === 17 && res.id === 'E2CONTOSO') cost *= 8
        const billed = pence(cost)
        // From month 6, a Compute Savings Plan covers the AWS EC2 and Lambda usage: billed on-demand cost is
        // negated by the plan, and effective cost is the discounted rate (72%).
        const covered = sp && res.provider === 'AWS' && (res.service === 'Amazon EC2' || res.service === 'AWS Lambda') && res.region === 'eu-west-2'
        if (covered) coveredEffective += Number(pence(cost * 0.72))
        // Every month: a one-year Azure reservation (paid monthly) covers the ERP VM at 55% of the pay-as-you-go rate.
        const reserved = res.id === 'vm-erp-01'
        if (reserved) riEffective += Number(pence(cost * 0.55))
        const commitment = covered ? { id: 'sp-compute-1', name: SP_NAME, type: 'Savings Plan', ends: SP_ENDS, rate: 0.72 } : reserved ? { id: 'ri-vm-erp', name: RI_NAME, type: 'Reservation', ends: RI_ENDS, rate: 0.55 } : null
        row({
          BillingAccountId: ba, BillingAccountName: res.provider === 'AWS' ? 'Contoso AWS' : 'Contoso Azure', SubAccountId: res.account, SubAccountName: res.accountName,
          BillingCurrency: 'GBP', BillingPeriodStart: iso(start), BillingPeriodEnd: iso(end), ChargePeriodStart: iso(day), ChargePeriodEnd: iso(new Date(+day + 86_400_000)),
          ChargeCategory: 'Usage', ChargeDescription: `${res.service} usage`, ServiceName: res.service, RegionId: res.region, ResourceId: res.id, ResourceName: res.id, Tags: res.tags,
          CommitmentDiscountId: commitment?.id ?? '', CommitmentDiscountName: commitment?.name ?? '', CommitmentDiscountType: commitment?.type ?? '', CommitmentDiscountStatus: commitment ? 'Used' : '', x_CommitmentEndDate: commitment?.ends ?? '',
          ConsumedQuantity: res.unit === 'Hours' ? '24' : pence(cost * 10), ConsumedUnit: res.unit,
          BilledCost: commitment ? '0.00' : billed, EffectiveCost: commitment ? pence(cost * commitment.rate) : billed, ListCost: billed,
          ProviderName: res.provider, InvoiceIssuerName: res.provider,
        })
      }
    }
    if (sp) {
      // The plan's monthly commitment, billed on the payer account; the part not used by covered usage is its
      // effective cost (unused commitment).
      const commitment = 3050
      row({ BillingAccountId: AWS_BA, BillingAccountName: 'Contoso AWS', SubAccountId: AWS_BA, SubAccountName: 'contoso-payer', BillingCurrency: 'GBP', BillingPeriodStart: iso(start), BillingPeriodEnd: iso(end), ChargePeriodStart: iso(start), ChargePeriodEnd: iso(end), ChargeCategory: 'Purchase', ChargeDescription: 'Compute Savings Plan, 1 year, no upfront', ServiceName: 'Savings Plans', CommitmentDiscountId: 'sp-compute-1', CommitmentDiscountName: SP_NAME, CommitmentDiscountType: 'Savings Plan', CommitmentDiscountStatus: 'Unused', x_CommitmentEndDate: SP_ENDS, BilledCost: commitment.toFixed(2), EffectiveCost: Math.max(0, commitment - coveredEffective).toFixed(2), ProviderName: 'AWS', InvoiceIssuerName: 'AWS' })
    }
    // The reservation's monthly payment; what covered usage didn't use is its unused (effective) cost.
    const riFee = 590
    row({ BillingAccountId: AZ_BA, BillingAccountName: 'Contoso Azure', SubAccountId: 'sub-prod', SubAccountName: 'Contoso Prod', BillingCurrency: 'GBP', BillingPeriodStart: iso(start), BillingPeriodEnd: iso(end), ChargePeriodStart: iso(start), ChargePeriodEnd: iso(end), ChargeCategory: 'Purchase', ChargeDescription: 'Reserved VM instance, 1 year, monthly payment', ServiceName: 'Virtual Machines', RegionId: 'uksouth', CommitmentDiscountId: 'ri-vm-erp', CommitmentDiscountName: RI_NAME, CommitmentDiscountType: 'Reservation', CommitmentDiscountStatus: 'Unused', x_CommitmentEndDate: RI_ENDS, BilledCost: riFee.toFixed(2), EffectiveCost: Math.max(0, riFee - riEffective).toFixed(2), ProviderName: 'Microsoft', InvoiceIssuerName: 'Microsoft' })
    const tax = (p: 'AWS' | 'Microsoft') => row({ BillingAccountId: p === 'AWS' ? AWS_BA : AZ_BA, BillingAccountName: p === 'AWS' ? 'Contoso AWS' : 'Contoso Azure', BillingCurrency: 'GBP', BillingPeriodStart: iso(start), BillingPeriodEnd: iso(end), ChargePeriodStart: iso(start), ChargePeriodEnd: iso(end), ChargeCategory: 'Tax', ChargeDescription: 'VAT', ServiceName: p === 'AWS' ? 'Tax' : 'Tax', BilledCost: p === 'AWS' ? '412.50' : '398.20', EffectiveCost: p === 'AWS' ? '412.50' : '398.20', ProviderName: p, InvoiceIssuerName: p })
    tax('AWS'); tax('Microsoft')
    if (mi === 2) row({ BillingAccountId: AWS_BA, BillingAccountName: 'Contoso AWS', SubAccountId: '222222222222', SubAccountName: 'contoso-web', BillingCurrency: 'GBP', BillingPeriodStart: iso(start), BillingPeriodEnd: iso(end), ChargePeriodStart: iso(start), ChargePeriodEnd: iso(end), ChargeCategory: 'Credit', ChargeDescription: 'Promotional credit', ServiceName: 'Amazon EC2', BilledCost: '-150.00', EffectiveCost: '-150.00', ProviderName: 'AWS', InvoiceIssuerName: 'AWS' })
    if (mi === 3) row({ BillingAccountId: AZ_BA, BillingAccountName: 'Contoso Azure', SubAccountId: 'sub-prod', SubAccountName: 'Contoso Prod', BillingCurrency: 'GBP', BillingPeriodStart: iso(start), BillingPeriodEnd: iso(end), ChargePeriodStart: iso(new Date(+start + 9 * 86_400_000)), ChargePeriodEnd: iso(new Date(+start + 10 * 86_400_000)), ChargeCategory: 'Usage', ChargeClass: 'Correction', ChargeDescription: 'Service credit for an outage', ServiceName: 'SQL Database', RegionId: 'uksouth', ResourceId: 'sql-erp', ResourceName: 'sql-erp', BilledCost: '-35.00', EffectiveCost: '-35.00', ProviderName: 'Microsoft', InvoiceIssuerName: 'Microsoft' })
  })
  return lines.join('\n') + '\n'
}
