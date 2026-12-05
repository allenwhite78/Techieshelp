'use client'
import { Check, Field, OutputBox, Segmented, ToolBar, useUrlState, type ToolProps } from './kit'
import { DEFAULTS, VERSIONS, check, dependabot, filename, generate, type Inputs, type Platform, type Stack } from './Cicd.logic'

const TOOL = 'cicd-pipeline-generator'
const STACKS: { value: Stack; label: string }[] = [{ value: 'node', label: 'Node.js' }, { value: 'dotnet', label: '.NET' }, { value: 'python', label: 'Python' }, { value: 'go', label: 'Go' }, { value: 'docker', label: 'Docker image' }, { value: 'terraform', label: 'Terraform' }]

export default function Cicd({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS as Inputs, query)
  const stack = (s.stack in VERSIONS ? s.stack : 'node') as Stack
  const platform = (s.platform === 'azure' ? 'azure' : 'github') as Platform
  const i: Inputs = { ...s, stack, platform }
  const issues = check(i)
  const err = (f: keyof Inputs) => issues.find((x) => x.field === f)?.msg ?? null
  const txt = (k: 'version' | 'branch' | 'image' | 'workdir', label: string, hint?: string) => (
    <Field label={label} hint={hint} error={err(k)}>{(id) => <input id={id} className="mono" value={s[k]} aria-invalid={!!err(k)} onChange={(e) => set({ [k]: e.target.value } as Partial<Inputs>)} spellCheck={false} />}</Field>
  )

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <div className="field"><span className="field-label">Platform</span><Segmented label="CI platform" value={platform} onChange={(v) => set({ platform: v })} options={[{ value: 'github', label: 'GitHub Actions' }, { value: 'azure', label: 'Azure Pipelines' }]} /></div>
      <div className="field"><span className="field-label">Stack</span><Segmented label="Stack" value={stack} onChange={(v) => set({ stack: v, version: VERSIONS[v] })} options={STACKS} /></div>
      <div className="tool-grid">
        {stack !== 'docker' && txt('version', 'Version')}
        {stack === 'docker' && txt('image', 'Image name', 'registry/owner/name')}
        {txt('branch', 'Main branch')}
        {txt('workdir', 'Working folder', '. for the repository root')}
      </div>
      <div className="field">
        <Check label="Lint" checked={s.lint} onChange={(v) => set({ lint: v })} />
        {stack !== 'docker' && stack !== 'terraform' && <Check label="Run tests" checked={s.test} onChange={(v) => set({ test: v })} />}
        <Check label="Cache dependencies" checked={s.cache} onChange={(v) => set({ cache: v })} hint="Usually halves build times" />
        <Check label="Deploy to staging, then production" checked={s.deploy} onChange={(v) => set({ deploy: v })} hint={platform === 'github' ? 'Uses GitHub environments; add required reviewers to production' : 'Uses deployment jobs and environments'} />
        {s.deploy && platform === 'azure' && <Check label="Production approval" checked={s.approvals} onChange={(v) => set({ approvals: v })} />}
      </div>
      <OutputBox tool={TOOL} label={filename(i)} value={issues.length ? '' : generate(i)} placeholder="Fix the highlighted fields to generate the pipeline" filename={filename(i).split('/').pop()} mime="text/yaml" minRows={18} />
      {platform === 'github' && <OutputBox tool={TOOL} label=".github/dependabot.yml (keeps actions and packages up to date)" value={dependabot(i)} filename="dependabot.yml" mime="text/yaml" minRows={6} />}
      <p className="note">The workflow token is read-only by default and builds of pull requests never deploy. For stricter supply-chain security, pin each action to a full commit SHA and let Dependabot update it. Replace the echo deploy steps with your target (App Service, Container Apps, S3, Kubernetes) and use OIDC federation instead of stored cloud secrets.</p>
    </div>
  )
}
