import { DEFAULT_OPTS, redact, restore, type Item } from './Redactor.logic'

export type LogType = 'windows-event' | 'syslog' | 'web-access' | 'kubernetes' | 'stack-trace' | 'powershell' | 'entra' | 'generic'
export const LOG_TYPES: Record<LogType, string> = {
  'windows-event': 'Windows Event Log',
  syslog: 'Linux syslog or journal',
  'web-access': 'Web server access or error log',
  kubernetes: 'Kubernetes or container output',
  'stack-trace': 'Application stack trace',
  powershell: 'PowerShell error',
  entra: 'Microsoft Entra sign-in error',
  generic: 'General log',
}

export function detectType(log: string): LogType {
  if (/\bAADSTS\d{5,6}\b/.test(log)) return 'entra'
  if (/\b(?:CrashLoopBackOff|ImagePullBackOff|OOMKilled|kubectl|pod\/|Back-off restarting)\b/i.test(log)) return 'kubernetes'
  if (/\bEvent ?ID\b|\bLog Name:|\bSource:\s+Microsoft-Windows|\bKeywords:\s+Audit/i.test(log)) return 'windows-event'
  if (/\bCategoryInfo\s*:|FullyQualifiedErrorId|At line:\d+ char:\d+/.test(log)) return 'powershell'
  if (/^\s+at [\w.$<>]+\(.*\)\s*$|Traceback \(most recent call last\)|^\s+at .+:\d+:\d+\)?$|Exception in thread/m.test(log)) return 'stack-trace'
  if (/"(?:GET|POST|PUT|DELETE|HEAD) \S+ HTTP\/[\d.]+" \d{3}|\[error\] \d+#\d+:|upstream timed out/.test(log)) return 'web-access'
  if (/^\w{3}\s+\d{1,2} \d{2}:\d{2}:\d{2} \S+ [\w.-]+(?:\[\d+\])?:|systemd\[\d+\]|kernel:/m.test(log)) return 'syslog'
  return 'generic'
}

/** Codes worth explaining without a model: deterministic, so they are always right. */
export const KNOWN: { re: RegExp; code: string; meaning: string; check: string }[] = [
  { re: /0x80070005\b/i, code: '0x80070005', meaning: 'Access denied (E_ACCESSDENIED).', check: 'Check the account’s permissions on the file, registry key or service involved; run elevated if it’s an admin task.' },
  { re: /0x80072EE7\b/i, code: '0x80072EE7', meaning: 'The server name could not be resolved (DNS).', check: 'Check DNS settings and that the device can resolve the update or service endpoint.' },
  { re: /0x80072EFD\b/i, code: '0x80072EFD', meaning: 'A connection with the server could not be established.', check: 'Check proxy, firewall and TLS inspection between the device and the service.' },
  { re: /0x800F081F\b/i, code: '0x800F081F', meaning: 'Windows couldn’t find the source files for a feature or repair.', check: 'Point DISM at a matching install source, or allow it to use Windows Update.' },
  { re: /0x80070070\b/i, code: '0x80070070', meaning: 'Not enough disk space.', check: 'Free space on the system drive and retry.' },
  { re: /\bECONNREFUSED\b|Connection refused/i, code: 'Connection refused', meaning: 'The target host answered but nothing was listening on that port.', check: 'Check the service is running and listening on the expected port and interface.' },
  { re: /\bETIMEDOUT\b|timed out/i, code: 'Timeout', meaning: 'No answer in time: often a firewall dropping packets, a down host or an overloaded service.', check: 'Test the path with a TCP connect, then check firewalls, routes and the target’s load.' },
  { re: /\bENOSPC\b|No space left on device/i, code: 'No space left', meaning: 'The disk or inode table is full.', check: 'Check df -h and df -i, then clear logs, old images or temp files.' },
  { re: /\bENOENT\b|No such file or directory/i, code: 'No such file', meaning: 'A file or folder the program expects isn’t there.', check: 'Check the exact path in the error: a typo, a missing mount, or a file moved or renamed (for example by a certificate renewal).' },
  { re: /\bEACCES\b|Permission denied(?! \(publickey)/i, code: 'Permission denied', meaning: 'The process isn’t allowed to read, write or run something.', check: 'Check file ownership and mode, SELinux or AppArmor, and which user the service runs as.' },
  { re: /Permission denied \(publickey/i, code: 'SSH publickey', meaning: 'The SSH server rejected every key offered.', check: 'Check the right key is loaded, authorized_keys contents and permissions (700 for .ssh, 600 for the file).' },
  { re: /\bOOMKilled\b|Out of memory: Killed process/i, code: 'Out of memory', meaning: 'The process was killed for exceeding its memory limit.', check: 'Raise the memory limit or find the leak; check what else is using memory on the node.' },
  { re: /\bCrashLoopBackOff\b/, code: 'CrashLoopBackOff', meaning: 'The container keeps starting and crashing; Kubernetes is waiting longer between restarts.', check: 'Read kubectl logs --previous for the crash itself; check config, secrets and the start command.' },
  { re: /\bImagePullBackOff\b|ErrImagePull/, code: 'ImagePullBackOff', meaning: 'The node can’t pull the container image.', check: 'Check the image name and tag, registry credentials (imagePullSecrets) and network access to the registry.' },
  { re: /\bx509: certificate has expired|certificate has expired|CERT_HAS_EXPIRED/i, code: 'Expired certificate', meaning: 'A TLS certificate in the chain is past its expiry date.', check: 'Renew the certificate and check the system clock on both ends.' },
  { re: /unable to get local issuer certificate|self[- ]signed certificate|UNABLE_TO_VERIFY_LEAF_SIGNATURE/i, code: 'Untrusted certificate', meaning: 'The certificate chain can’t be verified against a trusted root.', check: 'Install the missing intermediate on the server, or add the internal root CA to the client’s trust store.' },
  { re: /\b502 Bad Gateway|[\s"]502\s/, code: 'HTTP 502', meaning: 'The proxy or load balancer got a bad answer from the backend.', check: 'Check the backend service is up and its health checks pass.' },
  { re: /\b503 Service Unavailable|[\s"]503\s/, code: 'HTTP 503', meaning: 'The service is overloaded, in maintenance or has no healthy backends.', check: 'Check backend health, scaling and maintenance mode.' },
  { re: /\b504 Gateway Time-?out|[\s"]504\s|upstream timed out/i, code: 'HTTP 504', meaning: 'The backend took too long to answer the proxy.', check: 'Find the slow request or dependency; compare proxy and backend timeouts.' },
  { re: /\bEvent ?ID:?\s*4625\b/i, code: 'Event 4625', meaning: 'An account failed to log on.', check: 'Read the Failure Reason and Sub Status code; many in a row from one source can mean password spraying.' },
  { re: /\bEvent ?ID:?\s*4740\b/i, code: 'Event 4740', meaning: 'A user account was locked out.', check: 'Find the Caller Computer Name: usually a device or service with an old saved password.' },
  { re: /\bEvent ?ID:?\s*(?:7031|7034)\b/i, code: 'Event 7031/7034', meaning: 'A Windows service terminated unexpectedly.', check: 'Check the Application log at the same time for the crash, and the service’s recovery settings.' },
  { re: /\bEvent ?ID:?\s*41\b[\s\S]{0,200}Kernel-Power|Kernel-Power[\s\S]{0,200}\bEvent ?ID:?\s*41\b/i, code: 'Kernel-Power 41', meaning: 'The system rebooted without shutting down cleanly.', check: 'Look for power loss, overheating, a bugcheck (Event 1001) or a held power button.' },
  { re: /\bEvent ?ID:?\s*1000\b/i, code: 'Event 1000', meaning: 'An application crashed.', check: 'Note the faulting module: it points at the DLL or component to update or repair.' },
  { re: /\bError:?\s*18456\b|Login failed for user/i, code: 'SQL 18456', meaning: 'SQL Server rejected a login.', check: 'The State number in the server’s error log says why: wrong password, disabled login, or no access to the database.' },
  { re: /\bAADSTS50126\b/, code: 'AADSTS50126', meaning: 'Invalid username or password.', check: 'Confirm the password; repeated failures from unfamiliar locations can mean an attack.' },
  { re: /\bAADSTS50076\b|\bAADSTS50079\b/, code: 'AADSTS50076', meaning: 'MFA is required, usually by Conditional Access.', check: 'Normal when MFA applies; if it fails, check the user’s registered methods.' },
  { re: /\bAADSTS53003\b/, code: 'AADSTS53003', meaning: 'Blocked by a Conditional Access policy.', check: 'Find the policy in the sign-in log’s Conditional Access tab.' },
  { re: /\bAADSTS700016\b/, code: 'AADSTS700016', meaning: 'The application wasn’t found in the tenant.', check: 'Check the client ID and that the app is consented in this tenant.' },
  { re: /\bAADSTS7000215\b/, code: 'AADSTS7000215', meaning: 'Invalid client secret.', check: 'The secret is wrong or expired: create a new one and update the app’s configuration.' },
]

export function knownCodes(log: string) {
  return KNOWN.filter((k) => k.re.test(log)).map(({ re: _re, ...k }) => k)
}

const BAD = /\b(?:error|err|fail(?:ed|ure)?|fatal|critical|crit|panic|exception|denied|refused|timed? ?out|unable|cannot|can't|could not|killed|abort(?:ed)?|invalid|unauthori[sz]ed|forbidden|warn(?:ing)?)\b|\b[45]\d\d\b(?=\s|$)/i

export type Prepared = { text: string; lines: number; kept: number; repeats: number; levels: { error: number; warn: number }; items: Item[]; redacted: number; truncated: boolean }

/** Clean a log for a small model: redact, collapse repeats, keep the interesting lines and their context, fit a budget. */
export function prepare(log: string, opt: { redact: boolean; budget: number; context: number }): Prepared {
  const r = opt.redact ? redact(log, DEFAULT_OPTS) : { text: log, items: [] as Item[] }
  const raw = r.text.replace(/\r\n/g, '\n').split('\n')
  // Collapse runs of lines that differ only in numbers and timestamps.
  const norm = (l: string) => l.replace(/\d+/g, '#').trim()
  const lines: string[] = []
  let repeats = 0
  for (let i = 0; i < raw.length; i++) {
    let n = 1
    while (i + n < raw.length && raw[i + n].trim() && norm(raw[i + n]) === norm(raw[i])) n++
    lines.push(n > 1 ? `${raw[i]}  [repeated ${n} times]` : raw[i])
    repeats += n - 1
    i += n - 1
  }
  const levels = { error: 0, warn: 0 }
  const keep = new Set<number>()
  lines.forEach((l, i) => {
    if (/\b(?:warn(?:ing)?)\b/i.test(l)) levels.warn++
    else if (BAD.test(l)) levels.error++
    if (BAD.test(l)) for (let j = Math.max(0, i - opt.context); j <= Math.min(lines.length - 1, i + opt.context); j++) keep.add(j)
  })
  let picked = keep.size ? lines.filter((_, i) => keep.has(i)) : lines
  if (keep.size) {
    // Mark gaps so the model knows lines were left out.
    picked = []
    let last = -2
    for (const i of [...keep].sort((a, b) => a - b)) { if (i > last + 1 && last >= -1 && picked.length) picked.push('…'); picked.push(lines[i]); last = i }
  }
  let text = picked.join('\n')
  let truncated = false
  if (text.length > opt.budget) {
    // Keep the start (first failure) and the end (latest state).
    const head = Math.floor(opt.budget * 0.6)
    text = `${text.slice(0, head)}\n…\n${text.slice(text.length - (opt.budget - head))}`
    truncated = true
  }
  return { text, lines: raw.length, kept: picked.length, repeats, levels, items: r.items, redacted: r.items.reduce((a, b) => a + b.count, 0), truncated }
}

export type Template = 'explain' | 'steps' | 'ticket' | 'incident'
export const TEMPLATES: Record<Template, { label: string; ask: string }> = {
  explain: { label: 'Explain it', ask: 'Explain what went wrong in plain English. Then give the most likely cause and three things to check, most likely first.' },
  steps: { label: 'Next steps', ask: 'Give a short numbered checklist of troubleshooting steps for this problem, most likely cause first. Include the command or setting to check where you can.' },
  ticket: { label: 'Ticket update for a user', ask: 'Write a short, friendly update for a non-technical user: what is wrong, what IT is doing, and anything they should do. No jargon, no log lines.' },
  incident: { label: 'Incident note', ask: 'Write an incident note with these headings: Summary, Impact, Timeline (from the timestamps), Likely cause, Next actions. Keep it factual and say when something is a guess.' },
}

export function buildMessages(p: { type: LogType; known: ReturnType<typeof knownCodes>; log: string; template: Template; question: string }) {
  const hints = p.known.length ? `\nKnown codes in this log:\n${p.known.map((k) => `- ${k.code}: ${k.meaning}`).join('\n')}\n` : ''
  const system = 'You are an experienced IT support engineer. You explain logs clearly and briefly. Only use facts from the log and the hints; if you are not sure, say so. Placeholders like [IP_1] or [HOST_1] replace real values: keep them as they are.'
  const user = `This is a ${LOG_TYPES[p.type]}.${hints}\nLog:\n\`\`\`\n${p.log}\n\`\`\`\n\n${TEMPLATES[p.template].ask}${p.question.trim() ? `\nAlso answer: ${p.question.trim()}` : ''}`
  return [{ role: 'system', content: system }, { role: 'user', content: user }]
}

/** Rough token count for a budget display: about four characters per token for English and logs. */
export const approxTokens = (s: string) => Math.ceil(s.length / 4)

export const putBack = (answer: string, items: Item[]) => restore(answer, items).text

export const SAMPLE = `Dec  7 09:14:02 web-01 systemd[1]: Starting nginx.service - A high performance web server...
Dec  7 09:14:02 web-01 nginx[2211]: nginx: [emerg] cannot load certificate "/etc/ssl/contoso/app.crt": BIO_new_file() failed (SSL: error:80000002:system library::No such file or directory)
Dec  7 09:14:02 web-01 systemd[1]: nginx.service: Control process exited, code=exited, status=1/FAILURE
Dec  7 09:14:02 web-01 systemd[1]: nginx.service: Failed with result 'exit-code'.
Dec  7 09:14:02 web-01 systemd[1]: Failed to start nginx.service - A high performance web server.
Dec  7 09:14:07 web-01 systemd[1]: nginx.service: Scheduled restart job, restart counter is at 1.
Dec  7 09:14:12 web-01 systemd[1]: nginx.service: Scheduled restart job, restart counter is at 2.
Dec  7 09:14:17 web-01 systemd[1]: nginx.service: Scheduled restart job, restart counter is at 3.
Dec  7 09:15:40 web-01 certbot[2402]: Renewing an existing certificate for app.contoso.example.com
Dec  7 09:15:44 web-01 certbot[2402]: Successfully received certificate.
Dec  7 09:15:44 web-01 certbot[2402]: Certificate is saved at: /etc/letsencrypt/live/app.contoso.example.com/fullchain.pem
Dec  7 09:16:01 lb-01 haproxy[901]: 198.51.100.23:51544 [07/Dec/2026:09:16:01.112] fe_https be_web/web-01 0/0/-1/-1/3001 503 217 - - SC-- 4/4/0/0/3 0/0 "GET /login HTTP/1.1"
Dec  7 09:16:03 lb-01 haproxy[901]: 198.51.100.24:51602 [07/Dec/2026:09:16:03.540] fe_https be_web/web-01 0/0/-1/-1/3001 503 217 - - SC-- 4/4/0/0/3 0/0 "GET / HTTP/1.1"`
