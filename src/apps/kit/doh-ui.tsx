'use client'
/** Shared UI for the browser-only lookup tools: resolver choice and consent note, and the blocked-network panel. */
import { useCallback, useState } from 'react'
import { Segmented } from '.'
import { PROVIDERS, PROVIDER_KEYS, detectNetwork, workingProvider, type NetworkReport, type Provider } from './doh'

/** Resolver picker with the one-line explanation of where lookups go (A.0 rules 2 and 6). */
export function ResolverChoice(p: { value: Provider; onChange: (v: Provider) => void; what?: string }) {
  const r = PROVIDERS[p.value]
  return (
    <div className="lk-consent">
      <Segmented label="Public DNS resolver" value={p.value} onChange={p.onChange} options={PROVIDER_KEYS.map((k) => ({ value: k, label: PROVIDERS[k].label }))} />
      <p className="muted lk-note">
        Nothing is looked up until you press the button. Then your browser sends {p.what ?? 'the name'} to {r.short} over DNS-over-HTTPS; nothing goes to Techies Help (
        <a href={r.policy} target="_blank" rel="noopener noreferrer">{r.short}’s privacy policy</a>). Don’t enter internal or confidential host names: use “What you see” for those.
      </p>
    </div>
  )
}

const PROBE_LABEL: Record<string, string> = { ok: 'Reachable', blocked: 'Blocked or unreachable', intercepted: 'Intercepted (a block page answered)', 'rate-limited': 'Rate limited', error: 'Error' }

/** Check the network once per page session; returns the provider to use, or null if every resolver is blocked. */
export function useNetwork() {
  const [report, setReport] = useState<NetworkReport | null>(null)
  const check = useCallback(async (preferred: Provider): Promise<Provider | null> => {
    const known = workingProvider()
    if (known === preferred) return preferred
    const r = await detectNetwork(preferred)
    setReport(r)
    return r.working
  }, [])
  return { report, check, blocked: Boolean(report && !report.working), switched: report?.working && report.working !== Object.keys(report.probes)[0] ? report.working : null }
}

/** Shown when every resolver is blocked or intercepted (A.6). */
export function BlockedPanel({ report }: { report: NetworkReport }) {
  return (
    <div className="callout lk-blocked" role="alert">
      <strong>Your network blocks secure DNS lookups from the browser.</strong>
      <p>That’s common on corporate networks with web filtering. What we tried:</p>
      <ul>
        {(Object.keys(report.probes) as Provider[]).map((p) => (
          <li key={p}><span className="mono">{new URL(PROVIDERS[p].url).hostname}</span>: {PROBE_LABEL[report.probes[p]!]}</li>
        ))}
      </ul>
      <p>
        <strong>What still works:</strong> “What you see” below. Run the command on your computer and paste the output; we’ll explain it, even without the internet’s view. You can also try again on a phone hotspot or home network, or ask IT whether <span className="mono">dns.google</span> and <span className="mono">cloudflare-dns.com</span> are blocked on purpose.
      </p>
    </div>
  )
}

/** One-line note when the chosen resolver was blocked but the other one worked. */
export function SwitchedNote({ to }: { to: Provider }) {
  return <p className="muted lk-note" role="status">Your chosen resolver didn’t answer from this network, so these results come from {PROVIDERS[to].label}.</p>
}
