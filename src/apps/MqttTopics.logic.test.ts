import { describe, expect, it } from 'vitest'
import { EMPTY, SAMPLE, awsPolicy, check, examples, matches, mosquittoAcl, whoCanSee } from './MqttTopics.logic'

describe('MQTT topics', () => {
  it('matches wildcards like a broker', () => {
    expect(matches('a/+/c', 'a/b/c')).toBe(true)
    expect(matches('a/+/c', 'a/b/d')).toBe(false)
    expect(matches('a/#', 'a/b/c')).toBe(true)
    expect(matches('a/#', 'a')).toBe(true)
    expect(matches('a/+', 'a/b/c')).toBe(false)
  })
  it('checks names', () => {
    const d = { ...EMPTY, topics: [{ ...EMPTY.topics[0], pattern: '/Org//x/#' }] }
    const m = check(d).map((x) => x.msg).join(' ')
    expect(m).toMatch(/leading slash/)
    expect(m).toMatch(/empty level/)
    expect(m).toMatch(/Wildcards/)
    expect(m).toMatch(/Mixed case/)
    expect(m).toMatch(/impersonate/)
    expect(check(SAMPLE).filter((x) => x.level === 'error')).toEqual([])
  })
  it('writes a Mosquitto ACL with %c for the device', () => {
    const a = mosquittoAcl(SAMPLE)
    expect(a).toContain('pattern write contoso/+/%c/telemetry')
    expect(a).toContain('pattern read contoso/+/%c/cmd')
    expect(a).toContain('pattern read contoso/+/broadcast')
    expect(a).toContain('user backend\ntopic read contoso/+/+/telemetry')
    expect(a).toContain('topic write contoso/+/+/cmd')
  })
  it('writes an AWS IoT policy scoped to the thing name', () => {
    const p = JSON.parse(awsPolicy(SAMPLE))
    const pub = p.Statement.find((s: { Action: string }) => s.Action === 'iot:Publish')
    expect(pub.Resource).toContain('arn:aws:iot:eu-west-2:123456789012:topic/contoso/*/${iot:Connection.Thing.ThingName}/telemetry')
    const sub = p.Statement.find((s: { Action: string }) => s.Action === 'iot:Subscribe')
    expect(sub.Resource).toContain('arn:aws:iot:eu-west-2:123456789012:topicfilter/contoso/+/${iot:Connection.Thing.ThingName}/cmd')
  })
  it('shows who receives a topic and example commands', () => {
    expect(whoCanSee(SAMPLE, 'contoso/sunderland/s1/telemetry').map((x) => x.role)).toEqual(['backend', 'dashboard'])
    expect(examples(SAMPLE)).toContain("mosquitto_sub -h broker.example.com -p 8883 --cafile ca.crt -u backend")
    expect(examples(SAMPLE)).toContain("-t 'contoso/site-01/sensor-0042/telemetry'")
  })
})

describe('reserved topics and depth', () => {
  it('never matches broker topics with a leading wildcard', () => {
    expect(matches('#', '$SYS/broker/load')).toBe(false)
    expect(matches('+/broker', '$SYS/broker')).toBe(false)
    expect(matches('$SYS/#', '$SYS/broker/load')).toBe(true)
  })
  it('allows AWS’s 8 levels and warns at 9', () => {
    const deep = (n: number) => check({ ...EMPTY, topics: [{ ...EMPTY.topics[0], pattern: ['{device}', ...Array.from({ length: n - 1 }, () => 'x')].join('/') }] }).some((x) => /at most 7 slashes/.test(x.msg))
    expect([deep(8), deep(9)]).toEqual([false, true])
  })
})
