'use client'
import { useState } from 'react'
import { Check, Field, OutputBox, Segmented, SourceLinks, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, LAST_CHECKED, SOURCES, check, commands, generate, type Inputs } from './K8sYaml.logic'

const TOOL = 'kubernetes-yaml-generator'
const SAMPLE_ENV = 'LOG_LEVEL=info\nASPNETCORE_URLS=http://+:8080'

export default function K8sYaml({ query }: ToolProps) {
  // The ingress host name is an environment detail (principle 1.4): kept out of the share link.
  const { host: defaultHost, ...urlDefaults } = DEFAULTS
  const [s, set, reset] = useUrlState(urlDefaults, query, '1', 'hash')
  const [host, setHost] = useState(defaultHost)
  // Environment values may be sensitive, so they stay out of the share link.
  const [env, setEnv] = useState(SAMPLE_ENV)
  const i: Inputs = {
    ...s,
    host,
    probe: (['http', 'tcp', 'none'].includes(s.probe) ? s.probe : 'http') as Inputs['probe'],
    service: (['none', 'ClusterIP', 'NodePort', 'LoadBalancer'].includes(s.service) ? s.service : 'ClusterIP') as Inputs['service'],
  }
  const issues = check(i, env)
  const errors = issues.filter((x) => x.level === 'error')
  const err = (f: string) => issues.find((x) => x.field === f && x.level === 'error')?.msg ?? null
  const yaml = errors.length ? '' : generate(i, env)
  const text = (k: Exclude<keyof Inputs, 'host'>, label: string, hint?: string, placeholder?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={String(s[k])} placeholder={placeholder} onChange={(e) => set({ [k]: e.target.value } as never)} spellCheck={false} />}</Field>
  )
  const num = (k: Exclude<keyof Inputs, 'host'>, label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" inputMode="numeric" value={String(s[k])} onChange={(e) => set({ [k]: Number(e.target.value) || 0 } as never)} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { reset(urlDefaults); setHost(defaultHost); setEnv(SAMPLE_ENV) }} onClear={() => setEnv('')} share />
      <div className="tool-grid">
        {text('name', 'App name', 'Used for every object and the app.kubernetes.io/name label')}
        {text('namespace', 'Namespace')}
        {text('image', 'Container image', 'Pin a version: registry/org/app:1.2.3')}
        {num('port', 'Container port')}
      </div>
      <Check label="Create the namespace" checked={s.createNamespace} onChange={(v) => set({ createNamespace: v })} />

      <h3>Resources</h3>
      <div className="tool-grid">
        {text('cpuReq', 'CPU request', 'Guaranteed share, e.g. 100m = 0.1 core', '100m')}
        {text('memReq', 'Memory request', undefined, '128Mi')}
        {text('cpuLim', 'CPU limit (optional)', 'Many teams leave this empty to avoid throttling', '')}
        {text('memLim', 'Memory limit', 'The pod is killed (OOMKilled) above this', '256Mi')}
      </div>

      <h3>Health checks</h3>
      <div className="tool-grid">
        <div className="field"><Segmented label="Probe" value={i.probe} onChange={(v) => set({ probe: v })} options={[{ value: 'http', label: 'HTTP GET' }, { value: 'tcp', label: 'TCP port' }, { value: 'none', label: 'None' }]} /></div>
        {i.probe === 'http' && text('probePath', 'Health check path')}
      </div>

      <h3>Exposure</h3>
      <div className="tool-grid">
        <Field label="Service type" error={err('service')}>{(id) => <select id={id} value={i.service} onChange={(e) => set({ service: e.target.value as Inputs['service'] })}><option value="ClusterIP">ClusterIP (inside the cluster)</option><option value="NodePort">NodePort</option><option value="LoadBalancer">LoadBalancer (cloud load balancer)</option><option value="none">No Service</option></select>}</Field>
        {i.service !== 'none' && num('servicePort', 'Service port')}
      </div>
      <Check label="Ingress (HTTP routing by host name)" checked={s.ingress} onChange={(v) => set({ ingress: v })} />
      {s.ingress && (
        <>
          <div className="tool-grid">
            <Field label="Host name" hint="Not added to the share link" error={err('host')}>{(id) => <input id={id} className="mono" value={host} onChange={(e) => setHost(e.target.value)} spellCheck={false} />}</Field>
            {text('path', 'Path')}
            {text('ingressClass', 'Ingress class', 'nginx, traefik, azure-application-gateway…')}
          </div>
          <Check label="TLS" checked={s.tls} onChange={(v) => set({ tls: v })} />
          {s.tls && <Check label="Certificate from cert-manager (letsencrypt cluster issuer)" checked={s.certManager} onChange={(v) => set({ certManager: v })} />}
        </>
      )}

      <h3>Scaling and availability</h3>
      <Check label="Autoscale on CPU (HorizontalPodAutoscaler)" checked={s.hpa} onChange={(v) => set({ hpa: v })} />
      <div className="tool-grid">
        {s.hpa ? <>{num('minReplicas', 'Min replicas')}{num('maxReplicas', 'Max replicas')}{num('cpuTarget', 'Target CPU (%)')}</> : num('replicas', 'Replicas')}
      </div>
      <Check label="PodDisruptionBudget (keep at least one pod during node drains)" checked={s.pdb} onChange={(v) => set({ pdb: v })} />
      <Check label="Hardened security context (restricted Pod Security Standard)" checked={s.hardened} onChange={(v) => set({ hardened: v })} hint="Non-root UID 10001, read-only root filesystem with a writable /tmp, no privilege escalation, all capabilities dropped, seccomp" />

      <h3>Configuration</h3>
      <Field label="Environment variables" hint="KEY=value, one per line. Kept in this browser, not in the share link" error={err('env')}>
        {(id) => <textarea id={id} className="mono" rows={3} value={env} onChange={(e) => setEnv(e.target.value)} spellCheck={false} />}
      </Field>
      <Check label="Put them in a ConfigMap" checked={s.configMap} onChange={(v) => set({ configMap: v })} />

      {issues.filter((x) => x.level === 'warn').map((w) => <p key={w.msg} className="muted">⚠ {w.msg}</p>)}
      <OutputBox tool={TOOL} label="Kubernetes manifests" value={yaml} placeholder={errors.length ? 'Fix the highlighted fields to generate the YAML.' : undefined} filename={`${s.name || 'app'}.yaml`} mime="text/yaml" minRows={16} />
      <OutputBox tool={TOOL} label="Apply" value={errors.length ? '' : commands(i)} filename="apply.sh" minRows={4} />
      <p className="note">Uses stable APIs (apps/v1, networking.k8s.io/v1, autoscaling/v2, policy/v1). The hardened settings need an image that runs as a non-root user and only writes to /tmp; adjust runAsUser if your image uses a different UID. Generated in your browser. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
