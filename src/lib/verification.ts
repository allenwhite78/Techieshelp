/**
 * Site-ownership verification codes (Google Search Console, Bing Webmaster Tools and others).
 * Admins can paste the whole <meta> tag, the DNS TXT value or just the code: we keep the code.
 */

const TOKEN_RE = /^[A-Za-z0-9_\-.:=+/]{6,200}$/

/** The content="…" of a pasted meta tag, a google-site-verification=… TXT value, or a bare code. */
export function verificationToken(input: string | null | undefined): string {
  const s = (input ?? '').trim()
  if (!s) return ''
  const content = /content\s*=\s*["']([^"']+)["']/i.exec(s)
  const raw = content ? content[1] : s.replace(/^google-site-verification\s*[=:]\s*/i, '').replace(/^["']|["']$/g, '')
  const token = raw.trim()
  return TOKEN_RE.test(token) ? token : ''
}

/** Several codes, one per line (or pasted tags one after another). */
export function verificationTokens(input: string | null | undefined): string[] {
  const s = input ?? ''
  const tags = s.match(/<meta[^>]*>/gi)
  const parts = tags ?? s.split(/[\n,]+/)
  return [...new Set(parts.map(verificationToken).filter(Boolean))]
}

/** Names we never let the extra-tags box set, because they would change how the page behaves. */
const BLOCKED_NAMES = /^(refresh|set-cookie|content-security-policy|referrer|viewport|robots|googlebot|description|generator|theme-color|color-scheme)$/i
const NAME_RE = /^[a-z0-9][a-z0-9_.:-]{0,79}$/i

export type MetaPair = { name: string; content: string }

/**
 * Extra verification tags (Pinterest, Facebook domain verification, Yandex, Ahrefs…).
 * Accepts pasted <meta name="…" content="…"> tags or "name: content" lines.
 */
export function parseMetaTags(input: string | null | undefined): MetaPair[] {
  const out: MetaPair[] = []
  for (const line of (input ?? '').split(/\n|(?=<meta)/i)) {
    const l = line.trim()
    if (!l) continue
    let name = '', content = ''
    if (/^<meta/i.test(l)) {
      name = (/(?:name|property)\s*=\s*["']([^"']+)["']/i.exec(l) ?? [])[1] ?? ''
      content = (/content\s*=\s*["']([^"']*)["']/i.exec(l) ?? [])[1] ?? ''
    } else {
      const m = /^(\S+?)\s*(?::\s+|=)\s*(\S+)$/.exec(l) // "name: code" (colon then space, so p:domain_verify works) or name=code
      if (m) { name = m[1]; content = m[2] }
    }
    name = name.trim(); content = content.trim()
    if (NAME_RE.test(name) && !BLOCKED_NAMES.test(name) && TOKEN_RE.test(content) && !out.some((p) => p.name === name && p.content === content)) out.push({ name, content })
  }
  return out
}

/** Problems with the extra-tags box, for the admin form. */
export function metaTagsError(input: string | null | undefined): string | null {
  const lines = (input ?? '').split(/\n|(?=<meta)/i).map((l) => l.trim()).filter(Boolean)
  const ok = parseMetaTags(input).length
  return lines.length > ok ? `${lines.length - ok} line(s) aren’t a verification meta tag or “name: code” pair` : null
}
