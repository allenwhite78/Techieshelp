/**
 * MQTT topic design: naming checks, wildcard matching, and least-privilege ACLs for
 * Mosquitto and AWS IoT Core.
 */
export type Topic = { pattern: string; desc: string; qos: 0 | 1 | 2; retain: boolean; pub: string[]; sub: string[] }
export type Design = { roles: string[]; identity: string; topics: Topic[] }

export const SAMPLE: Design = {
  roles: ['device', 'backend', 'dashboard'],
  identity: 'device',
  topics: [
    { pattern: 'contoso/{site}/{device}/telemetry', desc: 'Sensor readings every minute', qos: 0, retain: false, pub: ['device'], sub: ['backend', 'dashboard'] },
    { pattern: 'contoso/{site}/{device}/status', desc: 'online/offline (Last Will and retained)', qos: 1, retain: true, pub: ['device'], sub: ['backend', 'dashboard'] },
    { pattern: 'contoso/{site}/{device}/cmd', desc: 'Commands to one device', qos: 1, retain: false, pub: ['backend'], sub: ['device'] },
    { pattern: 'contoso/{site}/{device}/cmd/ack', desc: 'Command results', qos: 1, retain: false, pub: ['device'], sub: ['backend'] },
    { pattern: 'contoso/{site}/broadcast', desc: 'Messages to every device at a site', qos: 1, retain: false, pub: ['backend'], sub: ['device'] },
  ],
}
export const EMPTY: Design = { roles: ['device', 'backend'], identity: 'device', topics: [{ pattern: '', desc: '', qos: 0, retain: false, pub: ['device'], sub: ['backend'] }] }

const PH = /\{([a-z0-9_-]+)\}/gi
export const placeholders = (p: string) => [...p.matchAll(PH)].map((m) => m[1])

export type Issue = { topic: number; level: 'error' | 'warn'; msg: string }
export function check(d: Design): Issue[] {
  const out: Issue[] = []
  d.topics.forEach((t, i) => {
    const p = t.pattern
    const add = (level: Issue['level'], msg: string) => out.push({ topic: i, level, msg })
    if (!p.trim()) { add('error', 'Empty topic'); return }
    if (p.startsWith('/')) add('warn', 'Starts with “/”, which creates an empty first level. Drop the leading slash.')
    if (p.endsWith('/')) add('warn', 'Ends with “/”, which creates an empty last level.')
    if (p.includes('//')) add('error', 'Contains “//”: an empty level.')
    if (/\s/.test(p)) add('warn', 'Contains spaces. They’re allowed but easy to get wrong in scripts; use - or _.')
    if (/[+#]/.test(p)) add('error', 'Contains + or #. Wildcards are for subscriptions; define concrete topics and let the ACL use wildcards.')
    if (p.startsWith('$')) add('error', 'Topics starting with $ are reserved for the broker ($SYS, $aws).')
    if (/[A-Z]/.test(p.replace(PH, ''))) add('warn', 'Mixed case. Topics are case-sensitive; lower case avoids “Telemetry” vs “telemetry” bugs.')
    if (p.split('/').length > 8) add('warn', `${p.split('/').length} levels. AWS IoT Core allows at most 7 slashes, so 8 levels; deep trees are hard to secure.`)
    if (new TextEncoder().encode(p).length > 256) add('warn', 'Longer than 256 bytes, the AWS IoT Core limit.')
    if (!t.pub.length) add('warn', 'Nobody can publish to this topic.')
    if (!t.sub.length) add('warn', 'Nobody subscribes to this topic.')
    if (t.retain && t.pub.includes(d.identity) && /cmd|command/i.test(p)) add('warn', 'Retained commands are replayed to devices when they reconnect; make sure that’s intended.')
    if (t.qos === 2) add('warn', 'QoS 2 is slow and AWS IoT Core doesn’t support it. QoS 1 with idempotent handling usually does the job.')
    if (t.pub.includes(d.identity) && !placeholders(p).includes(d.identity)) add('warn', `${d.identity} clients publish here, but the topic has no {${d.identity}} level, so one ${d.identity} can impersonate another.`)
  })
  return out
}

/** Does an MQTT subscription filter match a topic? */
export function matches(filter: string, topic: string): boolean {
  const f = filter.split('/'), t = topic.split('/')
  // Broker topics such as $SYS never match a filter that starts with a wildcard (MQTT 5.0 §4.7.2).
  if (topic.startsWith('$') && /^[+#]/.test(filter)) return false
  for (let i = 0; i < f.length; i++) {
    if (f[i] === '#') return true
    if (i >= t.length) return false
    if (f[i] !== '+' && f[i] !== t[i]) return false
  }
  return f.length === t.length
}

const mosq = (p: string, identity: string) => p.replace(PH, (_, n: string) => (n === identity ? '%c' : '+'))
const wildcard = (p: string) => p.replace(PH, '+')
const aws = (p: string, identity: string, filter: boolean) => p.replace(PH, (_, n: string) => (n === identity ? '${iot:Connection.Thing.ThingName}' : filter ? '+' : '*'))

/** Mosquitto ACL: the identity role uses patterns (%c = client ID), other roles get users. */
export function mosquittoAcl(d: Design): string {
  const lines = ['# Mosquitto ACL file (acl_file in mosquitto.conf)', `# ${d.identity} clients must connect with their ${d.identity} ID as the client ID.`, '']
  lines.push(`# ${d.identity}: only its own topics`)
  for (const t of d.topics) {
    const r = t.pub.includes(d.identity), s = t.sub.includes(d.identity)
    if (!r && !s) continue
    lines.push(`pattern ${r && s ? 'readwrite' : r ? 'write' : 'read'} ${mosq(t.pattern, d.identity)}`)
  }
  for (const role of d.roles.filter((x) => x !== d.identity)) {
    lines.push('', `user ${role}`)
    for (const t of d.topics) {
      const w = t.pub.includes(role), r = t.sub.includes(role)
      if (w || r) lines.push(`topic ${w && r ? 'readwrite' : w ? 'write' : 'read'} ${wildcard(t.pattern)}`)
    }
  }
  return lines.join('\n') + '\n'
}

/** AWS IoT Core policy for the identity role (devices registered as things). */
export function awsPolicy(d: Design, region = 'eu-west-2', account = '123456789012'): string {
  const arn = (kind: string, p: string) => `arn:aws:iot:${region}:${account}:${kind}/${p}`
  const mine = d.topics.filter((t) => t.pub.includes(d.identity) || t.sub.includes(d.identity))
  const statements = [
    { Effect: 'Allow', Action: 'iot:Connect', Resource: arn('client', '${iot:Connection.Thing.ThingName}'), Condition: { Bool: { 'iot:Connection.Thing.IsAttached': 'true' } } },
    { Effect: 'Allow', Action: 'iot:Publish', Resource: mine.filter((t) => t.pub.includes(d.identity)).map((t) => arn('topic', aws(t.pattern, d.identity, false))) },
    { Effect: 'Allow', Action: 'iot:Subscribe', Resource: mine.filter((t) => t.sub.includes(d.identity)).map((t) => arn('topicfilter', aws(t.pattern, d.identity, true))) },
    { Effect: 'Allow', Action: 'iot:Receive', Resource: mine.filter((t) => t.sub.includes(d.identity)).map((t) => arn('topic', aws(t.pattern, d.identity, false))) },
  ].filter((s) => !Array.isArray(s.Resource) || s.Resource.length)
  return JSON.stringify({ Version: '2012-10-17', Statement: statements }, null, 2) + '\n'
}

export function examples(d: Design): string {
  const out = ['# Subscribe (mosquitto_sub) and publish (mosquitto_pub) examples', '']
  for (const role of d.roles.filter((r) => r !== d.identity)) {
    const subs = d.topics.filter((t) => t.sub.includes(role))
    if (!subs.length) continue
    out.push(`# ${role}`)
    for (const t of subs) out.push(`mosquitto_sub -h broker.example.com -p 8883 --cafile ca.crt -u ${role} -P "$MQTT_PASSWORD" -q ${t.qos} -t '${wildcard(t.pattern)}' -v`)
    out.push('')
  }
  const pub = d.topics.find((t) => t.pub.includes(d.identity))
  if (pub) {
    const concrete = pub.pattern.replace(PH, (_, n: string) => (n === d.identity ? 'sensor-0042' : `${n}-01`))
    out.push(`# a ${d.identity} (client ID sensor-0042)`, `mosquitto_pub -h broker.example.com -p 8883 --cafile ca.crt --cert sensor-0042.crt --key sensor-0042.key -i sensor-0042 -q ${pub.qos}${pub.retain ? ' -r' : ''} -t '${concrete}' -m '{"t":21.4}'`)
  }
  return out.join('\n') + '\n'
}

/** Which topics a client of each role could see, for a test topic. */
export function whoCanSee(d: Design, topic: string): { role: string; via: string }[] {
  const out: { role: string; via: string }[] = []
  for (const t of d.topics) {
    if (!matches(wildcard(t.pattern), topic)) continue
    for (const role of t.sub) out.push({ role, via: t.pattern })
  }
  return out
}
