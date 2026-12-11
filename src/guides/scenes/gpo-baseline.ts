import type { Scene } from '../../walkthroughs/types'

/** G2 GPO baseline: baseline from the Security Compliance Toolkit, compared, imported to a new GPO, linked to a pilot OU only. */
export const gpoBaselineScene: Scene = {
  slug: 'guide-gpo-baseline',
  title: 'Security baseline, piloted',
  summary: 'Microsoft’s security baseline comes from the Security Compliance Toolkit as a GPO backup. You compare it with existing policy in Policy Analyzer, import it into a new GPO, and link it only to a pilot OU. Disabling the link is the instant undo.',
  category: 'identity-security',
  notation: 'azure',
  canvas: { w: 1150, h: 460 },
  nodes: [
    { id: 'sct', kind: 'net:database', label: 'Security Compliance Toolkit', sublabel: 'baseline + Policy Analyzer', x: 40, y: 170, w: 270, h: 104 },
    { id: 'gpos', kind: 'net:server', label: '{{gpoName}}', sublabel: 'new GPO', x: 440, y: 170, w: 270, h: 104 },
    { id: 'pilot', kind: 'azure:devices', label: 'Pilot OU', sublabel: 'test devices only', x: 860, y: 170, w: 250, h: 104 },
  ],
  edges: [
    { id: 'import', from: 'sct', to: 'gpos', kind: 'net:flow', route: 'straight', text: 'Import-GPO' },
    { id: 'link', from: 'gpos', to: 'pilot', kind: 'net:flow', route: 'straight', text: 'New-GPLink' },
  ],
  steps: [
    { id: 'compare', title: 'Compare first', caption: 'Policy Analyzer shows which settings the baseline would change or conflict with.', actions: [{ do: 'badge', target: 'sct', text: 'compared', tone: 'ok', sticky: true }] },
    { id: 'import', title: 'Import to a new GPO', caption: 'The baseline goes into its own GPO, linked nowhere yet.', actions: [{ do: 'packet', edge: 'import', label: 'baseline' }] },
    { id: 'link', title: 'Pilot OU only', caption: 'The GPO is linked to the pilot OU. Disabling that link undoes it.', actions: [{ do: 'packet', edge: 'link', label: 'GPO', colour: 'lime' }, { do: 'badge', target: 'pilot', text: 'applied', tone: 'ok', sticky: true }] },
  ],
  related: { walkthroughs: ['ad-attack-paths-defender-view'] },
}
