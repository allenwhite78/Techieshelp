/**
 * "Download scripts": every CLI, PowerShell and IaC snippet with the reader's values filled in, as a zip
 * with a README. Built in the browser (jszip, loaded on click).
 */
import { fill } from '../template'
import type { PublicGuide } from '../public'

export type ScriptFile = { name: string; text: string }

const pad = (n: number) => String(n).padStart(2, '0')

/** The files that go in the zip (pure, so it can be tested). Bicep and Terraform are combined into one file each. */
export function scriptFiles(g: PublicGuide, values: Record<string, string>, url: string): ScriptFile[] {
  const vars = g.variables ?? []
  const files: ScriptFile[] = []
  const bicep: string[] = []
  const tf: string[] = []
  g.steps.forEach((s, i) => {
    const n = `${pad(i + 1)}-${s.key}`
    if (s.cli?.code) files.push({ name: `${n}.sh`, text: `#!/usr/bin/env bash\n# Step ${i + 1}: ${fill(s.title, vars, values)}\n# Read the step first: ${url}#step-${i + 1}\nset -euo pipefail\n\n${fill(s.cli.code, vars, values, 'bash').trimEnd()}\n` })
    if (s.powershell) files.push({ name: `${n}.ps1`, text: `# Step ${i + 1}: ${fill(s.title, vars, values)}\n# Read the step first: ${url}#step-${i + 1}\n$ErrorActionPreference = 'Stop'\n\n${fill(s.powershell, vars, values, 'powershell').trimEnd()}\n` })
    if (s.bicep) bicep.push(`// Step ${i + 1}: ${fill(s.title, vars, values)}\n${fill(s.bicep, vars, values, 'bicep').trimEnd()}`)
    if (s.terraform) tf.push(`# Step ${i + 1}: ${fill(s.title, vars, values)}\n${fill(s.terraform, vars, values, 'terraform').trimEnd()}`)
  })
  if (bicep.length) files.push({ name: 'main.bicep', text: `${bicep.join('\n\n')}\n` })
  if (tf.length) files.push({ name: 'main.tf', text: `${tf.join('\n\n')}\n` })
  const readme = [
    `# ${fill(g.title, vars, values)}: scripts`,
    '',
    `From the Techies Help setup guide: ${url}`,
    '',
    'Each file matches a numbered step. Read the step on the guide first: it explains why, what to check and how to undo it.',
    'Run them one at a time, not all at once. Nothing here contains passwords or keys: enter those at the prompt or keep them in your secrets store.',
    '',
    '## Values used',
    '',
    ...vars.map((v) => `- ${v.label}: \`${fill(`{{${v.key}}}`, vars, values)}\``),
    '',
    '## Files',
    '',
    ...files.map((f) => `- ${f.name}`),
    '',
  ].join('\n')
  return [{ name: 'README.md', text: readme }, ...files]
}

export async function scriptsZip(g: PublicGuide, values: Record<string, string>, url: string): Promise<Blob> {
  const { default: JSZip } = await import('jszip')
  const zip = new JSZip()
  const folder = zip.folder(g.slug)!
  for (const f of scriptFiles(g, values, url)) folder.file(f.name, f.text, { unixPermissions: f.name.endsWith('.sh') ? 0o755 : 0o644 })
  return zip.generateAsync({ type: 'blob', platform: 'UNIX' })
}
