import { getIntegrations } from '@/lib/data'

export const dynamic = 'force-dynamic'

/** ads.txt generated from Settings → Analytics & Ads. */
export async function GET() {
  const i = await getIntegrations()
  const lines: string[] = []
  if (i.adsenseClientId) lines.push(`google.com, ${i.adsenseClientId.replace('ca-', '')}, DIRECT, f08c47fec0942fa0`)
  if (i.adsTxtExtra) lines.push(...i.adsTxtExtra.split('\n').map((l) => l.trim()).filter(Boolean))
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
}
