'use client'
import { Check, Field, Segmented, ToolBar, useUrlState, type ToolProps, SourceLinks } from './kit'
import { CLOUD_LABEL, FAMILY_LABEL, SIZES, type Arch, type Cloud, type Family, SOURCES, LAST_CHECKED } from './VmSizes.data'
import { familyFor, matches, parseName } from './VmSizes.logic'

const TOOL = 'vm-size-converter'
const DEFAULTS = { mode: 'specs', vcpu: 4, mem: 16, family: 'any', arch: 'any', burstable: false, name: 'm5.xlarge' }
const CLOUDS: Cloud[] = ['aws', 'azure', 'gcp']

export default function VmSizes({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(DEFAULTS, query)
  const parsed = s.mode === 'name' ? parseName(s.name) : null
  const q = parsed
    ? { vcpu: parsed.vcpu, mem: parsed.mem, family: parsed.family === 'burstable' ? 'any' as const : parsed.family, arch: parsed.arch, burstable: parsed.family === 'burstable' }
    : { vcpu: s.vcpu, mem: s.mem, family: s.family as Family | 'any', arch: s.arch as Arch | 'any', burstable: s.burstable }

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} share />
      <Segmented label="Start from" value={s.mode as 'specs' | 'name'} onChange={(v) => set({ mode: v })} options={[{ value: 'specs', label: 'vCPU and memory' }, { value: 'name', label: 'An instance or VM size' }]} />
      {s.mode === 'name' ? (
        <Field label="Instance type or VM size" hint="e.g. m5.xlarge, Standard_D8s_v3, n2-highmem-4" error={s.name.trim() && !parsed ? 'Not recognised. Try the vCPU and memory instead.' : null}>
          {(id) => <input id={id} className="mono" value={s.name} onChange={(e) => set({ name: e.target.value })} spellCheck={false} />}
        </Field>
      ) : (
        <>
          <div className="tool-grid">
            <Field label="vCPU">{(id) => <input id={id} className="mono" type="number" min={1} value={s.vcpu} onChange={(e) => set({ vcpu: Number(e.target.value) || 0 })} />}</Field>
            <Field label="Memory (GiB)">{(id) => <input id={id} className="mono" inputMode="decimal" value={String(s.mem)} onChange={(e) => set({ mem: Number(e.target.value.replace(',', '.')) || 0 })} />}</Field>
            <Field label="Workload" hint={s.vcpu > 0 && s.mem > 0 ? `${s.mem / s.vcpu} GiB per vCPU suggests ${FAMILY_LABEL[familyFor(s.vcpu, s.mem)].toLowerCase()}` : undefined}>{(id) => <select id={id} value={s.family} onChange={(e) => set({ family: e.target.value })}><option value="any">Any</option>{(Object.keys(FAMILY_LABEL) as Family[]).map((f) => <option key={f} value={f}>{FAMILY_LABEL[f]}</option>)}</select>}</Field>
            <Field label="Processor">{(id) => <select id={id} value={s.arch} onChange={(e) => set({ arch: e.target.value })}><option value="any">Any</option><option value="x86">x86 (Intel / AMD)</option><option value="arm">Arm (Graviton, Ampere)</option></select>}</Field>
          </div>
          <Check label="Include burstable sizes (T3, Bsv2, E2 shared-core)" checked={s.burstable} onChange={(v) => set({ burstable: v })} hint="Cheap for low average CPU, but throttled once credits run out" />
        </>
      )}
      {parsed && <p className="muted">{parsed.name}: {parsed.vcpu} vCPU, {parsed.mem} GiB, {FAMILY_LABEL[parsed.family].toLowerCase()}, {parsed.arch === 'arm' ? 'Arm' : 'x86'}{parsed.exact ? '' : ' (worked out from the name; check the provider’s page)'}.</p>}

      <div className="table-wrap">
        <table className="result compact">
          <thead><tr><th>Cloud</th><th>Size</th><th>vCPU</th><th>Memory</th><th>Series</th><th>Difference</th></tr></thead>
          <tbody>
            {CLOUDS.flatMap((c) => matches(q, c).map((m, i) => (
              <tr key={m.name} className={m.fits ? '' : 'dim'}>
                <td>{i === 0 ? <strong>{CLOUD_LABEL[c]}</strong> : ''}</td>
                <td className="mono">{m.name}</td>
                <td className="mono">{m.vcpu}</td>
                <td className="mono">{m.mem} GiB</td>
                <td>{m.series}{m.arch === 'arm' ? ' · Arm' : ''}</td>
                <td className="mono">{m.fits ? m.delta : `Too small: ${m.delta}`}</td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
      <p className="note">
        Shows the three closest sizes per cloud that meet both the vCPU and memory, smallest first; greyed rows are the nearest smaller options. A vCPU is one hyper-thread on Intel and AMD sizes but a full core on Graviton and Ampere, so Arm sizes often need fewer vCPUs for the same work.
        Check regional availability and price in each provider’s calculator, and right-size from real utilisation rather than the old server’s spec. {SIZES.length} common sizes from AWS, Microsoft and Google documentation, last checked {LAST_CHECKED}.<SourceLinks sources={SOURCES} /> The newest generations (AWS M8i/M8g, C8i and R8i, Azure v6, Google Cloud N4 and C4) aren’t listed yet.
      </p>
    </div>
  )
}
