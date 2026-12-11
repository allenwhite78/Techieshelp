import { trustFor } from '@/lib/trust'

/** The execution trust badge shown on every tool (APP_PRINCIPLES 1.3). Driven by the CMS "Processing" field. */
export default function TrustBadge({ processing, slug }: { processing?: string | null; slug?: string | null }) {
  const t = trustFor(processing, slug)
  return (
    <span className={['trust', t.server && 'server', t.text.length > 90 && 'long'].filter(Boolean).join(' ')}>
      <span aria-hidden="true">{t.icon}</span> {t.text}
    </span>
  )
}
