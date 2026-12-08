/**
 * Windows 11 release information on learn.microsoft.com: the first table lists each version with its end of
 * updates for Home/Pro editions and for Enterprise/Education editions ("End of updates" once passed).
 */
import { load, text } from './html'

export type Win11Lifecycle = { version: string; endConsumer: string | null; endEnterprise: string | null; consumerEnded: boolean; enterpriseEnded: boolean }

export function parseWindows11Lifecycle(html: string): Win11Lifecycle[] {
  const root = load(html)
  const table = root.querySelectorAll('table').find((t) => /End of updates: Home/i.test(text(t.querySelector('tr'))))
  const out: Win11Lifecycle[] = []
  for (const tr of table?.querySelectorAll('tr') ?? []) {
    const td = tr.querySelectorAll('td').map((x) => text(x))
    if (td.length < 5 || !/^\d{2}H\d$/.test(td[0]!)) continue
    const ended = (s: string) => /end of updates/i.test(s)
    out.push({
      version: `Windows 11, version ${td[0]}`,
      endConsumer: ended(td[3]!) ? null : td[3]!,
      endEnterprise: ended(td[4]!) ? null : td[4]!,
      consumerEnded: ended(td[3]!),
      enterpriseEnded: ended(td[4]!),
    })
  }
  return out
}

export const WINDOWS11_LIFECYCLE_URL = 'https://learn.microsoft.com/windows/release-health/windows11-release-information'

/** Rule-written label for a Windows 11 version as of a release date. */
export function windows11Label(l: Win11Lifecycle | undefined, releaseDate: string): string | null {
  if (!l) return null
  const passed = (d: string | null, ended: boolean) => ended || (d !== null && d < releaseDate.slice(0, 10))
  const consumer = passed(l.endConsumer, l.consumerEnded)
  const enterprise = passed(l.endEnterprise, l.enterpriseEnded)
  if (consumer && enterprise) return 'Microsoft lists this version as past its end of updates for all editions'
  if (consumer) return 'Enterprise, Education and IoT Enterprise editions only (Home and Pro have reached end of updates)'
  return null
}
