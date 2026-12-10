/** Choices for "Report an outdated step": the same reasons as the 👎 feedback (src/lib/engage.ts), so one queue reads the same. */
import { DOWN_REASONS } from '../lib/engage'

export const REPORT_REASON_LABELS = Object.fromEntries(DOWN_REASONS.map((r) => [r.value, r.label])) as Record<(typeof DOWN_REASONS)[number]['value'], string>
export type ReportReason = (typeof DOWN_REASONS)[number]['value']
