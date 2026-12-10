/**
 * Search synonyms for the ⌘K palette (navigation handoff §4). Each row is a group of words people use for the
 * same thing: typing any word in a group also matches the others. Keep entries lower case, and add a row
 * whenever a search for a common term misses an obvious tool.
 */
export const SYNONYM_GROUPS: string[][] = [
  ['aad', 'azure ad', 'entra', 'entra id'],
  ['subnet', 'subnetting', 'cidr', 'ip range', 'ipam'],
  ['cert', 'certs', 'certificate', 'certificates', 'ssl', 'tls', 'x509', 'pem'],
  ['dns', 'nameserver', 'resolver', 'dig', 'nslookup'],
  ['email', 'mail', 'smtp', 'mx'],
  ['spf', 'dkim', 'dmarc', 'email authentication'],
  ['ca', 'conditional access'],
  ['mfa', '2fa', 'multi-factor', 'multifactor'],
  ['k8s', 'kubernetes', 'aks', 'eks', 'gke'],
  ['iac', 'terraform', 'bicep', 'arm', 'cloudformation'],
  ['ad', 'active directory', 'domain controller'],
  ['m365', 'o365', 'office 365', 'microsoft 365'],
  ['intune', 'endpoint manager', 'mdm'],
  ['regex', 'regexp', 'regular expression'],
  ['cron', 'crontab', 'schedule'],
  ['json', 'yaml', 'yml'],
  ['jwt', 'token', 'bearer'],
  ['cve', 'vulnerability', 'vulnerabilities', 'patch', 'patches'],
  ['cost', 'costs', 'pricing', 'finops', 'spend'],
  ['diagram', 'diagrams', 'drawing', 'architecture diagram', 'c4', 'archimate'],
  ['vm', 'virtual machine', 'vmware', 'hyper-v', 'esxi'],
  ['firewall', 'nsg', 'security group', 'acl'],
  ['vpn', 'ipsec', 'site-to-site'],
  ['ip', 'ipv4', 'ipv6', 'address'],
  ['log', 'logs', 'logging', 'syslog'],
  ['sla', 'slo', 'uptime', 'availability', 'error budget'],
  ['gpo', 'group policy'],
  ['powershell', 'pwsh', 'ps1'],
  ['bash', 'shell', 'linux command'],
  ['sap', 's4hana', 's/4hana'],
  ['llm', 'ai', 'gpt', 'tokens', 'prompt'],
]

const MAP = new Map<string, string[]>()
for (const group of SYNONYM_GROUPS) for (const w of group) MAP.set(w, [...new Set([...(MAP.get(w) ?? []), ...group.filter((x) => x !== w)])])

/** Other words that mean the same as `word` (empty when there are none). */
export const synonymsOf = (word: string): string[] => MAP.get(word.toLowerCase()) ?? []
