/**
 * TLS settings per server at Mozilla's modern / intermediate / old levels.
 * Based on Mozilla Server Side TLS guidelines v5.7 (last checked Dec 2026).
 */

export type Level = 'modern' | 'intermediate' | 'old'
export type Server = 'nginx' | 'apache' | 'haproxy' | 'caddy' | 'iis' | 'traefik'
export type Inputs = { level: Level; server: Server; hsts: boolean; hstsPreload: boolean; stapling: boolean; domain: string }

export const DEFAULTS: Inputs = { level: 'intermediate', server: 'nginx', hsts: true, hstsPreload: false, stapling: false, domain: 'www.example.com' }

const INTERMEDIATE = [
  'ECDHE-ECDSA-AES128-GCM-SHA256', 'ECDHE-RSA-AES128-GCM-SHA256', 'ECDHE-ECDSA-AES256-GCM-SHA384', 'ECDHE-RSA-AES256-GCM-SHA384',
  'ECDHE-ECDSA-CHACHA20-POLY1305', 'ECDHE-RSA-CHACHA20-POLY1305', 'DHE-RSA-AES128-GCM-SHA256', 'DHE-RSA-AES256-GCM-SHA384', 'DHE-RSA-CHACHA20-POLY1305',
]
const OLD = [
  ...INTERMEDIATE,
  'ECDHE-ECDSA-AES128-SHA256', 'ECDHE-RSA-AES128-SHA256', 'ECDHE-ECDSA-AES128-SHA', 'ECDHE-RSA-AES128-SHA', 'ECDHE-ECDSA-AES256-SHA384', 'ECDHE-RSA-AES256-SHA384',
  'ECDHE-ECDSA-AES256-SHA', 'ECDHE-RSA-AES256-SHA', 'DHE-RSA-AES128-SHA256', 'DHE-RSA-AES256-SHA256', 'AES128-GCM-SHA256', 'AES256-GCM-SHA384', 'AES128-SHA256', 'AES256-SHA256', 'AES128-SHA', 'AES256-SHA', 'DES-CBC3-SHA',
]

export const LEVELS: Record<Level, { protocols: string[]; ciphers: string[]; clients: string; certKey: string }> = {
  modern: { protocols: ['TLSv1.3'], ciphers: [], clients: 'Firefox 63, Android 10, Chrome 70, Edge 75, Safari 12.1 and newer', certKey: 'ECDSA P-256' },
  intermediate: { protocols: ['TLSv1.2', 'TLSv1.3'], ciphers: INTERMEDIATE, clients: 'Firefox 27, Android 4.4.2, Chrome 31, Edge, IE 11 on Windows 7, Java 8u31, OpenSSL 1.0.1, Safari 9 and newer', certKey: 'RSA 2048 or ECDSA P-256' },
  old: { protocols: ['TLSv1', 'TLSv1.1', 'TLSv1.2', 'TLSv1.3'], ciphers: OLD, clients: 'Very old clients such as IE 8 on Windows XP and Java 6. Only for services that must support them.', certKey: 'RSA 2048' },
}

/** OpenSSL to IANA names, for Windows Schannel. DHE suites are left out on Windows (not worth enabling). */
const IANA: Record<string, string> = {
  'ECDHE-ECDSA-AES128-GCM-SHA256': 'TLS_ECDHE_ECDSA_WITH_AES_128_GCM_SHA256',
  'ECDHE-RSA-AES128-GCM-SHA256': 'TLS_ECDHE_RSA_WITH_AES_128_GCM_SHA256',
  'ECDHE-ECDSA-AES256-GCM-SHA384': 'TLS_ECDHE_ECDSA_WITH_AES_256_GCM_SHA384',
  'ECDHE-RSA-AES256-GCM-SHA384': 'TLS_ECDHE_RSA_WITH_AES_256_GCM_SHA384',
  'ECDHE-ECDSA-CHACHA20-POLY1305': 'TLS_ECDHE_ECDSA_WITH_CHACHA20_POLY1305_SHA256',
  'ECDHE-RSA-CHACHA20-POLY1305': 'TLS_ECDHE_RSA_WITH_CHACHA20_POLY1305_SHA256',
  'ECDHE-ECDSA-AES128-SHA256': 'TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA256',
  'ECDHE-RSA-AES128-SHA256': 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA256',
  'ECDHE-ECDSA-AES256-SHA384': 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA384',
  'ECDHE-RSA-AES256-SHA384': 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA384',
  'ECDHE-ECDSA-AES128-SHA': 'TLS_ECDHE_ECDSA_WITH_AES_128_CBC_SHA',
  'ECDHE-RSA-AES128-SHA': 'TLS_ECDHE_RSA_WITH_AES_128_CBC_SHA',
  'ECDHE-ECDSA-AES256-SHA': 'TLS_ECDHE_ECDSA_WITH_AES_256_CBC_SHA',
  'ECDHE-RSA-AES256-SHA': 'TLS_ECDHE_RSA_WITH_AES_256_CBC_SHA',
  'AES128-GCM-SHA256': 'TLS_RSA_WITH_AES_128_GCM_SHA256',
  'AES256-GCM-SHA384': 'TLS_RSA_WITH_AES_256_GCM_SHA384',
  'AES128-SHA256': 'TLS_RSA_WITH_AES_128_CBC_SHA256',
  'AES256-SHA256': 'TLS_RSA_WITH_AES_256_CBC_SHA256',
  'AES128-SHA': 'TLS_RSA_WITH_AES_128_CBC_SHA',
  'AES256-SHA': 'TLS_RSA_WITH_AES_256_CBC_SHA',
  'DES-CBC3-SHA': 'TLS_RSA_WITH_3DES_EDE_CBC_SHA',
}
const TLS13_IANA = ['TLS_AES_256_GCM_SHA384', 'TLS_AES_128_GCM_SHA256', 'TLS_CHACHA20_POLY1305_SHA256']

const hstsValue = (i: Inputs) => `max-age=63072000${i.hstsPreload ? '; includeSubDomains; preload' : ''}`
const usesDhe = (l: Level) => LEVELS[l].ciphers.some((c) => c.startsWith('DHE'))
const DH = 'curl https://ssl-config.mozilla.org/ffdhe2048.txt > /etc/ssl/ffdhe2048.pem'

export function generate(i: Inputs): string {
  const L = LEVELS[i.level]
  const d = i.domain.trim() || 'www.example.com'
  const ciphers = L.ciphers.join(':')
  switch (i.server) {
    case 'nginx':
      return [
        `# Nginx: Mozilla ${i.level} profile`,
        ...(usesDhe(i.level) ? [`# DHE needs parameters: ${DH}`] : []),
        'server {',
        '    listen 443 ssl;',
        '    listen [::]:443 ssl;',
        '    http2 on;',
        `    server_name ${d};`,
        '',
        `    ssl_certificate     /etc/ssl/${d}/fullchain.pem;`,
        `    ssl_certificate_key /etc/ssl/${d}/privkey.pem;`,
        '    ssl_session_timeout 1d;',
        '    ssl_session_cache shared:MozSSL:10m;',
        '    ssl_session_tickets off;',
        '',
        `    ssl_protocols ${L.protocols.join(' ')};`,
        ...(ciphers ? [`    ssl_ciphers ${ciphers};`] : []),
        `    ssl_prefer_server_ciphers ${i.level === 'old' ? 'on' : 'off'};`,
        ...(usesDhe(i.level) ? ['    ssl_dhparam /etc/ssl/ffdhe2048.pem;'] : []),
        ...(i.hsts ? ['', `    add_header Strict-Transport-Security "${hstsValue(i)}" always;`] : []),
        ...(i.stapling ? ['', '    ssl_stapling on;', '    ssl_stapling_verify on;', '    resolver 1.1.1.1 9.9.9.9 valid=300s;'] : []),
        '}',
        '',
        'server {',
        '    listen 80;',
        '    listen [::]:80;',
        `    server_name ${d};`,
        '    return 301 https://$host$request_uri;',
        '}',
      ].join('\n')
    case 'apache':
      return [
        `# Apache 2.4: Mozilla ${i.level} profile (needs mod_ssl, mod_headers, mod_socache_shmcb)`,
        ...(usesDhe(i.level) ? [`# DHE needs parameters: ${DH} and append them to the certificate file, or use SSLOpenSSLConfCmd`] : []),
        '<VirtualHost *:80>',
        `    ServerName ${d}`,
        `    Redirect permanent / https://${d}/`,
        '</VirtualHost>',
        '',
        '<VirtualHost *:443>',
        `    ServerName ${d}`,
        '    SSLEngine on',
        `    SSLCertificateFile      /etc/ssl/${d}/fullchain.pem`,
        `    SSLCertificateKeyFile   /etc/ssl/${d}/privkey.pem`,
        '    Protocols h2 http/1.1',
        ...(i.hsts ? [`    Header always set Strict-Transport-Security "${hstsValue(i)}"`] : []),
        '</VirtualHost>',
        '',
        `SSLProtocol             ${apacheProtocols(i.level)}`,
        ...(ciphers ? [`SSLCipherSuite          ${ciphers}`] : []),
        `SSLHonorCipherOrder     ${i.level === 'old' ? 'on' : 'off'}`,
        'SSLSessionTickets       off',
        ...(i.stapling ? ['', 'SSLUseStapling On', 'SSLStaplingCache "shmcb:logs/ssl_stapling(32768)"'] : []),
      ].join('\n')
    case 'haproxy':
      return [
        `# HAProxy 2.x: Mozilla ${i.level} profile`,
        'global',
        ...(ciphers ? [`    ssl-default-bind-ciphers ${ciphers}`] : []),
        `    ssl-default-bind-ciphersuites TLS_AES_128_GCM_SHA256:TLS_AES_256_GCM_SHA384:TLS_CHACHA20_POLY1305_SHA256`,
        `    ssl-default-bind-options prefer-client-ciphers no-tls-tickets ${haproxyMin(i.level)}`,
        ...(usesDhe(i.level) ? [`    ssl-dh-param-file /etc/ssl/ffdhe2048.pem   # ${DH}`] : []),
        '',
        'frontend https-in',
        `    bind :443 ssl crt /etc/haproxy/certs/${d}.pem alpn h2,http/1.1`,
        '    bind :80',
        '    http-request redirect scheme https unless { ssl_fc }',
        ...(i.hsts ? [`    http-response set-header Strict-Transport-Security "${hstsValue(i)}"`] : []),
        '    default_backend app',
      ].join('\n')
    case 'caddy':
      return [
        `# Caddy: HTTPS, redirects and certificates are automatic. ${i.level === 'old' ? 'Caddy cannot enable TLS 1.0/1.1; the closest is TLS 1.2.' : ''}`.trim(),
        `${d} {`,
        '    tls {',
        `        protocols ${i.level === 'modern' ? 'tls1.3' : 'tls1.2 tls1.3'}`,
        '    }',
        ...(i.hsts ? [`    header Strict-Transport-Security "${hstsValue(i)}"`] : []),
        '    reverse_proxy localhost:8080',
        '}',
      ].join('\n')
    case 'traefik':
      return [
        `# Traefik v3 dynamic configuration (tls options), Mozilla ${i.level} profile`,
        'tls:',
        '  options:',
        '    default:',
        `      minVersion: ${i.level === 'modern' ? 'VersionTLS13' : i.level === 'intermediate' ? 'VersionTLS12' : 'VersionTLS10'}`,
        ...(L.ciphers.length ? ['      cipherSuites:', ...L.ciphers.filter((c) => IANA[c]).map((c) => `        - ${IANA[c]}`)] : []),
        '      sniStrict: true',
        ...(i.hsts ? ['', 'http:', '  middlewares:', '    hsts:', '      headers:', '        stsSeconds: 63072000', `        stsIncludeSubdomains: ${i.hstsPreload}`, `        stsPreload: ${i.hstsPreload}`] : []),
      ].join('\n')
    case 'iis':
      return iis(i)
  }
}

function apacheProtocols(l: Level) {
  if (l === 'modern') return '-all +TLSv1.3'
  if (l === 'intermediate') return '-all +TLSv1.2 +TLSv1.3'
  return 'all -SSLv3'
}
function haproxyMin(l: Level) {
  return l === 'modern' ? 'ssl-min-ver TLSv1.3' : l === 'intermediate' ? 'ssl-min-ver TLSv1.2' : 'ssl-min-ver TLSv1.0'
}

function iis(i: Inputs) {
  const L = LEVELS[i.level]
  const on = (p: string) => L.protocols.includes(p)
  const proto = [['TLS 1.0', 'TLSv1'], ['TLS 1.1', 'TLSv1.1'], ['TLS 1.2', 'TLSv1.2'], ['TLS 1.3', 'TLSv1.3']] as const
  const suites = [...TLS13_IANA, ...L.ciphers.map((c) => IANA[c]).filter(Boolean)]
  return [
    `# Windows Server / IIS: Mozilla ${i.level} profile. Run as Administrator, then restart.`,
    '# TLS 1.3 needs Windows Server 2022 or later.',
    '$base = "HKLM:\\SYSTEM\\CurrentControlSet\\Control\\SecurityProviders\\SCHANNEL\\Protocols"',
    ...['SSL 2.0', 'SSL 3.0'].map((p) => `foreach ($side in "Server","Client") { New-Item "$base\\${p}\\$side" -Force | Out-Null; Set-ItemProperty "$base\\${p}\\$side" -Name Enabled -Value 0 -Type DWord; Set-ItemProperty "$base\\${p}\\$side" -Name DisabledByDefault -Value 1 -Type DWord }`),
    ...proto.map(([reg, p]) => `foreach ($side in "Server","Client") { New-Item "$base\\${reg}\\$side" -Force | Out-Null; Set-ItemProperty "$base\\${reg}\\$side" -Name Enabled -Value ${on(p) ? 1 : 0} -Type DWord; Set-ItemProperty "$base\\${reg}\\$side" -Name DisabledByDefault -Value ${on(p) ? 0 : 1} -Type DWord }`),
    '',
    '# Cipher suites: disable everything not in the profile, then enable in order',
    `$want = @(${suites.map((s) => `"${s}"`).join(', ')})`,
    'Get-TlsCipherSuite | Where-Object { $want -notcontains $_.Name } | ForEach-Object { Disable-TlsCipherSuite -Name $_.Name }',
    '$pos = 0; foreach ($s in $want) { Enable-TlsCipherSuite -Name $s -Position $pos -ErrorAction SilentlyContinue; $pos++ }',
    ...(i.hsts ? ['', '# HSTS (IIS 10 1709+): per site', `Import-Module IISAdministration`, `$site = Get-IISConfigSection -SectionPath "system.applicationHost/sites" | Get-IISConfigCollection | Get-IISConfigCollectionElement -ConfigAttribute @{name="Default Web Site"}`, `$hsts = Get-IISConfigElement -ConfigElement $site -ChildElementName "hsts"`, 'Set-IISConfigAttributeValue -ConfigElement $hsts -AttributeName "enabled" -AttributeValue $true', 'Set-IISConfigAttributeValue -ConfigElement $hsts -AttributeName "max-age" -AttributeValue 63072000', 'Set-IISConfigAttributeValue -ConfigElement $hsts -AttributeName "redirectHttpToHttps" -AttributeValue $true'] : []),
    '',
    '# Restart to apply Schannel changes',
    'Restart-Computer -Confirm',
  ].join('\n')
}

export function testCommands(i: Inputs) {
  const d = i.domain.trim() || 'www.example.com'
  return [
    `# Check what the server accepts`,
    `openssl s_client -connect ${d}:443 -tls1_2 </dev/null 2>/dev/null | grep -E "Protocol|Cipher"`,
    `openssl s_client -connect ${d}:443 -tls1_3 </dev/null 2>/dev/null | grep -E "Protocol|Cipher"`,
    `openssl s_client -connect ${d}:443 -tls1_1 </dev/null   # should fail unless you chose "old"`,
    `nmap --script ssl-enum-ciphers -p 443 ${d}`,
    `curl -sI https://${d} | grep -i strict-transport`,
  ].join('\n')
}
