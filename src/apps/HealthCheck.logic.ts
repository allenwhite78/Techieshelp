/** Load balancer health checks: detection and recovery times, plus matching settings per platform. Pure functions. */

export type Platform = 'azure-lb' | 'app-gateway' | 'aws-alb' | 'aws-nlb' | 'haproxy' | 'nginx' | 'f5'
export type Inputs = { platform: Platform; protocol: 'http' | 'https' | 'tcp'; port: number; path: string; interval: number; timeout: number; unhealthy: number; healthy: number; drain: number }

export const DEFAULTS: Inputs = { platform: 'aws-alb', protocol: 'http', port: 8080, path: '/healthz', interval: 10, timeout: 5, unhealthy: 3, healthy: 2, drain: 30 }

export const PLATFORMS: Record<Platform, { name: string; interval: [number, number]; timeout?: [number, number]; unhealthy: [number, number]; healthy?: [number, number]; note: string }> = {
  'azure-lb': { name: 'Azure Load Balancer', interval: [5, 2147483646], unhealthy: [1, 2147483647], note: 'Probe threshold sets failures before marking down; a single success marks it up again. No separate timeout.' },
  'app-gateway': { name: 'Azure Application Gateway', interval: [1, 86400], timeout: [1, 86400], unhealthy: [1, 20], note: 'Healthy again after one successful probe.' },
  'aws-alb': { name: 'AWS Application Load Balancer', interval: [5, 300], timeout: [2, 120], unhealthy: [2, 10], healthy: [2, 10], note: 'Timeout must be less than the interval.' },
  'aws-nlb': { name: 'AWS Network Load Balancer', interval: [5, 300], timeout: [2, 120], unhealthy: [2, 10], healthy: [2, 10], note: 'Checks come from several places at once, so targets see more of them than the interval suggests.' },
  haproxy: { name: 'HAProxy', interval: [1, 3600], timeout: [1, 3600], unhealthy: [1, 100], healthy: [1, 100], note: 'inter, fall and rise on the server line; timeout check sets the probe timeout.' },
  nginx: { name: 'Nginx (open source)', interval: [1, 3600], unhealthy: [1, 100], note: 'Open-source Nginx only has passive checks: max_fails failures within fail_timeout takes a server out for fail_timeout.' },
  f5: { name: 'F5 BIG-IP', interval: [1, 86400], timeout: [1, 86400], unhealthy: [1, 1000], note: 'F5 marks a member down when no good response arrives within the timeout (usually 3 × interval + 1).' },
}

export type Issue = { level: 'error' | 'warn'; msg: string }

export function check(i: Inputs): Issue[] {
  const p = PLATFORMS[i.platform]
  const out: Issue[] = []
  const range = (v: number, r: [number, number] | undefined, what: string) => { if (r && (v < r[0] || v > r[1])) out.push({ level: 'error', msg: `${p.name}: ${what} must be ${r[0]}–${r[1]}.` }) }
  range(i.interval, p.interval, 'interval (seconds)')
  range(i.timeout, p.timeout, 'timeout (seconds)')
  range(i.unhealthy, p.unhealthy, 'unhealthy threshold')
  range(i.healthy, p.healthy, 'healthy threshold')
  if (p.timeout && i.timeout >= i.interval && i.platform !== 'f5') out.push({ level: 'error', msg: 'The timeout must be shorter than the interval, or probes overlap.' })
  if (i.platform === 'aws-alb' && i.protocol === 'tcp') out.push({ level: 'error', msg: 'An Application Load Balancer can only check over HTTP or HTTPS. Use a Network Load Balancer for TCP checks.' })
  if (i.platform === 'app-gateway' && i.protocol === 'tcp') out.push({ level: 'error', msg: 'This writes HTTP and HTTPS probes for Application Gateway. Choose one of those.' })
  if (!(i.port >= 1 && i.port <= 65535)) out.push({ level: 'error', msg: 'Port must be 1–65535.' })
  if (i.protocol !== 'tcp' && !/^\/[\w\-./?=&%]*$/.test(i.path)) out.push({ level: 'error', msg: 'The path must start with /.' })
  if (i.unhealthy === 1 && i.platform !== 'nginx') out.push({ level: 'warn', msg: 'A threshold of 1 removes a backend after a single slow response, which causes flapping. Use 2 or 3.' })
  if (i.protocol !== 'tcp' && i.path === '/') out.push({ level: 'warn', msg: 'Probing / often hits a heavy page or a redirect. Use a light endpoint such as /healthz that checks the app’s own dependencies.' })
  if (i.protocol === 'tcp') out.push({ level: 'warn', msg: 'A TCP check only proves the port is open, not that the app works. Use HTTP where you can.' })
  return out
}

export function timings(i: Inputs) {
  const timeoutOrInterval = PLATFORMS[i.platform].timeout ? i.timeout : 0
  // worst case: the backend fails just after a successful probe
  const detectBest = (i.unhealthy - 1) * i.interval + timeoutOrInterval
  const detectWorst = i.unhealthy * i.interval + timeoutOrInterval
  const healthyN = PLATFORMS[i.platform].healthy ? i.healthy : 1
  const recover = healthyN * i.interval
  const probesPerMin = 60 / i.interval
  return { detectBest, detectWorst, recover, probesPerMin }
}

export function config(i: Inputs): string {
  const proto = i.protocol.toUpperCase()
  switch (i.platform) {
    case 'azure-lb':
      return `az network lb probe create --resource-group rg-app --lb-name lb-app --name probe-app \\\n  --protocol ${i.protocol === 'tcp' ? 'Tcp' : i.protocol === 'https' ? 'Https' : 'Http'} --port ${i.port}${i.protocol !== 'tcp' ? ` --path ${i.path}` : ''} \\\n  --interval ${i.interval} --probe-threshold ${i.unhealthy}`
    case 'app-gateway':
      return `az network application-gateway probe create --resource-group rg-app --gateway-name agw-app --name probe-app \\\n  --protocol ${i.protocol === 'https' ? 'Https' : 'Http'} --host-name-from-http-settings true --path ${i.path} \\\n  --interval ${i.interval} --timeout ${i.timeout} --threshold ${i.unhealthy}\n# Connection draining on the backend HTTP settings:\naz network application-gateway http-settings update --resource-group rg-app --gateway-name agw-app --name settings-app \\\n  --connection-draining-timeout ${i.drain} --enable-probe true --probe probe-app`
    case 'aws-alb':
    case 'aws-nlb':
      return `aws elbv2 modify-target-group --target-group-arn arn:aws:elasticloadbalancing:eu-west-2:111122223333:targetgroup/app/0123456789abcdef \\\n  --health-check-protocol ${proto} --health-check-port ${i.port}${i.protocol !== 'tcp' ? ` --health-check-path ${i.path}` : ''} \\\n  --health-check-interval-seconds ${i.interval} --health-check-timeout-seconds ${i.timeout} \\\n  --healthy-threshold-count ${i.healthy} --unhealthy-threshold-count ${i.unhealthy}${i.platform === 'aws-alb' && i.protocol !== 'tcp' ? ' \\\n  --matcher HttpCode=200-299' : ''}\n\naws elbv2 modify-target-group-attributes --target-group-arn arn:aws:elasticloadbalancing:eu-west-2:111122223333:targetgroup/app/0123456789abcdef \\\n  --attributes Key=deregistration_delay.timeout_seconds,Value=${i.drain}`
    case 'haproxy':
      return `backend be_app\n${i.protocol === 'tcp' ? '    option tcp-check' : `    option httpchk\n    http-check send meth GET uri ${i.path} ver HTTP/1.1 hdr Host app.example.com\n    http-check expect status 200-399`}\n    timeout check ${i.timeout}s\n    default-server inter ${i.interval}s fall ${i.unhealthy} rise ${i.healthy}\n    server app1 10.0.1.11:${i.port} check${i.protocol === 'https' ? ' check-ssl verify none' : ''}\n    server app2 10.0.1.12:${i.port} check${i.protocol === 'https' ? ' check-ssl verify none' : ''}\n# Drain a server gracefully: echo "set server be_app/app1 state drain" | socat stdio /run/haproxy/admin.sock`
    case 'nginx':
      return `upstream app {\n    # passive checks: ${i.unhealthy} failed requests within ${i.interval}s takes a server out for ${i.interval}s\n    server 10.0.1.11:${i.port} max_fails=${i.unhealthy} fail_timeout=${i.interval}s;\n    server 10.0.1.12:${i.port} max_fails=${i.unhealthy} fail_timeout=${i.interval}s;\n}\n\nserver {\n    location / {\n        proxy_pass http://app;\n        proxy_next_upstream error timeout http_502 http_503 http_504;\n        proxy_connect_timeout ${i.timeout || 5}s;\n    }\n}\n# Active health checks (health_check directive) need NGINX Plus.`
    case 'f5':
      return `create ltm monitor ${i.protocol === 'tcp' ? 'tcp' : i.protocol} mon_app {\n    interval ${i.interval}\n    timeout ${i.timeout}\n${i.protocol !== 'tcp' ? `    send "GET ${i.path} HTTP/1.1\\r\\nHost: app.example.com\\r\\nConnection: Close\\r\\n\\r\\n"\n    recv "200 OK"\n` : ''}}\nmodify ltm pool pool_app monitor mon_app\n# F5 recommends timeout = (3 × interval) + 1, i.e. ${3 * i.interval + 1}`
  }
}
