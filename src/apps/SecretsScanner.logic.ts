/** Find likely secrets in pasted text and produce a redacted copy. Pure functions; nothing leaves the browser. */

export type Severity = 'high' | 'medium' | 'low'
export type Rule = { id: string; name: string; severity: Severity; re: RegExp; group?: number; fix: string }
export type Finding = { rule: Rule; line: number; col: number; match: string; secret: string; masked: string; placeholder: boolean }

const ROTATE = 'Revoke or rotate it now, then remove it from the file and from history.'

export const RULES: Rule[] = [
  { id: 'private-key', name: 'Private key', severity: 'high', re: /-----BEGIN (?:RSA |EC |DSA |OPENSSH |PGP |ENCRYPTED )?PRIVATE KEY(?: BLOCK)?-----/g, fix: 'Generate a new key pair and replace the public key wherever it is trusted.' },
  { id: 'aws-access-key', name: 'AWS access key ID', severity: 'high', re: /\b(?:AKIA|ASIA|ABIA|ACCA)[0-9A-Z]{16}\b/g, fix: 'Deactivate the key in IAM and create a new one; prefer IAM roles or SSO.' },
  { id: 'aws-secret', name: 'AWS secret access key', severity: 'high', re: /aws.{0,20}?(?:secret|private)?.{0,10}?(?:key|token).{0,5}?[:=]\s*["']?([A-Za-z0-9/+=]{40})(?![A-Za-z0-9/+=])/gi, group: 1, fix: ROTATE },
  { id: 'azure-storage', name: 'Azure storage account key', severity: 'high', re: /AccountKey=([A-Za-z0-9+/]{86}==)/g, group: 1, fix: 'Rotate the storage account key; prefer managed identities or SAS with short expiry.' },
  { id: 'azure-sas', name: 'Azure SAS token signature', severity: 'medium', re: /[?&]sig=([A-Za-z0-9%+/=]{30,})/g, group: 1, fix: 'Revoke via the stored access policy or rotate the key that signed it.' },
  { id: 'azure-client-secret', name: 'Entra ID client secret', severity: 'high', re: /(?<![A-Za-z0-9_~.-])([A-Za-z0-9_~.-]{3}\dQ~[A-Za-z0-9_~.-]{31,34})(?![A-Za-z0-9_~.-])/g, group: 1, fix: 'Delete the secret in the app registration and create a new one, or switch to a certificate or managed identity.' },
  { id: 'github-token', name: 'GitHub token', severity: 'high', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,255}|github_pat_[A-Za-z0-9_]{60,255})\b/g, fix: 'Revoke it under Settings → Developer settings and create a fine-grained token.' },
  { id: 'gitlab-token', name: 'GitLab token', severity: 'high', re: /\bglpat-[A-Za-z0-9_-]{20,}\b/g, fix: ROTATE },
  { id: 'slack-token', name: 'Slack token', severity: 'high', re: /\bxox[abposr]-[A-Za-z0-9-]{10,}\b/g, fix: ROTATE },
  { id: 'slack-webhook', name: 'Slack webhook URL', severity: 'medium', re: /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9]+\/B[A-Z0-9]+\/[A-Za-z0-9]+/g, fix: 'Regenerate the webhook in the Slack app settings.' },
  { id: 'teams-webhook', name: 'Teams / Power Automate webhook URL', severity: 'medium', re: /https:\/\/[a-z0-9.-]+\.(?:webhook\.office\.com|logic\.azure\.com|environment\.api\.powerplatform\.com)\/[^\s"'<>]*?(?:sig=|IncomingWebhook\/)[^\s"'<>]+/g, fix: 'Remove and recreate the webhook or flow trigger.' },
  { id: 'google-api-key', name: 'Google API key', severity: 'high', re: /\bAIza[0-9A-Za-z_-]{35}\b/g, fix: 'Regenerate the key in Google Cloud and add API and referrer restrictions.' },
  { id: 'stripe-key', name: 'Stripe live key', severity: 'high', re: /\b[sr]k_live_[0-9A-Za-z]{20,}\b/g, fix: 'Roll the key in the Stripe dashboard.' },
  { id: 'sendgrid-key', name: 'SendGrid API key', severity: 'high', re: /\bSG\.[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}\b/g, fix: ROTATE },
  { id: 'npm-token', name: 'npm token', severity: 'high', re: /\bnpm_[A-Za-z0-9]{36}\b/g, fix: 'Revoke it with npm token revoke and use granular access tokens.' },
  { id: 'openai-key', name: 'OpenAI API key', severity: 'high', re: /\bsk-(?:proj-|svcacct-|admin-)?[A-Za-z0-9_-]{20,}T3BlbkFJ[A-Za-z0-9_-]{20,}\b/g, fix: ROTATE },
  { id: 'anthropic-key', name: 'Anthropic API key', severity: 'high', re: /\bsk-ant-(?:api|admin)\d{2}-[A-Za-z0-9_-]{80,}\b/g, fix: ROTATE },
  { id: 'jwt', name: 'JSON Web Token', severity: 'medium', re: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, fix: 'If it hasn’t expired, revoke the session or rotate the signing key.' },
  { id: 'url-credentials', name: 'Password in a URL', severity: 'high', re: /\b[a-z][a-z0-9+.-]*:\/\/[^\s/:@'"]+:([^\s/@'"]{3,})@[^\s'"]+/gi, group: 1, fix: 'Change the password and pass credentials from a secret store instead.' },
  { id: 'conn-password', name: 'Password in a connection string', severity: 'high', re: /(?:^|[;"'\s])(?:password|pwd)\s*=\s*([^;"'\s]{3,})/gi, group: 1, fix: 'Change the password; use integrated or managed identity authentication where possible.' },
  { id: 'assignment', name: 'Secret assigned in code or config', severity: 'medium', re: /\b(?:[a-z0-9_.-]*(?:secret|token|api[_-]?key|apikey|passwd|password|client[_-]?secret|auth[_-]?key)[a-z0-9_.-]*)["']?\s*[:=]\s*["']([^"'\s]{8,})["']/gi, group: 1, fix: 'Move it to an environment variable or a secret store such as Key Vault or Secrets Manager.' },
]

const PLACEHOLDER = /^(?:x+|\*+|\.+|<[^>]*>|\$\{[^}]*\}|\{\{[^}]*\}\}|%[A-Z_]+%|\$\([^)]*\)|\$[A-Z_][A-Z0-9_]*|changeme|change_me|password|secret|example|redacted|your[-_]?\w*|dummy\w*|test\w*|placeholder|null|none|undefined|todo)$/i
const EXAMPLE = /EXAMPLE|example|xxxx|0000000000|1234567890/

/** A value that's a placeholder or an example rather than a real secret (shared with Document Studio's rules). */
export const isPlaceholder = (v: string) => PLACEHOLDER.test(v) || EXAMPLE.test(v)

export function mask(s: string): string {
  if (s.length <= 8) return '*'.repeat(s.length)
  return `${s.slice(0, 4)}${'*'.repeat(Math.min(16, s.length - 6))}${s.slice(-2)}`
}

export const MAX_CHARS = 2_000_000

export function scan(text: string): { findings: Finding[]; truncated: boolean } {
  const truncated = text.length > MAX_CHARS
  const t = truncated ? text.slice(0, MAX_CHARS) : text
  const lineStarts = [0]
  for (let i = 0; i < t.length; i++) if (t.charCodeAt(i) === 10) lineStarts.push(i + 1)
  const lineOf = (idx: number) => {
    let lo = 0, hi = lineStarts.length - 1
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (lineStarts[mid] <= idx) lo = mid; else hi = mid - 1 }
    return lo
  }
  const seen = new Set<string>()
  const out: Finding[] = []
  for (const rule of RULES) {
    rule.re.lastIndex = 0
    let m: RegExpExecArray | null
    let guard = 0
    while ((m = rule.re.exec(t)) && guard++ < 5000) {
      if (m[0] === '') { rule.re.lastIndex++; continue }
      const secret = rule.group ? m[rule.group] : m[0]
      if (!secret) continue
      const start = m.index + (rule.group ? m[0].indexOf(secret) : 0)
      const key = `${start}:${secret.length}`
      // the most specific rule wins: skip spans already reported
      if ([...seen].some((k) => { const [s, l] = k.split(':').map(Number); return start < s + l && s < start + secret.length })) continue
      seen.add(key)
      const line = lineOf(start)
      out.push({ rule, line: line + 1, col: start - lineStarts[line] + 1, match: m[0], secret, masked: mask(secret), placeholder: isPlaceholder(secret) })
    }
  }
  return { findings: out.sort((a, b) => a.line - b.line || a.col - b.col), truncated }
}

/** Replace each real finding with a labelled marker. */
export function redact(text: string, findings: Finding[]): string {
  const lines = text.split('\n')
  for (const f of [...findings].filter((x) => !x.placeholder).sort((a, b) => b.line - a.line || b.col - a.col)) {
    if (f.rule.id === 'private-key') continue
    const l = lines[f.line - 1]
    if (l === undefined) continue
    const c = f.col - 1
    lines[f.line - 1] = l.slice(0, c) + `[REDACTED:${f.rule.id}]` + l.slice(c + f.secret.length)
  }
  // drop private key bodies entirely
  return lines.join('\n').replace(/-----BEGIN ([A-Z ]*)PRIVATE KEY(?: BLOCK)?-----[\s\S]*?-----END \1PRIVATE KEY(?: BLOCK)?-----/g, '[REDACTED:private-key]')
}

export function summary(findings: Finding[]) {
  const real = findings.filter((f) => !f.placeholder)
  return { high: real.filter((f) => f.rule.severity === 'high').length, medium: real.filter((f) => f.rule.severity === 'medium').length, low: real.filter((f) => f.rule.severity === 'low').length, placeholders: findings.length - real.length }
}

/** Sample built at runtime from fragments so the repository itself doesn't trip secret scanners. */
export function sample(): string {
  const gh = 'ghp' + '_' + 'Q7mZ2xK9pL4vB8nR1tY6wE3sD5fG0hJ2kL8a'
  const ak = 'AKIA' + 'IOSFODNN7' + 'Q3X5ZW2'
  const sk = 'wJalrXUtnFEMI/K7MDENG/bPxRfiCY' + 'Q3X5ZW2LMN'
  return [
    '# app.env — fictional values for the demo',
    'DATABASE_URL=postgres://app:Sup3rS3cret!@db.internal.example:5432/app',
    `AWS_ACCESS_KEY_ID=${ak}`,
    `aws_secret_access_key = "${sk}"`,
    `GITHUB_TOKEN=${gh}`,
    'API_KEY="${API_KEY}"',
    'SQL="Server=sql01;Database=Sales;User Id=svc_sales;Password=Winter2026!;"',
    'client_secret: "changeme"',
    '-----BEGIN OPENSSH PRIVATE KEY-----',
    'b3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZW',
    '-----END OPENSSH PRIVATE KEY-----',
  ].join('\n')
}
