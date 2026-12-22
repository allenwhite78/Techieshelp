'use client'
import { Check, Field, ToolBar, useUrlState, type ToolProps } from './kit'
import { SourceLinks } from './kit/sources'
import { LAST_CHECKED, SOURCES, compare, desugared, explain, maxSatisfying, parseRange, parseVersion, satisfies } from './Semver.logic'

const TOOL = 'semver-range-tester'
const SAMPLE = { range: '^1.2.3', versions: '1.2.2 1.2.3 1.4.0 1.9.9 1.10.0-beta.1 2.0.0 2.0.0-rc.1', pre: false }
const EXAMPLES = ['^1.2.3', '~1.2.3', '^0.2.3', '1.x', '>=1.4.0 <2', '1.2.3 - 1.5', '^1 || ^2', '*']

export default function Semver({ query }: ToolProps) {
  const [s, set, reset] = useUrlState(SAMPLE, query)
  const range = parseRange(s.range)
  const err = 'error' in range ? range.error : null
  const tokens = s.versions.split(/[\s,]+/).filter(Boolean).slice(0, 500)
  const parsed = tokens.map((t) => ({ t, v: parseVersion(t) }))
  const valid = parsed.filter((x) => x.v).map((x) => x.v!).sort(compare)
  const bad = parsed.filter((x) => !x.v).map((x) => x.t)
  const best = !err ? maxSatisfying(valid, range, s.pre) : null

  return (
    <div className="tool">
      <ToolBar tool={TOOL} onSample={() => reset()} onClear={() => set({ range: '', versions: '' })} share />
      <Field label="Version range" hint="npm / yarn / pnpm syntax: ^ ~ x * >= < hyphens and ||" error={err}>
        {(id) => <input id={id} className="mono" value={s.range} aria-invalid={!!err} onChange={(e) => set({ range: e.target.value })} spellCheck={false} />}
      </Field>
      <div className="pill-row">{EXAMPLES.map((x) => <button key={x} type="button" className={`pill ${s.range === x ? 'on' : ''}`} onClick={() => set({ range: x })}>{x}</button>)}</div>
      {!err && (
        <dl className="kv" aria-live="polite">
          <dt>Means</dt><dd>{explain(range)}</dd>
          <dt>Expanded</dt><dd className="mono">{desugared(range)}</dd>
          {best && <><dt>Highest match</dt><dd className="mono">{best.raw}</dd></>}
        </dl>
      )}
      <Field label="Versions to test" hint="Separated by spaces, commas or new lines" error={bad.length ? `Not valid semver: ${bad.slice(0, 5).join(', ')}${bad.length > 5 ? '…' : ''} (use major.minor.patch)` : null}>
        {(id) => <textarea id={id} className="mono" rows={3} value={s.versions} onChange={(e) => set({ versions: e.target.value })} spellCheck={false} />}
      </Field>
      <Check label="Include pre-releases (--include-prerelease)" checked={s.pre} onChange={(v) => set({ pre: v })} hint="By default 1.5.0-beta doesn’t match ^1.2.3, so a range never pulls in a beta by accident" />
      {!err && valid.length > 0 && (
        <div className="table-wrap">
          <table className="result compact">
            <thead><tr><th>Version</th><th>Matches?</th></tr></thead>
            <tbody>
              {valid.map((v) => {
                const ok = satisfies(v, range, s.pre)
                const preBlocked = !ok && v.pre.length > 0 && satisfies(v, range, true)
                return (
                  <tr key={v.raw} className={ok ? 'good' : 'dim'}>
                    <td className="mono">{v.raw}</td>
                    <td>{ok ? '✓ yes' : preBlocked ? '✗ no (pre-release)' : '✗ no'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="note">Caret (^) allows changes that don’t modify the left-most non-zero number, so ^0.2.3 stops at 0.3.0. Tilde (~) allows patch updates when a minor is given. Follows node-semver’s rules; Composer and Cargo use similar but not identical rules. Last checked {LAST_CHECKED}, against node-semver 7.8.<SourceLinks sources={SOURCES} /></p>
    </div>
  )
}
