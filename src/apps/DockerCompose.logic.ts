/**
 * docker-compose.yml from a list of services, following the current Compose Specification
 * (no top-level `version:`, which Compose now ignores and warns about).
 */
import { stringify } from 'yaml'
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'January 2027'
export const STANDARDS = ['Compose Specification']
export const SOURCES: Source[] = [
  { label: 'Compose file reference', url: 'https://docs.docker.com/reference/compose-file/' },
  { label: 'Compose: interpolation', url: 'https://docs.docker.com/reference/compose-file/interpolation/' },
  { label: 'postgres image', url: 'https://hub.docker.com/_/postgres' },
  { label: 'mysql image', url: 'https://hub.docker.com/_/mysql' },
  { label: 'rabbitmq image', url: 'https://hub.docker.com/_/rabbitmq' },
]

export type Service = {
  name: string
  image: string
  build: string // build context; used instead of image when set
  ports: string // "8080:80" per line
  env: string // KEY=value per line
  envFile: string
  volumes: string // "data:/var/lib/postgresql/data" or "./site:/usr/share/nginx/html:ro"
  dependsOn: string // service names, comma separated
  restart: '' | 'no' | 'always' | 'unless-stopped' | 'on-failure'
  healthcheck: string // command, e.g. pg_isready -U app
  command: string
  networks: string
  memLimit: string // e.g. 512M
}

export const emptyService = (name = 'app'): Service => ({ name, image: '', build: '', ports: '', env: '', envFile: '', volumes: '', dependsOn: '', restart: 'unless-stopped', healthcheck: '', command: '', networks: '', memLimit: '' })

export const PRESETS: Record<string, { label: string; service: Partial<Service> }> = {
  postgres: { label: 'PostgreSQL', service: { name: 'db', image: 'postgres:17', env: 'POSTGRES_USER=app\nPOSTGRES_DB=app\nPOSTGRES_PASSWORD=${POSTGRES_PASSWORD}', volumes: 'pgdata:/var/lib/postgresql/data', healthcheck: 'pg_isready -h 127.0.0.1 -U app -d app' } },
  mysql: { label: 'MySQL', service: { name: 'mysql', image: 'mysql:8.4', env: 'MYSQL_DATABASE=app\nMYSQL_USER=app\nMYSQL_PASSWORD=${MYSQL_PASSWORD}\nMYSQL_ROOT_PASSWORD=${MYSQL_ROOT_PASSWORD}', volumes: 'mysqldata:/var/lib/mysql', healthcheck: 'mysqladmin ping -h 127.0.0.1' } },
  redis: { label: 'Redis', service: { name: 'redis', image: 'redis:8-alpine', command: 'redis-server --appendonly yes', volumes: 'redisdata:/data', healthcheck: 'redis-cli ping' } },
  mongo: { label: 'MongoDB', service: { name: 'mongo', image: 'mongo:8', env: 'MONGO_INITDB_ROOT_USERNAME=root\nMONGO_INITDB_ROOT_PASSWORD=${MONGO_PASSWORD}', volumes: 'mongodata:/data/db' } },
  rabbitmq: { label: 'RabbitMQ', service: { name: 'rabbitmq', image: 'rabbitmq:4-management', ports: '127.0.0.1:15672:15672', volumes: 'rabbitdata:/var/lib/rabbitmq', healthcheck: 'rabbitmq-diagnostics -q ping' } },
  nginx: { label: 'Nginx', service: { name: 'nginx', image: 'nginx:1.30-alpine', ports: '80:80\n443:443', volumes: './nginx.conf:/etc/nginx/conf.d/default.conf:ro' } },
  app: { label: 'Your app (build)', service: { name: 'web', build: '.', ports: '8080:8080', env: 'NODE_ENV=production', envFile: '.env' } },
  adminer: { label: 'Adminer', service: { name: 'adminer', image: 'adminer:5', ports: '127.0.0.1:8081:8080' } },
}

export const SAMPLE: Service[] = [
  { ...emptyService('web'), build: '.', ports: '8080:8080', env: 'DATABASE_URL=postgres://app:${POSTGRES_PASSWORD}@db:5432/app\nREDIS_URL=redis://redis:6379', dependsOn: 'db, redis', healthcheck: 'wget -qO- http://localhost:8080/healthz || exit 1', memLimit: '512M' },
  { ...emptyService(), ...PRESETS.postgres.service } as Service,
  { ...emptyService(), ...PRESETS.redis.service } as Service,
]

const lines = (s: string) => (s ?? '').split('\n').map((x) => x.trim()).filter((x) => x && !x.startsWith('#'))
const list = (s: string) => (s ?? '').split(/[,\s]+/).map((x) => x.trim()).filter(Boolean)
const NAME = /^[a-z0-9][a-z0-9_.-]*$/
/** A volume source that is a path (bind mount) rather than a named volume. */
const isBind = (src: string) => /^[./~]|^[A-Za-z]:[\\/]|^\$\{/.test(src)
/** The part before the container path, keeping a Windows drive letter and a ${VAR:-default} whole. */
const volumeSource = (v: string) => /^(?:[A-Za-z]:[\\/][^:]*|\$\{[^}]*\}[^:]*|[^:]*)/.exec(v)![0]
/** A lone $NAME: Compose swaps it for a variable before the container sees it. */
const LONE_DOLLAR = /(?<!\$)(?:\$\$)*\$(?=[A-Za-z_])/

export function parsePort(p: string): { host?: string; container: string; ip?: string } | null {
  const m = /^(?:(\d{1,3}(?:\.\d{1,3}){3}|\[[0-9a-f:]+\]):)?(?:(\d{1,5}(?:-\d{1,5})?):)?(\d{1,5}(?:-\d{1,5})?)(?:\/(tcp|udp))?$/i.exec(p.trim())
  return m ? { ip: m[1], host: m[2], container: m[3] } : null
}

export type Issue = { level: 'error' | 'warn'; service?: string; msg: string }

export function check(services: Service[]): Issue[] {
  const out: Issue[] = []
  const names = services.map((s) => s.name)
  const hostPorts = new Map<string, string>()
  for (const s of services) {
    const e = (msg: string) => out.push({ level: 'error', service: s.name, msg })
    const w = (msg: string) => out.push({ level: 'warn', service: s.name, msg })
    if (!NAME.test(s.name)) e('Service names are lower-case letters, numbers, - _ and .')
    if (names.filter((n) => n === s.name).length > 1) e(`Two services are called “${s.name}”.`)
    if (!s.image.trim() && !s.build.trim()) e('Give an image or a build context.')
    if (/:latest$/.test(s.image) || (s.image && !s.build && !/[:@]/.test(s.image.split('/').pop()!))) w('Pin an image version (e.g. postgres:17) so a pull doesn’t silently upgrade it.')
    for (const p of lines(s.ports)) {
      const r = parsePort(p)
      if (!r) { e(`Port “${p}” should look like 8080:80 or 127.0.0.1:5432:5432.`); continue }
      if (r.host) {
        const key = `${r.ip ?? '0.0.0.0'}:${r.host}`
        if (hostPorts.has(key)) e(`Host port ${r.host} is already used by ${hostPorts.get(key)}.`)
        hostPorts.set(key, s.name)
        if (!r.ip && ['5432', '3306', '6379', '27017', '1433', '9200'].includes(r.host)) w(`Port ${r.host} is published on every interface: use 127.0.0.1:${r.host}:${r.container}, or drop it if only other containers need it.`)
      }
    }
    for (const v of lines(s.env)) if (!/^[A-Za-z_][A-Za-z0-9_]*=/.test(v)) e(`Environment line “${v}” should be KEY=value.`)
    if (lines(s.env).some((v) => /(PASSWORD|SECRET|TOKEN|API_KEY)=(?!\$\{)./i.test(v))) w('A password or key is written in plain text: use ${VARIABLE} and put the value in a .env file that isn’t committed.')
    for (const [what, text] of [['environment', s.env], ['command', s.command], ['health check', s.healthcheck]] as const) if (LONE_DOLLAR.test(text)) w(`The ${what} has a $ that Compose will read as a variable. Write $$ for a real dollar sign, or ${'$'}{NAME} if you mean a variable.`)
    for (const v of lines(s.volumes)) if (!/^[^:]+:[^:]+(:(ro|rw|z|Z|ro,z|ro,Z))?$/.test(v) && !/^[A-Za-z]:\\[^:]*:[^:]+/.test(v)) e(`Volume “${v}” should be source:/path or source:/path:ro.`)
    for (const d of list(s.dependsOn)) {
      if (!names.includes(d)) e(`Depends on “${d}”, which isn’t a service here.`)
      if (d === s.name) e('A service can’t depend on itself.')
    }
    if (s.memLimit && !/^\d+(\.\d+)?[bkmg]?$/i.test(s.memLimit)) e('Memory limit like 512M or 1G.')
  }
  // dependency cycles
  const deps = Object.fromEntries(services.map((s) => [s.name, list(s.dependsOn)]))
  const seen = new Set<string>(), stack = new Set<string>()
  const visit = (n: string): boolean => {
    if (stack.has(n)) return true
    if (seen.has(n)) return false
    seen.add(n); stack.add(n)
    const c = (deps[n] ?? []).some(visit)
    stack.delete(n)
    return c
  }
  if (names.some(visit)) out.push({ level: 'error', msg: 'The depends_on links go round in a circle.' })
  return out
}

export function generate(services: Service[], project: string): string {
  const named = new Set<string>(), nets = new Set<string>()
  const byName = Object.fromEntries(services.map((s) => [s.name, s]))
  const doc: Record<string, unknown> = { ...(project ? { name: project } : {}), services: {} }
  for (const s of services) {
    const env = lines(s.env)
    const vols = lines(s.volumes)
    for (const v of vols) { const src = volumeSource(v); if (!isBind(src)) named.add(src) }
    for (const n of list(s.networks)) nets.add(n)
    const deps = list(s.dependsOn).filter((d) => byName[d])
    ;(doc.services as Record<string, unknown>)[s.name] = {
      ...(s.build.trim() ? { build: s.build.trim() } : { image: s.image.trim() }),
      ...(s.build.trim() && s.image.trim() ? { image: s.image.trim() } : {}),
      // RabbitMQ names its data folder after the host, so a random name loses the queues when the container is replaced
      ...(/(^|\/)rabbitmq:/.test(s.image) ? { hostname: s.name } : {}),
      ...(s.restart ? { restart: s.restart } : {}),
      ...(s.command.trim() ? { command: s.command.trim() } : {}),
      ...(lines(s.ports).length ? { ports: lines(s.ports) } : {}),
      ...(s.envFile.trim() ? { env_file: s.envFile.trim() } : {}),
      ...(env.length ? { environment: Object.fromEntries(env.map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])) } : {}),
      ...(vols.length ? { volumes: vols } : {}),
      ...(deps.length ? { depends_on: Object.fromEntries(deps.map((d) => [d, { condition: byName[d].healthcheck.trim() ? 'service_healthy' : 'service_started' }])) } : {}),
      ...(s.healthcheck.trim() ? { healthcheck: { test: ['CMD-SHELL', s.healthcheck.trim()], interval: '10s', timeout: '5s', retries: 5, start_period: '20s' } } : {}),
      ...(list(s.networks).length ? { networks: list(s.networks) } : {}),
      ...(s.memLimit ? { deploy: { resources: { limits: { memory: s.memLimit.toUpperCase() } } } } : {}),
    }
  }
  if (named.size) doc.volumes = Object.fromEntries([...named].map((v) => [v, {}]))
  if (nets.size) doc.networks = Object.fromEntries([...nets].map((n) => [n, {}]))
  return stringify(doc, { lineWidth: 0, aliasDuplicateObjects: false, version: '1.1' })
}

/** Variables referenced as ${NAME} that belong in a .env file. */
export function envVars(services: Service[]): string[] {
  const all = services.flatMap((s) => [...`${s.env}\n${s.volumes}\n${s.ports}\n${s.command}\n${s.healthcheck}`.matchAll(/\$\{([A-Za-z_][A-Za-z0-9_]*)(?:[:?-][^}]*)?\}/g)].map((m) => m[1]))
  return [...new Set(all)]
}
