import { describe, expect, it } from 'vitest'
import { parseAllDocuments } from 'yaml'
import { DEFAULTS, check, generate, parseEnv } from './K8sYaml.logic'

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- test reads deep into parsed YAML
const docs = (y: string) => parseAllDocuments(y).map((d) => d.toJS() as Record<string, any>)

describe('Kubernetes YAML generator', () => {
  it('generates valid multi-document YAML with every enabled object', () => {
    const d = docs(generate(DEFAULTS, 'LOG_LEVEL=info\nFEATURE_X="on"'))
    expect(d.map((x) => x.kind)).toEqual(['Namespace', 'ConfigMap', 'Deployment', 'Service', 'Ingress', 'HorizontalPodAutoscaler', 'PodDisruptionBudget'])
    const dep = d[2]
    expect(dep.spec.replicas).toBeUndefined() // HPA owns replicas
    expect(dep.spec.selector.matchLabels).toEqual(dep.spec.template.metadata.labels)
    const c = dep.spec.template.spec.containers[0]
    expect(c.securityContext.capabilities.drop).toEqual(['ALL'])
    expect(c.envFrom[0].configMapRef.name).toBe('web-config')
    expect(d[1].data).toEqual({ LOG_LEVEL: 'info', FEATURE_X: 'on' })
    expect(d[4].spec.tls[0].secretName).toBe('web-tls')
    expect(d[0].metadata.labels['pod-security.kubernetes.io/enforce']).toBe('restricted')
  })
  it('keeps replicas when there is no autoscaler, and inline env without a ConfigMap', () => {
    const d = docs(generate({ ...DEFAULTS, hpa: false, configMap: false, createNamespace: false, ingress: false, pdb: false, hardened: false }, 'A=1'))
    expect(d.map((x) => x.kind)).toEqual(['Deployment', 'Service'])
    expect(d[0].spec.replicas).toBe(3)
    expect(d[0].spec.template.spec.containers[0].env).toEqual([{ name: 'A', value: '1' }])
  })
  it('writes labels out in full rather than as YAML anchors and aliases', () => {
    const y = generate(DEFAULTS, '')
    expect(y).not.toMatch(/[&*]a\d/)
    expect(y.match(/app\.kubernetes\.io\/name:/g)!.length).toBeGreaterThan(2)
  })
  it('validates names, resources and combinations', () => {
    const msgs = (i: Partial<typeof DEFAULTS>, env = '') => check({ ...DEFAULTS, ...i }, env).map((x) => `${x.level}:${x.field}`)
    expect(msgs({ name: 'Web_App' })).toContain('error:name')
    expect(msgs({ memReq: '512Mi', memLim: '256Mi' })).toContain('error:memLim')
    expect(msgs({ cpuReq: '' })).toContain('error:cpuReq')
    expect(msgs({ image: 'nginx:latest' })).toContain('warn:image')
    expect(msgs({ hpa: false, replicas: 1 })).toContain('warn:pdb')
    expect(msgs({ service: 'none' })).toContain('error:service')
    expect(msgs({}, 'DB_PASSWORD=x')).toContain('warn:env')
    expect(msgs({ memLim: '512m' })).toContain('warn:memReq')
    expect(check(DEFAULTS, '').filter((x) => x.level === 'error')).toEqual([])
  })
  it('parses env lines', () => {
    expect(parseEnv('# c\nA=1\nB = two words\nbad line\n1X=2')).toEqual({ vars: [['A', '1'], ['B', 'two words']], bad: ['bad line', '1X=2'] })
  })

  it('quotes yes in a ConfigMap and warns about the retired ingress controller', () => {
    expect(generate(DEFAULTS, 'FLAG=yes')).toContain('FLAG: "yes"')
    expect(check({ ...DEFAULTS, ingress: true, ingressClass: 'nginx' }, '').some((x) => x.msg.includes('retired'))).toBe(true)
  })
})
