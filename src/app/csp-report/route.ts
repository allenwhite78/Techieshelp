import { NextResponse, type NextRequest } from 'next/server'

/**
 * Receives Content-Security-Policy violation reports (the policy is report-only, see src/lib/securityHeaders.ts)
 * and writes one short line per report to the server log: the directive and the blocked host only.
 * No IPs, no full URLs, nothing stored. Read them with: docker logs techieshelp 2>&1 | grep '\[csp\]'
 */
export const dynamic = 'force-dynamic'

let windowStart = 0
let count = 0

const host = (u: unknown) => {
  if (typeof u !== 'string') return ''
  if (!u.includes(':')) return u.slice(0, 40)
  try {
    return new URL(u).host || u.split(':')[0]
  } catch {
    return u.slice(0, 40)
  }
}

export async function POST(req: NextRequest) {
  const now = Date.now()
  if (now - windowStart > 60_000) {
    windowStart = now
    count = 0
  }
  if (++count > 30) return new NextResponse(null, { status: 204 })
  try {
    const text = (await req.text()).slice(0, 8000)
    const body = JSON.parse(text)
    const r = body['csp-report'] ?? (Array.isArray(body) ? body[0]?.body : body)
    const directive = String(r?.['violated-directive'] ?? r?.effectiveDirective ?? '').slice(0, 60)
    const blocked = host(r?.['blocked-uri'] ?? r?.blockedURL)
    const page = (() => {
      try {
        return new URL(String(r?.['document-uri'] ?? r?.documentURL)).pathname.split('/').slice(0, 2).join('/')
      } catch {
        return ''
      }
    })()
    console.warn(`[csp] ${directive} blocked ${blocked || '(inline)'} on ${page || '/'}`)
  } catch {
    /* ignore malformed reports */
  }
  return new NextResponse(null, { status: 204 })
}
