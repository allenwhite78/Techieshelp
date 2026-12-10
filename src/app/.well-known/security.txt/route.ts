import { getSettings } from '@/lib/data'
import { securityTxt } from '@/legal/securityTxt'

export const dynamic = 'force-dynamic'

/** RFC 9116 security.txt, from Site settings → contact email. Not served until there's a contact to put in it. */
export async function GET() {
  const s = await getSettings()
  if (!s.contactEmail) return new Response('Not found\n', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
  return new Response(securityTxt(s.contactEmail), { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } })
}
