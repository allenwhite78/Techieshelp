import { stableText } from './checks'
const URLS: string[] = ["https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/2507-ltsr/upgrade-migrate/upgrade.html", "https://docs.citrix.com/us/en/citrix-virtual-apps-desktops/2607-ltsr/upgrade-migrate/upgrade/preparation.html", "https://docs.cloud.google.com/bigquery/docs/datasets", "https://docs.cloud.google.com/bigquery/docs/reference/bq-cli-reference", "https://docs.cloud.google.com/bigquery/docs/reference/standard-sql/data-control-language", "https://docs.cloud.google.com/docs/security/security-best-practices-catalog/recommended-iam-groups", "https://docs.cloud.google.com/firewall/docs/firewalls", "https://docs.cloud.google.com/iam/docs/best-practices-for-managing-service-account-keys", "https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades", "https://docs.cloud.google.com/kubernetes-engine/docs/concepts/node-pool-upgrade-strategies", "https://docs.cloud.google.com/kubernetes-engine/docs/how-to/node-pool-upgrade-strategies", "https://docs.cloud.google.com/logging/docs/audit", "https://docs.cloud.google.com/organization-policy/restrict-service-accounts", "https://docs.cloud.google.com/policy-intelligence/docs/review-apply-role-recommendations", "https://docs.cloud.google.com/resource-manager/docs/default-access-control", "https://docs.cloud.google.com/run/docs/authenticating/developers", "https://docs.cloud.google.com/run/docs/rollouts-rollbacks-traffic-migration", "https://docs.cloud.google.com/run/docs/securing/service-identity", "https://docs.paloaltonetworks.com/pan-os/11-1/pan-os-upgrade/software-and-content-updates/install-content-and-software-updates", "https://knowledge.workspace.google.com/admin/apps/setting-up-sso", "https://knowledge.workspace.google.com/admin/apps/super-administrator-sso", "https://knowledge.workspace.google.com/admin/security/set-up-dmarc", "https://knowledge.workspace.google.com/admin/security/turn-off-dkim"]
const UA = 'TechiesHelpFreshnessBot/1.0 (+https://techieshelp.com/guides; checks that guide sources still exist)'
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
async function main() {
  const seen = new Map<string, string[]>()
  for (let round = 0; round < 6; round++) for (const u of URLS) {
    await sleep(1200)
    try {
      const r = await fetch(u, { headers: { 'User-Agent': UA, Accept: 'text/html,application/xhtml+xml,*/*;q=0.8', 'Accept-Language': 'en' }, signal: AbortSignal.timeout(20000) })
      const t = stableText(await r.text())
      const l = seen.get(u) ?? []
      if (!l.includes(t)) l.push(t)
      seen.set(u, l)
    } catch (e) { console.log('ERR', u, (e as Error).message) }
  }
  for (const [u, l] of seen) {
    console.log(`## ${u} variants=${l.length} lengths=${l.map((t) => t.length).join(',')}`)
    if (l.length < 2) continue
    const [a, b] = l as [string, string]
    let i = 0; while (i < a.length && a[i] === b[i]) i++
    let j = 0; while (j < a.length - i && j < b.length - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++
    console.log('  at', i, 'A:', a.slice(Math.max(0, i - 40), Math.min(a.length - j + 20, i + 260))); console.log('  B:', b.slice(Math.max(0, i - 40), Math.min(b.length - j + 20, i + 260)))
  }
}
main()
