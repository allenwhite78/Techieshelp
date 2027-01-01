/**
 * Kubernetes manifests from a form: Deployment, Service, Ingress, HPA, PodDisruptionBudget, ConfigMap and Namespace.
 * Serialised with the yaml library so the output is always valid YAML.
 */
import { stringify } from 'yaml'
import type { Source } from './kit/sources'

export const LAST_CHECKED = 'January 2027'
export const STANDARDS = ['Kubernetes 1.35 API', 'Pod Security Standards: restricted']
export const SOURCES: Source[] = [
  { label: 'Kubernetes: Deployments', url: 'https://kubernetes.io/docs/concepts/workloads/controllers/deployment/' },
  { label: 'Kubernetes: Pod Security Standards', url: 'https://kubernetes.io/docs/concepts/security/pod-security-standards/' },
  { label: 'Kubernetes: Ingress', url: 'https://kubernetes.io/docs/concepts/services-networking/ingress/' },
  { label: 'Kubernetes: Ingress NGINX retirement', url: 'https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/' },
  { label: 'Kubernetes: HorizontalPodAutoscaler', url: 'https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/' },
]

export type Inputs = {
  name: string; namespace: string; createNamespace: boolean; image: string; replicas: number; port: number
  cpuReq: string; memReq: string; cpuLim: string; memLim: string
  probe: 'http' | 'tcp' | 'none'; probePath: string
  service: 'none' | 'ClusterIP' | 'NodePort' | 'LoadBalancer'; servicePort: number
  ingress: boolean; host: string; path: string; tls: boolean; ingressClass: string; certManager: boolean
  hpa: boolean; minReplicas: number; maxReplicas: number; cpuTarget: number
  pdb: boolean; hardened: boolean; configMap: boolean
}

export const DEFAULTS: Inputs = {
  name: 'web', namespace: 'shop', createNamespace: true, image: 'ghcr.io/contoso/web:1.4.2', replicas: 3, port: 8080,
  cpuReq: '100m', memReq: '128Mi', cpuLim: '', memLim: '256Mi',
  probe: 'http', probePath: '/healthz',
  service: 'ClusterIP', servicePort: 80,
  ingress: true, host: 'shop.contoso.com', path: '/', tls: true, ingressClass: 'traefik', certManager: true,
  hpa: true, minReplicas: 3, maxReplicas: 10, cpuTarget: 70,
  pdb: true, hardened: true, configMap: true,
}

export type Issue = { level: 'error' | 'warn'; field?: keyof Inputs | 'env'; msg: string }

const DNS1123 = /^[a-z0-9]([-a-z0-9]*[a-z0-9])?$/
const CPU = /^(\d+m|\d+(\.\d+)?)$/
const MEM = /^\d+(\.\d+)?(Ki|Mi|Gi|Ti|k|M|G|T)?$/
const cpuMilli = (s: string) => (s.endsWith('m') ? Number(s.slice(0, -1)) : Number(s) * 1000)
const memBytes = (s: string) => {
  const m = /^(\d+(?:\.\d+)?)(Ki|Mi|Gi|Ti|k|M|G|T)?$/.exec(s)
  if (!m) return NaN
  const mult: Record<string, number> = { Ki: 2 ** 10, Mi: 2 ** 20, Gi: 2 ** 30, Ti: 2 ** 40, k: 1e3, M: 1e6, G: 1e9, T: 1e12 }
  return Number(m[1]) * (m[2] ? mult[m[2]] : 1)
}

/** KEY=value lines. Names must be valid environment variable names. */
export function parseEnv(text: string): { vars: [string, string][]; bad: string[] } {
  const vars: [string, string][] = [], bad: string[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const i = line.indexOf('=')
    const k = i < 0 ? line : line.slice(0, i).trim()
    if (i < 0 || !/^[A-Za-z_][A-Za-z0-9_.-]*$/.test(k)) bad.push(line)
    else vars.push([k, line.slice(i + 1).trim().replace(/^(['"])(.*)\1$/, '$2')])
  }
  return { vars, bad }
}

export function check(i: Inputs, envText: string): Issue[] {
  const out: Issue[] = []
  if (!DNS1123.test(i.name) || i.name.length > 63) out.push({ level: 'error', field: 'name', msg: 'Lower-case letters, numbers and hyphens; start and end with a letter or number; up to 63 characters.' })
  else if (i.service !== 'none' && /^\d/.test(i.name)) out.push({ level: 'warn', field: 'name', msg: 'Many clusters refuse a Service whose name starts with a number. Start with a letter.' })
  if (!DNS1123.test(i.namespace) || i.namespace.length > 63) out.push({ level: 'error', field: 'namespace', msg: 'Same rules as the name.' })
  if (!i.image.trim() || /\s/.test(i.image)) out.push({ level: 'error', field: 'image', msg: 'Give an image, e.g. nginx:1.27 or ghcr.io/org/app:1.0.0.' })
  else if (!/[:@]/.test(i.image.split('/').pop()!) || /:latest$/.test(i.image)) out.push({ level: 'warn', field: 'image', msg: 'Pin a version tag or digest rather than latest, so rollouts and rollbacks are predictable.' })
  if (!(i.port >= 1 && i.port <= 65535)) out.push({ level: 'error', field: 'port', msg: 'Port 1–65535.' })
  if (i.hardened && i.port < 1024) out.push({ level: 'warn', field: 'port', msg: 'Non-root containers usually can’t bind ports below 1024: listen on 8080 and map the Service port to 80.' })
  for (const [k, v] of [['cpuReq', i.cpuReq], ['cpuLim', i.cpuLim]] as const) if (v && !CPU.test(v)) out.push({ level: 'error', field: k, msg: 'CPU like 250m or 0.5.' })
  for (const [k, v] of [['memReq', i.memReq], ['memLim', i.memLim]] as const) if (v && !MEM.test(v)) out.push({ level: 'error', field: k, msg: 'Memory like 128Mi or 1Gi (Mi, not MB).' })
  if (i.cpuReq && i.cpuLim && CPU.test(i.cpuReq) && CPU.test(i.cpuLim) && cpuMilli(i.cpuLim) < cpuMilli(i.cpuReq)) out.push({ level: 'error', field: 'cpuLim', msg: 'CPU limit is below the request.' })
  if (i.memReq && i.memLim && memBytes(i.memLim) < memBytes(i.memReq)) out.push({ level: 'error', field: 'memLim', msg: 'Memory limit is below the request.' })
  if (!i.memLim) out.push({ level: 'warn', field: 'memLim', msg: 'Without a memory limit one pod can starve the node. A CPU limit is optional (it can cause throttling).' })
  if (/^\d+m$/i.test(i.memReq) || /^\d+m$/i.test(i.memLim)) out.push({ level: 'warn', field: 'memReq', msg: '“m” in memory means millibytes. You almost certainly want Mi.' })
  if (i.hpa) {
    if (!i.cpuReq) out.push({ level: 'error', field: 'cpuReq', msg: 'The autoscaler needs a CPU request to work out utilisation.' })
    if (!(i.minReplicas >= 1 && i.maxReplicas >= i.minReplicas)) out.push({ level: 'error', field: 'maxReplicas', msg: 'Max replicas must be at least min replicas (and min at least 1).' })
    if (!(i.cpuTarget >= 10 && i.cpuTarget <= 100)) out.push({ level: 'error', field: 'cpuTarget', msg: 'Target CPU 10–100%.' })
  }
  const effectiveMin = i.hpa ? i.minReplicas : i.replicas
  if (i.pdb && effectiveMin < 2) out.push({ level: 'warn', field: 'pdb', msg: 'With one replica a disruption budget of minAvailable 1 blocks node drains. Run 2+ replicas.' })
  if (i.ingress) {
    if (i.service === 'none') out.push({ level: 'error', field: 'service', msg: 'An Ingress needs a Service to route to.' })
    if (!/^(\*\.)?([a-z0-9]([-a-z0-9]*[a-z0-9])?\.)+[a-z]{2,}$/.test(i.host)) out.push({ level: 'error', field: 'host', msg: 'A host name like app.contoso.com.' })
    if (i.ingressClass === 'nginx') out.push({ level: 'warn', field: 'ingressClass', msg: 'The community Ingress NGINX controller retired in March 2026 and gets no security fixes. Move to another controller or Gateway API. (F5’s own NGINX controller uses this class name too, and is a separate product.)' })
    if (!i.path.startsWith('/')) out.push({ level: 'error', field: 'path', msg: 'Paths start with /.' })
  }
  if (i.probe === 'http' && !i.probePath.startsWith('/')) out.push({ level: 'error', field: 'probePath', msg: 'Health check paths start with /.' })
  const env = parseEnv(envText)
  if (env.bad.length) out.push({ level: 'error', field: 'env', msg: `Use KEY=value lines: ${env.bad.slice(0, 3).join('; ')}` })
  if (env.vars.some(([k]) => /PASS|SECRET|TOKEN|KEY/i.test(k))) out.push({ level: 'warn', field: 'env', msg: 'Looks like a secret: put passwords and keys in a Secret (or an external secrets store), not a ConfigMap or plain env.' })
  return out
}

export function generate(i: Inputs, envText: string): string {
  const labels = { 'app.kubernetes.io/name': i.name }
  const meta = (name: string) => ({ name, namespace: i.namespace, labels })
  const { vars } = parseEnv(envText)
  const docs: object[] = []

  if (i.createNamespace && i.namespace !== 'default') docs.push({
    apiVersion: 'v1', kind: 'Namespace',
    metadata: { name: i.namespace, ...(i.hardened ? { labels: { 'pod-security.kubernetes.io/enforce': 'restricted' } } : {}) },
  })
  const useConfigMap = i.configMap && vars.length > 0
  if (useConfigMap) docs.push({ apiVersion: 'v1', kind: 'ConfigMap', metadata: meta(`${i.name}-config`), data: Object.fromEntries(vars) })

  const resources: Record<string, Record<string, string>> = {}
  const req = { ...(i.cpuReq ? { cpu: i.cpuReq } : {}), ...(i.memReq ? { memory: i.memReq } : {}) }
  const lim = { ...(i.cpuLim ? { cpu: i.cpuLim } : {}), ...(i.memLim ? { memory: i.memLim } : {}) }
  if (Object.keys(req).length) resources.requests = req
  if (Object.keys(lim).length) resources.limits = lim
  const probe = i.probe === 'http' ? { httpGet: { path: i.probePath, port: 'http' } } : i.probe === 'tcp' ? { tcpSocket: { port: 'http' } } : null

  const container: Record<string, unknown> = {
    name: i.name, image: i.image,
    ports: [{ name: 'http', containerPort: i.port }],
    ...(useConfigMap ? { envFrom: [{ configMapRef: { name: `${i.name}-config` } }] } : vars.length ? { env: vars.map(([name, value]) => ({ name, value })) } : {}),
    ...(Object.keys(resources).length ? { resources } : {}),
    ...(probe ? {
      readinessProbe: { ...probe, initialDelaySeconds: 5, periodSeconds: 10 },
      livenessProbe: { ...probe, initialDelaySeconds: 15, periodSeconds: 20, failureThreshold: 3 },
    } : {}),
    ...(i.hardened ? {
      securityContext: { allowPrivilegeEscalation: false, readOnlyRootFilesystem: true, runAsNonRoot: true, capabilities: { drop: ['ALL'] } },
      volumeMounts: [{ name: 'tmp', mountPath: '/tmp' }],
    } : {}),
  }
  docs.push({
    apiVersion: 'apps/v1', kind: 'Deployment', metadata: meta(i.name),
    spec: {
      ...(i.hpa ? {} : { replicas: i.replicas }),
      revisionHistoryLimit: 5,
      selector: { matchLabels: labels },
      strategy: { type: 'RollingUpdate', rollingUpdate: { maxUnavailable: 0, maxSurge: 1 } },
      template: {
        metadata: { labels },
        spec: {
          ...(i.hardened ? { automountServiceAccountToken: false, securityContext: { runAsNonRoot: true, runAsUser: 10001, runAsGroup: 10001, fsGroup: 10001, seccompProfile: { type: 'RuntimeDefault' } } } : {}),
          containers: [container],
          ...(i.hardened ? { volumes: [{ name: 'tmp', emptyDir: {} }] } : {}),
          topologySpreadConstraints: [{ maxSkew: 1, topologyKey: 'kubernetes.io/hostname', whenUnsatisfiable: 'ScheduleAnyway', labelSelector: { matchLabels: labels } }],
        },
      },
    },
  })
  if (i.service !== 'none') docs.push({
    apiVersion: 'v1', kind: 'Service', metadata: meta(i.name),
    spec: { type: i.service, selector: labels, ports: [{ name: 'http', port: i.servicePort, targetPort: 'http', protocol: 'TCP' }] },
  })
  if (i.ingress && i.service !== 'none') docs.push({
    apiVersion: 'networking.k8s.io/v1', kind: 'Ingress',
    metadata: { ...meta(i.name), ...(i.tls && i.certManager ? { annotations: { 'cert-manager.io/cluster-issuer': 'letsencrypt' } } : {}) },
    spec: {
      ...(i.ingressClass ? { ingressClassName: i.ingressClass } : {}),
      ...(i.tls ? { tls: [{ hosts: [i.host], secretName: `${i.name}-tls` }] } : {}),
      rules: [{ host: i.host, http: { paths: [{ path: i.path, pathType: 'Prefix', backend: { service: { name: i.name, port: { name: 'http' } } } }] } }],
    },
  })
  if (i.hpa) docs.push({
    apiVersion: 'autoscaling/v2', kind: 'HorizontalPodAutoscaler', metadata: meta(i.name),
    spec: {
      scaleTargetRef: { apiVersion: 'apps/v1', kind: 'Deployment', name: i.name },
      minReplicas: i.minReplicas, maxReplicas: i.maxReplicas,
      metrics: [{ type: 'Resource', resource: { name: 'cpu', target: { type: 'Utilization', averageUtilization: i.cpuTarget } } }],
    },
  })
  if (i.pdb) docs.push({ apiVersion: 'policy/v1', kind: 'PodDisruptionBudget', metadata: meta(i.name), spec: { minAvailable: 1, selector: { matchLabels: labels } } })

  return docs.map((d) => // YAML 1.1 quoting: Kubernetes reads a bare yes, no, on or off as true or false, and then rejects the ConfigMap
    stringify(d, { lineWidth: 0, aliasDuplicateObjects: false, version: '1.1' }).trimEnd()).join('\n---\n') + '\n'
}

export const commands = (i: Inputs) => [
  `kubectl apply -f ${i.name}.yaml --dry-run=server   # validate against the cluster first`,
  `kubectl apply -f ${i.name}.yaml`,
  `kubectl -n ${i.namespace} rollout status deployment/${i.name}`,
  ...(i.configMap ? [`kubectl -n ${i.namespace} rollout restart deployment/${i.name}   # after changing only the ConfigMap: pods don't pick it up by themselves`] : []),
  `kubectl -n ${i.namespace} get pods,svc${i.ingress ? ',ingress' : ''}${i.hpa ? ',hpa' : ''} -l app.kubernetes.io/name=${i.name}`,
].join('\n')
