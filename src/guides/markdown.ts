/**
 * Markdown for a guide: the twin at /guides/<slug>.md (SEO/AI standard §5.5) always uses the default
 * values; the reader's "Copy as checklist" and runbook use their own values, in the browser only.
 */
import { fill } from './template'
import { stepAnchor, updatedDate, type PublicGuide } from './public'
import { DIFFICULTY_LABELS, SHELL_LANG, type GuideStep, type Shell, type Variable } from './types'

const fence = (lang: string, code: string) => {
  const ticks = code.includes('```') ? '````' : '```'
  return `${ticks}${lang}\n${code.trimEnd()}\n${ticks}`
}
const cell = (s: string | null | undefined) => (s ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')
const join = (parts: (string | false | null | undefined | 0)[]) => parts.filter((p): p is string => typeof p === 'string' && !!p.trim()).join('\n\n') + '\n'

/** One step's method tabs as sub-sections, with values filled in for `shell`. */
export function stepMarkdown(s: GuideStep, i: number, vars: Variable[], values: Record<string, string> = {}, opts: { url?: string; heading?: string } = {}): string {
  const f = (t: string | null | undefined, sh: Shell = 'text') => fill(t, vars, values, sh)
  const h = opts.heading ?? '###'
  const sub = `${h}#`
  const portal = s.portal?.breadcrumb?.length || s.portal?.settings?.length
    ? [
        `${sub} Portal`,
        s.portal?.breadcrumb?.length ? `**Go to:** ${s.portal.breadcrumb.map((b) => f(b.item)).join(' → ')}` : '',
        s.portal?.settings?.length ? ['| Setting | Value | Notes |', '| --- | --- | --- |', ...s.portal.settings.map((r) => `| ${cell(f(r.setting))} | ${cell(f(r.value))} | ${cell(f(r.note))} |`)].join('\n') : '',
      ].filter(Boolean).join('\n\n')
    : ''
  return join([
    `${h} ${i + 1}. ${f(s.title)}`,
    opts.url && `Link: ${opts.url}#${stepAnchor(i)}`,
    `**Why:** ${f(s.why)}`,
    portal,
    s.cli?.code && `${sub} CLI\n\n${fence('bash', f(s.cli.code, 'bash'))}`,
    s.powershell && `${sub} PowerShell\n\n${fence('powershell', f(s.powershell, 'powershell'))}`,
    s.bicep && `${sub} Bicep\n\n${fence('bicep', f(s.bicep, 'bicep'))}`,
    s.terraform && `${sub} Terraform\n\n${fence('hcl', f(s.terraform, 'terraform'))}`,
    s.watchOut && `> **Watch out:** ${f(s.watchOut)}`,
    `${sub} Check it worked\n\n${[s.verify.code ? fence(SHELL_LANG[s.verify.shell ?? 'bash'], f(s.verify.code, s.verify.shell ?? 'bash')) : '', `Expected: ${f(s.verify.expected)}`].filter(Boolean).join('\n\n')}`,
    `${sub} If it went wrong / undo\n\n${f(s.rollback)}`,
    s.sources?.length && `Sources: ${s.sources.map((x) => `[${x.title}](${x.url})`).join(' · ')}`,
  ])
}

const list = (items: (string | null | undefined)[]) => items.filter(Boolean).map((x) => `- ${x}`).join('\n')

/** The twin: title, In short, key points, every section and step (all method tabs), FAQs, sources, date. */
export function guideMarkdown(g: PublicGuide, opts: { url: string; vendorNames?: string[] }): string {
  const vars = g.variables ?? []
  const f = (t: string | null | undefined) => fill(t, vars)
  const allSources = [...new Map(g.steps.flatMap((s) => s.sources ?? []).map((s) => [s.url, s])).values()]
  return join([
    `# ${g.title}`,
    `**In short:** ${g.inShort || g.summary}`,
    g.outcome,
    `${DIFFICULTY_LABELS[g.difficulty]} · about ${g.timeMinutes} minutes · ${g.costNote}${g.worksWith ? ` · Works with ${g.worksWith}` : ''}`,
    g.keyPoints?.length && ['## Key points', list(g.keyPoints.map((k) => k.point))].join('\n\n'),
    ['## Before you start', list((g.prerequisites ?? []).map((p) => f(p.item))), g.licences && `**Licences:** ${f(g.licences)}`, g.roles?.length && `**Roles needed (least privilege):** ${g.roles.map((r) => f(r.role)).join(', ')}`, g.blastRadius && `**What it changes:** ${f(g.blastRadius)}`, g.productionWarning && `> **If this is production:** ${f(g.productionWarning)}`, g.lockout?.beforeYouStart && `> **Before you start:** ${f(g.lockout.beforeYouStart)}`].filter(Boolean).join('\n\n'),
    vars.length && ['## Your values', 'The commands below use these example values. On the web page you can enter your own; they stay in your browser.', ['| Value | Example |', '| --- | --- |', ...vars.map((v) => `| ${cell(v.label)} | \`${cell(v.default)}\` |`)].join('\n')].join('\n\n'),
    '## Steps',
    ...g.steps.map((s, i) => stepMarkdown(s, i, vars, {}, { url: opts.url })),
    g.finalChecks && `## Final checks\n\n${fill(g.finalChecks, vars)}`,
    g.goodLooksLike?.length && `## What good looks like\n\n${g.goodLooksLike.map((x) => `- [ ] ${f(x.item)}`).join('\n')}`,
    g.lockout?.undo && `## How to undo if you lock yourself out\n\n${fill(g.lockout.undo, vars)}`,
    g.teardown && `## Tidy up and costs\n\n${fill(g.teardown, vars)}`,
    g.nextSteps?.length && `## Next steps\n\n${list(g.nextSteps.map((n) => `[${n.label}](${n.href.startsWith('/') ? new URL(n.href, opts.url).toString() : n.href})`))}`,
    g.faqs?.length && ['## Questions people ask', ...g.faqs.map((q) => `### ${q.question}\n\n${q.answer}`)].join('\n\n'),
    allSources.length && `## Sources\n\n${list(allSources.map((s) => `[${s.title}](${s.url})`))}`,
    opts.vendorNames?.length && `${opts.vendorNames.join(', ')} and their products are trademarks of their respective owners. Techies Help is independent and not affiliated with or endorsed by ${opts.vendorNames.join(' or ')}.`,
    `---\n\nUpdated ${updatedDate(g).slice(0, 10)} · Source: ${opts.url} · Techies Help (https://techieshelp.com)`,
  ])
}

/** "Copy as checklist": a Markdown task list with the reader's values. */
export function checklistMarkdown(g: Pick<PublicGuide, 'title' | 'steps' | 'variables' | 'finalChecks'>, values: Record<string, string>, done: Set<string> = new Set()): string {
  const vars = g.variables ?? []
  return [
    `# ${g.title}`,
    '',
    ...g.steps.map((s, i) => `- [${done.has(s.key) ? 'x' : ' '}] ${i + 1}. ${fill(s.title, vars, values)}\n  - Check: ${fill(s.verify.expected, vars, values).replace(/\s*\n\s*/g, ' ')}`),
    ...(g.finalChecks ? ['', '- [ ] Final checks done'] : []),
    '',
  ].join('\n')
}
