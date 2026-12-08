/** The step-by-step transcript in Markdown, shaped for each mode: a table of steps × clouds, or steps by scenario. */
import type { Scene } from './types'

const cell = (s: string) => s.replace(/\|/g, '\\|')

export function transcriptMarkdown(scene: Scene): string {
  if (scene.comparison) {
    const panes = scene.comparison.panes
    return [
      '## Step by step',
      '',
      `| Step | ${panes.map((p) => p.label).join(' | ')} |`,
      `|---|${panes.map(() => '---').join('|')}|`,
      ...scene.steps.map((s, i) => `| ${i + 1}. **${cell(s.title)}.** ${cell(s.caption)} | ${panes.map((p) => cell(scene.comparison!.lines[s.id]?.[p.id] ?? '')).join(' | ')} |`),
    ].join('\n')
  }
  if (scene.decision) {
    const d = scene.decision
    return [
      '## Scenarios',
      ...d.scenarios.flatMap((sc) => ['', `### ${sc.title} (${sc.result ?? (sc.outcome === 'allow' ? 'allowed' : 'denied')})`, '', ...scene.steps.slice(sc.first, sc.first + sc.count).map((s, i) => `${i + 1}. **${s.title}.** ${s.caption}`)]),
      '',
      `Evaluation logic: [${d.source.title}](${d.source.url})`,
    ].join('\n')
  }
  return ['## Step by step', ...scene.steps.map((s, i) => `${i + 1}. **${s.title}.** ${s.caption}`)].join('\n')
}
