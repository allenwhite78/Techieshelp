'use client'
import { useState } from 'react'
import { Field, OutputBox, SourceLinks, ToolBar, type ToolProps } from './kit'
import { useLocalDraft } from './kit/local'
import { LAST_CHECKED, PRESETS, SAMPLE, SOURCES, check, emptyService, envVars, generate, type Service } from './DockerCompose.logic'

const TOOL = 'docker-compose-builder'
type Draft = { project: string; services: Service[] }

export default function DockerCompose(_: ToolProps) {
  // Environment values can be sensitive: kept in this browser only, never in a share link.
  const [d, setD, clear] = useLocalDraft<Draft>('docker-compose', { project: 'shop', services: SAMPLE })
  const [open, setOpen] = useState(0)
  const issues = check(d.services)
  const errors = issues.filter((i) => i.level === 'error')
  const yaml = d.services.length && !errors.length ? generate(d.services, d.project.trim()) : ''
  const vars = envVars(d.services)
  const up = (i: number, patch: Partial<Service>) => setD((x) => ({ ...x, services: x.services.map((s, j) => (j === i ? { ...s, ...patch } : s)) }))
  const add = (s: Service) => { setD((x) => ({ ...x, services: [...x.services, s] })); setOpen(d.services.length) }
  const unique = (base: string) => { let n = base, k = 2; while (d.services.some((s) => s.name === n)) n = `${base}${k++}`; return n }

  const field = (i: number, k: keyof Service, label: string, opts: { area?: boolean; hint?: string; placeholder?: string } = {}) => (
    <Field label={label} hint={opts.hint} className={opts.area ? 'span-2' : undefined}>
      {(id) => opts.area
        ? <textarea id={id} className="mono" rows={2} value={d.services[i][k]} placeholder={opts.placeholder} onChange={(e) => up(i, { [k]: e.target.value })} spellCheck={false} />
        : <input id={id} className="mono" value={d.services[i][k]} placeholder={opts.placeholder} onChange={(e) => up(i, { [k]: e.target.value })} spellCheck={false} />}
    </Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => { setD({ project: 'shop', services: SAMPLE }); setOpen(0) }} onClear={() => { clear(); setD({ project: '', services: [] }) }} />
      <Field label="Project name (optional)" hint="Prefixes container, network and volume names">
        {(id) => <input id={id} className="mono" value={d.project} onChange={(e) => setD((x) => ({ ...x, project: e.target.value.toLowerCase() }))} style={{ maxWidth: 260 }} />}
      </Field>
      <div className="field">
        <span className="field-label">Add a service</span>
        <div className="pill-row">
          {Object.entries(PRESETS).map(([k, p]) => <button key={k} type="button" className="pill" onClick={() => add({ ...emptyService(), ...p.service, name: unique(p.service.name ?? k) } as Service)}>+ {p.label}</button>)}
          <button type="button" className="pill" onClick={() => add({ ...emptyService(unique('app')), image: 'alpine:3.20' })}>+ Blank</button>
        </div>
      </div>

      {d.services.map((s, i) => {
        const mine = issues.filter((x) => x.service === s.name)
        return (
          <details key={i} className="ca-section" open={open === i} onToggle={(e) => { if ((e.target as HTMLDetailsElement).open) setOpen(i) }}>
            <summary><span className="mono">{s.name || '(unnamed)'}</span><small className={mine.some((x) => x.level === 'error') ? 'err' : 'muted'}>{s.build ? `build ${s.build}` : s.image}</small></summary>
            <div className="ca-section-body">
              <div className="tool-grid">
                {field(i, 'name', 'Service name', { hint: 'Other services reach it at this host name' })}
                {field(i, 'image', 'Image', { placeholder: 'postgres:17' })}
                {field(i, 'build', 'Build context (instead of an image)', { placeholder: '.' })}
                <Field label="Restart">{(id) => <select id={id} value={s.restart} onChange={(e) => up(i, { restart: e.target.value as Service['restart'] })}><option value="unless-stopped">unless-stopped</option><option value="always">always</option><option value="on-failure">on-failure</option><option value="no">no</option><option value="">(not set)</option></select>}</Field>
                {field(i, 'ports', 'Ports (host:container)', { area: true, placeholder: '8080:80\n127.0.0.1:5432:5432', hint: 'Bind databases to 127.0.0.1, or leave them out: containers reach each other without published ports' })}
                {field(i, 'env', 'Environment (KEY=value)', { area: true, placeholder: 'NODE_ENV=production\nDB_PASSWORD=${DB_PASSWORD}', hint: 'Use ${VAR} for secrets and set them in .env' })}
                {field(i, 'volumes', 'Volumes', { area: true, placeholder: 'pgdata:/var/lib/postgresql/data\n./config:/etc/app:ro', hint: 'name:/path creates a named volume; ./path:/path is a bind mount' })}
                {field(i, 'dependsOn', 'Depends on', { placeholder: 'db, redis', hint: 'Waits for them to be healthy if they have a health check' })}
                {field(i, 'healthcheck', 'Health check command', { placeholder: 'curl -fsS http://localhost:8080/healthz || exit 1' })}
                {field(i, 'command', 'Command override')}
                {field(i, 'envFile', 'env_file')}
                {field(i, 'networks', 'Networks', { placeholder: 'frontend, backend', hint: 'Leave empty to use the default network' })}
                {field(i, 'memLimit', 'Memory limit', { placeholder: '512M' })}
              </div>
              {mine.map((x) => <p key={x.msg} className={x.level === 'error' ? 'err' : 'muted'}>{x.level === 'error' ? '' : '⚠ '}{x.msg}</p>)}
              <button type="button" className="btn ghost sm" onClick={() => setD((x) => ({ ...x, services: x.services.filter((_, j) => j !== i) }))}>Remove service</button>
            </div>
          </details>
        )
      })}
      {issues.filter((x) => !x.service).map((x) => <p key={x.msg} className="err">{x.msg}</p>)}

      <OutputBox tool={TOOL} label="docker-compose.yml" value={yaml} placeholder={errors.length ? 'Fix the problems above to generate the file.' : 'Add a service to start.'} filename="docker-compose.yml" mime="text/yaml" minRows={14} />
      {vars.length > 0 && <OutputBox tool={TOOL} label=".env (fill in, don’t commit)" value={vars.map((v) => `${v}=`).join('\n')} filename=".env.example" minRows={3} />}
      <OutputBox tool={TOOL} label="Commands" value={['docker compose config        # validate and show the merged file', 'docker compose up -d', 'docker compose ps', 'docker compose logs -f'].join('\n')} filename="commands.txt" minRows={4} />
      <p className="note">Follows the current Compose Specification (Docker Compose v2 or later): there’s no version line, and depends_on waits for health checks. Your services stay in this browser only. Last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
